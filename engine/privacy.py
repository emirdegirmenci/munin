#!/usr/bin/env python3
"""munin privacy: repoya, PR'a ya da issue'ya giden metinde kisisel veri taramasi. Yalniz stdlib.

Genel desenler (kisi ya da kurum adi icermez): kisisel e-posta, kullanici klasoru yolu
(C:\\Users\\..., /Users/..., /home/...), anahtar/token bicimleri, GUID, TC kimlik no (saglamali).
Bulunan deger ASLA ekrana basilmaz: yalniz dosya, satir ve tur. Okunamayan metin 'gecti' sayilmaz.

  privacy.py --repo [DIZIN]          git'te izlenen dosyalari tara (CI ve push oncesi)
  privacy.py --paths YOL [YOL...]    dosya/klasor tara
  privacy.py --stdin                 PR/issue basligi ve govdesi (gondermeden once)
  privacy.py --git-range A..B        commit mesajlari, yazar e-postalari ve eklenen satirlar
Cikis: 0 temiz, 1 bulgu var, 2 okunamayan girdi var.
"""

import argparse
import re
import subprocess
import sys
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

# Alan adinin son parcasi harf olmali: 'python@3.12' (surum yazimi) e-posta degil.
_EMAIL = re.compile(r"(?<![\w.+-])([\w.+-]+)@((?:[\w-]+\.)+[A-Za-z]{2,})\b")
_ALLOW_DOMAIN = ("users.noreply.github.com", "noreply.invalid", "example.com", "example.org",
                 "example.net", "localhost")
_ALLOW_LOCAL = ("noreply", "no-reply")
_GIT_HOSTS = ("github.com", "gitlab.com", "bitbucket.org", "ssh.dev.azure.com")   # git@host:org/repo
# Kullanici adi harf/rakamla baslar ve ad gibi biter: '\w+' (regex kaynagi) ya da '...' (aciklama)
# yakalanmaz. Ad karakterleri: harf, rakam, nokta, tire, alt cizgi; '~' Windows 8.3 kisa adi (ABCDEF~1).
_HOME = re.compile(r"(?i)(?:\b[a-z]:[\\/]+users|(?<![\w.])/users|(?<![\w.])/home)[\\/]+"
                   r"(\w[\w.~-]*)(?=$|[\\/\s\"'`)\],;:])")
_ALLOW_USER = {"kullanici", "kullanıcı", "public", "default", "default user", "all users", "username",
               "user", "you", "runner", "ad", "name", "example"}
_SECRETS = [re.compile(p) for p in (
    r"\bgh[pousr]_[A-Za-z0-9]{36,}", r"\bgithub_pat_[A-Za-z0-9_]{40,}", r"\bsk-[A-Za-z0-9_-]{30,}",
    r"\bAKIA[0-9A-Z]{16}\b", r"\bAIza[0-9A-Za-z_-]{35}\b", r"\bxox[abprs]-[A-Za-z0-9-]{10,}",
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    r"\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{10,}",                      # JWT
    # anahtar = deger: APP_TOKEN, POSTGRES_PASSWORD gibi onekli adlar da; kod cagrisi (x.y()) degil
    r"(?i)(?<![A-Za-z0-9])(?:[A-Za-z0-9]+_)*(?:api[_-]?key|secret|token|password|passwd|parola|sifre|şifre)"
    r"(?![A-Za-z0-9])\s*[:=]\s*['\"]?[A-Za-z0-9_\-/+=.]{16,}(?![A-Za-z0-9_\-/+=.(])")]
_GUID = re.compile(r"(?i)\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b")
# Virgul CSV ayiricisidir (komsu hucre sayi olabilir); yalniz noktali ondalik parca (12.<11 hane>) dislanir.
_TC = re.compile(r"(?<!\d)(?<!\d\.)[1-9]\d{10}(?!\d)(?!\.\d)")
BINARY_EXT = {".png", ".jpg", ".jpeg", ".gif", ".ico", ".pdf", ".zip", ".pyc", ".db", ".woff", ".woff2"}


def _tc_ok(s: str) -> bool:
    d = [int(c) for c in s]
    return d[9] == ((sum(d[0:9:2]) * 7) - sum(d[1:8:2])) % 10 and d[10] == sum(d[:10]) % 10


def _line_hits(line: str):
    for m in _EMAIL.finditer(line):
        local, dom = m.group(1).lower(), m.group(2).lower()
        if local in _ALLOW_LOCAL or any(dom == a or dom.endswith("." + a) for a in _ALLOW_DOMAIN):
            continue
        if local == "git" and dom in _GIT_HOSTS:
            continue
        yield "eposta"
    for m in _HOME.finditer(line):
        if m.group(1).strip().lower() not in _ALLOW_USER:
            yield "kullanici-yolu"
    if any(rx.search(line) for rx in _SECRETS):
        yield "anahtar"
    for m in _GUID.finditer(line):
        if set(m.group(0).replace("-", "")) != {"0"}:
            yield "guid"
    for m in _TC.finditer(line):
        if _tc_ok(m.group(0)):
            yield "tc-kimlik"


def scan_text(text: str, name: str = "-"):
    """[{dosya, satir, tur}] (deger yok)."""
    out = []
    for i, line in enumerate(text.splitlines(), 1):
        for kind in sorted(set(_line_hits(line))):
            out.append({"dosya": name, "satir": i, "tur": kind})
    return out


