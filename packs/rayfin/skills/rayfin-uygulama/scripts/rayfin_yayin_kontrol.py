#!/usr/bin/env python3
"""rayfin yayin kontrolu (SDLC): `rayfin up` oncesi kisisel veri, sir ve LLM kurallarini denetler. MODEL YOK.

Iki kullanim:
  1) Elle:  python rayfin_yayin_kontrol.py <uygulama klasoru>      -> bulgulari yazar, bulgu varsa cikis kodu 1
  2) Hook:  PreToolUse (Bash|PowerShell). Komutta `rayfin up` yoksa hicbir sey yapmaz (aninda izin).
            Varsa uygulama klasorunu bulur (komuttaki `cd` ya da calisma klasoru), tarar; bulgu varsa yayini
            DURDURUR (deny) ve nedenini yazar. Tarama hata verirse de durdurur (yayin icin fail-closed).

Neye bakar (yayina giden kaynaklar: src/, public/, rayfin/functions/src/, rayfin.yml, .env dosyalari):
  - Kisisel veri: e-posta adresi, TC kimlik no (sağlama kontrolu ile), cep telefonu, kisi kimligi alan adlari
    (PersonNo, EmplId, StudentNo, OgrenciNo, TCKimlik ...) veri dosyalarinda.
  - Sir: Google API anahtari (AIza...), ozel anahtar blogu, baglanti dizesinde parola, VITE_ ile on yuze giden anahtar.
  - LLM (Gemini vb.) kullanan uygulama: anahtar yalniz Fabric secret'tan (ctx.Secrets) okunur, on yuz modeli
    dogrudan cagirmaz, aylik butce + kisi basi gunluk sinir ve her soru icin kayit (log) vardir, rayfin.yml'de secret tanimli.
Bilerek izin verilen istisna: uygulama kokunde .yayin-kontrol-izin.json -> {"izin": [{"desen": "<regex>", "neden": "..."}]}
(neden zorunlu; istisna dosyasi da incelemeye girer).
"""

import json
import os
import re
import sys
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

METIN_UZANTI = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".csv", ".txt", ".html", ".css", ".md", ".yml", ".yaml", ".svg", ".py"}
TARANAN = ["src", "public", "rayfin/functions/src", "rayfin/rayfin.yml", "rayfin/data", "index.html", ".env.local", ".env", ".env.production"]
ATLA = re.compile(r"(^|/)(node_modules|dist|\.temp|__tests__|tests?|\.git)(/|$)|\.(test|spec)\.[jt]sx?$")
MAKS_BOYUT = 30 * 1024 * 1024

EPOSTA = re.compile(r"[A-Za-z0-9._%+-]{2,}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
EPOSTA_SERBEST = re.compile(r"@(?:example|ornek|test|localhost|contoso|fabrikam)\.|noreply|no-reply|@users\.noreply\.github\.com", re.I)
TC = re.compile(r"(?<![\d.])[1-9]\d{10}(?![\d.])")
TELEFON = re.compile(r"(?<!\d)(?:\+?90[\s-]?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)")
KISI_ALAN = re.compile(r"[\"'](PersonNo|PersonId|EmplId|EmployeeId|StudentNo|StudentId|OgrenciNo|OgrenciId|SicilNo|TCKimlik|TcKimlikNo|NationalId|Passport(?:No)?|BirthDate|DogumTarihi|Phone(?:Number)?|Telefon|E-?mail|Eposta)[\"']\s*:", re.I)
SIRLAR = [
    (re.compile(r"AIza[0-9A-Za-z_\-]{35}"), "Google API anahtarı"),
    (re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"), "özel anahtar bloğu"),
    (re.compile(r"(?i)(?:password|pwd)\s*=\s*[^;\s\"']{4,}"), "bağlantı dizesinde parola"),
    (re.compile(r"(?i)\bsk-[A-Za-z0-9]{20,}"), "API anahtarı (sk-...)"),
    (re.compile(r"(?im)^\s*VITE_[A-Z0-9_]*(?:API_?KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*\s*=\s*\S+"), "VITE_ değişkeniyle ön yüze giden sır"),
]
LLM_IZ = re.compile(r"generativelanguage\.googleapis\.com|GEMINI_API_KEY|gemini-\d|openai\.com/v1|api\.anthropic\.com|ANTHROPIC_API_KEY|OPENAI_API_KEY", re.I)


def tc_gecerli(s: str) -> bool:
    d = [int(c) for c in s]
    if d[0] == 0:
        return False
    return (sum(d[0:9:2]) * 7 - sum(d[1:8:2])) % 10 == d[9] and sum(d[:10]) % 10 == d[10]


def dosyalar(kok: Path):
    for parca in TARANAN:
        p = kok / parca
        if p.is_file():
            yield p
        elif p.is_dir():
            for f in p.rglob("*"):
                rel = f.relative_to(kok).as_posix()
                if f.is_file() and not ATLA.search(rel) and (f.suffix.lower() in METIN_UZANTI or f.name.startswith(".env")):
                    yield f


def paket_klasoru(kok: Path) -> Path:
    """rayfin.yml staticHosting.folder (varsayılan dist)."""
    yml = (kok / "rayfin" / "rayfin.yml").read_text(encoding="utf-8", errors="replace")
    m = re.search(r"staticHosting:(?:\n[ \t]+.*)*?\n[ \t]+folder:[ \t]*([^\s#]+)", yml)
    return kok / (m.group(1).strip("'\"") if m else "dist")


def son_degisiklik(yollar) -> float:
    en = 0.0
    for p in yollar:
        if p.is_file():
            en = max(en, p.stat().st_mtime)
        elif p.is_dir():
            for f in p.rglob("*"):
                # ATLA göreli yola uygulanır: paket klasörünün kendi adı (dist) atlanmasın.
                if f.is_file() and not ATLA.search(f.relative_to(p).as_posix()):
                    en = max(en, f.stat().st_mtime)
    return en


def taze_paket(kok: Path):
    """Paket klasörü kaynaklardan (src, public, index.html) daha yeniyse onu döndür; yoksa None."""
    d = paket_klasoru(kok)
    if not d.is_dir():
        return None
    kaynak = son_degisiklik([kok / "src", kok / "public", kok / "index.html"])
    paket = son_degisiklik([d])
    return d if paket and paket >= kaynak else None


def izinler(kok: Path):
    f = kok / ".yayin-kontrol-izin.json"
    if not f.exists():
        return []
    d = json.loads(f.read_text(encoding="utf-8"))
    out = []
    for x in d.get("izin", []):
        if not str(x.get("neden", "")).strip():
            raise ValueError(".yayin-kontrol-izin.json: her istisnanın 'neden' alanı dolu olmalı")
        out.append(re.compile(x["desen"]))
    return out


def gizle(s: str) -> str:
    """Bulguyu raporda açık yazma (raporun kendisi kişisel veri sızdırmasın)."""
    return s[:2] + "…" + s[-2:] if len(s) > 6 else "…"


def tara(kok: Path) -> list:
    kok = kok.resolve()
    if not (kok / "rayfin" / "rayfin.yml").exists():
        return [f"{kok}: rayfin/rayfin.yml yok; Rayfin uygulama kökü değil."]
    izin = izinler(kok)
    bulgu = []
    llm_on, llm_fonk = [], []
    fonk_metin = ""
    paket = taze_paket(kok)
    for f in dosyalar(kok):
        rel0 = f.relative_to(kok).as_posix()
        # public/ derlemede pakete kopyalanır; derleme bazı dosyaları silebilir (ör. yalnız yerel önizleme verisi).
        # Taze paket varsa yalnız pakete gerçekten giren dosyayı say; yoksa temkinli davran ve hepsini say.
        if rel0.startswith("public/") and paket is not None and not (paket / rel0[len("public/"):]).exists():
            continue
        if f.stat().st_size > MAKS_BOYUT:
            bulgu.append(f"{f.relative_to(kok)}: {f.stat().st_size // 1024 // 1024} MB, taranamayacak kadar büyük (elle bak)")
            continue
        rel = f.relative_to(kok).as_posix()
        try:
            t = f.read_text(encoding="utf-8", errors="replace")
        except OSError as e:
            bulgu.append(f"{rel}: okunamadı ({e})")
            continue
        izinli = lambda s: any(r.search(s) for r in izin)  # noqa: E731
        veri_dosyasi = f.suffix.lower() in {".json", ".csv"} or "/data/" in rel or rel.startswith("public/")
        # rayfin/data/*: yetki politikası (sunucuda uygulanır, tarayıcı paketine girmez); yetkili e-postası orada gereklidir.
        yetki_politikasi = rel.startswith("rayfin/data/")
        for m in ([] if yetki_politikasi else EPOSTA.finditer(t)):
            e = m.group(0)
            if not EPOSTA_SERBEST.search(e) and not izinli(e):
                bulgu.append(f"{rel}: e-posta adresi ({gizle(e)})")
                break
        if veri_dosyasi:
            for m in TC.finditer(t):
                if tc_gecerli(m.group(0)) and not izinli(m.group(0)):
                    bulgu.append(f"{rel}: TC kimlik numarası biçiminde değer ({gizle(m.group(0))})")
                    break
            for m in TELEFON.finditer(t):
                if not izinli(m.group(0)):
                    bulgu.append(f"{rel}: telefon numarası biçiminde değer ({gizle(m.group(0))})")
                    break
            m = KISI_ALAN.search(t)
            if m and not izinli(m.group(1)):
                bulgu.append(f"{rel}: kişi kimliği alanı '{m.group(1)}' (kişi düzeyinde veri yayına gitmemeli)")
        for r, ad in SIRLAR:
            m = r.search(t)
            if m and not izinli(m.group(0)):
                bulgu.append(f"{rel}: {ad}")
        if LLM_IZ.search(t):
            (llm_fonk if rel.startswith("rayfin/functions/") else llm_on).append(rel)
        if rel.startswith("rayfin/functions/src/"):
            fonk_metin += t + "\n"

    # LLM kurali: anahtar Fabric secret'ta, on yuz modeli cagirmaz, butce + sinir + kayit var.
    on_cagri = [r for r in llm_on if r.startswith("src/") or r.startswith("public/") or r.endswith(".env.local")]
    for r in on_cagri:
        t = (kok / r).read_text(encoding="utf-8", errors="replace")
        if re.search(r"generativelanguage\.googleapis\.com|openai\.com/v1|api\.anthropic\.com|_API_KEY\s*=", t):
            bulgu.append(f"{r}: ön yüz LLM'i doğrudan çağırıyor ya da anahtar tutuyor (yalnız sunucu fonksiyonu çağırabilir)")
    if llm_fonk:
        yml = (kok / "rayfin" / "rayfin.yml").read_text(encoding="utf-8", errors="replace")
        if not re.search(r"ctx\.Secrets\.[A-Z0-9_]*API_KEY", fonk_metin):
            bulgu.append("LLM anahtarı Fabric secret'tan okunmuyor (ctx.Secrets.<AD>_API_KEY bekleniyor)")
        if re.search(r"process\.env\.[A-Z0-9_]*API_KEY|['\"]AIza", fonk_metin):
            bulgu.append("LLM anahtarı ortam değişkeninden ya da koddan okunuyor (yalnız Fabric secret)")
        if not re.search(r"secrets:\s*\n\s*-\s*name:\s*[A-Z0-9_]*API_KEY", yml):
            bulgu.append("rayfin.yml 'secrets' altında LLM anahtarı tanımlı değil")
        if not re.search(r"monthly_budget|BUDGET|butce|bütçe", fonk_metin, re.I):
            bulgu.append("LLM için aylık bütçe sınırı yok (sunucuda, model çağrılmadan önce kontrol edilmeli)")
        if not re.search(r"daily_limit|DAILY_LIMIT|gunluk|günlük", fonk_metin, re.I):
            bulgu.append("LLM için kişi başı günlük soru sınırı yok")
        if not re.search(r"INSERT\s+INTO\s+dbo\.\w*Log", fonk_metin, re.I):
            bulgu.append("LLM çağrıları kayıt tablosuna yazılmıyor (kim, ne zaman, soru, yanıt, token, maliyet)")
    if bulgu and paket is None and any(b.startswith("public/") for b in bulgu):
        bulgu.append("Not: derlenmiş paket yok ya da kaynaklardan eski; derleme bazı public/ dosyalarını pakete koymuyorsa önce derle "
                     "(npm run build) ve kontrolü tekrar çalıştır: yalnız pakete giren dosyalar sayılır.")
    return bulgu


# `rayfin up` yalnız KOMUT olarak çalıştırıldığında (satır başı, ; && || | ( sonrası, npx/npm exec ile); metin içinde
# geçmesi (yorum, açıklama, echo'nun tırnaklı metni değil, komutun kendisi) sayılmaz.
YAYIN_KOMUTU = re.compile(
    r"(?:^|[;&|(\n]\s*|\bnpx\s+(?:-y\s+|--yes\s+)?|\bnpm\s+exec\s+(?:--\s+)?|\bpnpm\s+(?:dlx\s+)?)"
    r"(?:@microsoft/)?rayfin(?:-cli)?(?:\.cmd)?\s+up\b",
    re.I,
)


def tirnaksiz(komut: str) -> str:
    """Tırnak içindeki metni boşalt: açıklama/mesaj metninde geçen 'rayfin up' komut sayılmasın."""
    return re.sub(r'"(?:\\.|[^"\\])*"|\'[^\']*\'', '""', komut)

# ------------------------------------------------------------------ hook
def uygulama_kokleri(komut: str, cwd: str) -> list:
    adaylar = []
    for m in re.finditer(r"(?:^|[;&|]\s*|\(\s*)(?:cd|Set-Location|pushd)\s+(?:-Path\s+)?([\"']?)([^\"'&;|)\r\n]+)\1", komut, re.I):
        adaylar.append(m.group(2).strip())
    m = re.search(r"--prefix\s+([\"']?)([^\"'\s]+)\1", komut)
    if m:
        adaylar.append(m.group(2))
    kokler = []
    for a in adaylar or ["."]:
        a = re.sub(r"^/([a-zA-Z])/", r"\1:/", a)  # git bash /c/... -> c:/...
        p = Path(a) if Path(a).is_absolute() else Path(cwd) / a
        p = p.resolve()
        for q in [p, *p.parents]:
            if (q / "rayfin" / "rayfin.yml").exists():
                kokler.append(q)
                break
    return list(dict.fromkeys(kokler))


def karar(tur: str, neden: str):
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": tur, "permissionDecisionReason": neden}}, ensure_ascii=False))


def hook():
    try:
        girdi = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return  # bozuk girdi: bu komutu bilemeyiz, karışma
    komut = str((girdi.get("tool_input") or {}).get("command", ""))
    if not YAYIN_KOMUTU.search(tirnaksiz(komut)):
        return
    try:
        kokler = uygulama_kokleri(komut, girdi.get("cwd") or os.getcwd())
        if not kokler:
            karar("deny", "Yayın kontrolü: Rayfin uygulama klasörü bulunamadı (komutta `cd <uygulama>` olmalı ya da uygulama klasöründe çalıştırılmalı). Kontrol yapılmadan yayın yok.")
            return
        rapor = []
        for k in kokler:
            b = tara(k)
            rapor += [f"[{k.name}] {x}" for x in b]
        if rapor:
            karar("deny", "Yayın kontrolü (SDLC) durdurdu; yayından önce düzelt ya da gerekçeli istisna ekle (.yayin-kontrol-izin.json):\n- " + "\n- ".join(rapor[:25]))
    except Exception as e:  # noqa: BLE001 - yayın için fail-closed
        karar("deny", f"Yayın kontrolü çalışamadı ({type(e).__name__}: {e}); kontrol yapılmadan yayın yok.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        b = tara(Path(sys.argv[1]))
        print("Temiz: kişisel veri, sır ya da LLM kuralı bulgusu yok." if not b else "Bulgular:\n- " + "\n- ".join(b))
        sys.exit(1 if b else 0)
    hook()