def _decode(raw: bytes):
    """str ya da None (okunamaz). UTF-8, BOM'lu UTF-8 ve UTF-16 BOM'lu metin."""
    if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
        try:
            return raw.decode("utf-16")
        except UnicodeDecodeError:
            return None
    try:
        return raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return None


def _empty():
    return {"bulgular": [], "atlanan": [], "okunamayan": []}


def scan_file(path: Path, rel: str, res: dict) -> None:
    # Dosya adi da taranir; adinda iz varsa rapor gercek adi degil yer tutucuyu yazar.
    name_hits = scan_text(rel, "")
    if name_hits:
        shown = f"[gizli-dosya-adi-{len(res['bulgular']) + 1}]"
        res["bulgular"] += [{"dosya": shown, "satir": 0, "tur": h["tur"]} for h in name_hits]
        rel = shown
    if path.suffix.lower() in BINARY_EXT:
        res["atlanan"].append(rel)
        return
    try:
        raw = path.read_bytes()
    except OSError:
        res["okunamayan"].append(rel)
        return
    if b"\x00" in raw[:8192] and not raw.startswith((b"\xff\xfe", b"\xfe\xff")):
        res["atlanan"].append(rel)
        return
    text = _decode(raw)
    if text is None:
        res["okunamayan"].append(rel)
        return
    res["bulgular"] += scan_text(text, rel)


def scan_paths(paths):
    res = _empty()
    for base in map(Path, paths):
        if not base.exists():                 # eksik hedef 'temiz' sayilmaz; adi da basilmaz
            name = str(base.name or base)
            res["okunamayan"].append("[gizli-hedef-adi]" if scan_text(name, "") else name)
            continue
        files = [base] if base.is_file() else sorted(p for p in base.rglob("*") if p.is_file()
                                                     and ".git" not in p.parts and "__pycache__" not in p.parts)
        for p in files:
            rel = p.name if base.is_file() else p.relative_to(base).as_posix()
            scan_file(p, rel, res)
    return res


def scan_repo(repo: Path):
    """git'te izlenen dosyalar (repo disi .gitignore'daki yerel dosyalar haric)."""
    repo = Path(repo)
    p = subprocess.run(["git", "-C", str(repo), "ls-files", "-z"], capture_output=True)
    if p.returncode != 0:
        return scan_paths([repo])
    res = _empty()
    for rel in sorted(x for x in p.stdout.decode("utf-8", "replace").split("\0") if x):
        scan_file(repo / rel, rel, res)
    return res


def scan_git_range(repo: Path, rng: str):
    """Commit yazar/committer e-postalari ve mesajlari (tamami) + eklenen satirlar ve dosya adlari.
    Mesaj ile yama ayri okunur: mesajdaki '-' ile baslayan satir atlanmaz. --text: ikili blob da."""
    res = _empty()
    git = ["git", "-C", str(repo), "log", "--no-color"]
    meta = subprocess.run(git + ["--format=%an <%ae>%n%cn <%ce>%n%B", rng], capture_output=True)
    patch = subprocess.run(git + ["--format=", "-p", "--text", "--diff-merges=first-parent", rng],
                           capture_output=True)
    if meta.returncode != 0 or patch.returncode != 0:
        res["okunamayan"].append(f"git log {rng}")
        return res
    res["bulgular"] += scan_text(meta.stdout.decode("utf-8", "replace"), f"git:{rng}:commit")
    added, header = [], False
    for line in patch.stdout.decode("utf-8", "replace").splitlines():
        if line.startswith("diff --git "):
            header = True                     # dosya basligi: '--- a/' ve '+++ b/' yalniz burada gelir
            continue
        if header and line.startswith("+++ "):
            added.append(line[4:].removeprefix("b/").strip('"'))   # yeni dosya adi
            header = False
            continue
        if line.startswith("@@"):
            header = False
        elif not header and line.startswith("+"):
            added.append(line[1:])            # '++' ile baslayan icerik de eklenen satirdir
    res["bulgular"] += scan_text("\n".join(added), f"git:{rng}:ekleme")
    return res


def exit_code(res) -> int:
    return 1 if res["bulgular"] else (2 if res["okunamayan"] else 0)


def report(res) -> None:
    for h in res["bulgular"]:
        print(f"{h['dosya']}:{h['satir']} {h['tur']}")
    for r in res["okunamayan"]:
        print(f"{r}: okunamadi (gecti sayilmaz)")
    n = len(res["bulgular"])
    if n:
        print(f"gizlilik: {n} olasi kisisel veri. Deger gosterilmez; dosyayi acip duzelt.")
    elif res["okunamayan"]:
        print("gizlilik: tarama tamamlanmadi (okunamayan girdi var); gonderme.")
    else:
        print("gizlilik: temiz")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--repo", nargs="?", const=".")
    g.add_argument("--paths", nargs="+")
    g.add_argument("--stdin", action="store_true")
    g.add_argument("--git-range")
    ap.add_argument("--cwd", default=".")
    a = ap.parse_args(argv)
    if a.repo is not None:
        res = scan_repo(Path(a.repo))
    elif a.paths:
        res = scan_paths(a.paths)
    elif a.stdin:
        res = _empty()
        raw = sys.stdin.buffer.read()          # konsol kod sayfasi degil: UTF-8 (BOM'lu da)
        text = _decode(raw)
        if text is None:
            res["okunamayan"].append("metin")
        else:
            res["bulgular"] = scan_text(text, "metin")
    else:
        res = scan_git_range(Path(a.cwd), a.git_range)
    report(res)
    return exit_code(res)


if __name__ == "__main__":
    raise SystemExit(main())
