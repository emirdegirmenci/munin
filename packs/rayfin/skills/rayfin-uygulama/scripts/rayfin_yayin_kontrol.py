#!/usr/bin/env python3
"""rayfin yayin kontrolu (SDLC): `rayfin up` oncesi kisisel veri, sir ve LLM kurallarini denetler. MODEL YOK.

Iki kullanim:
  1) Elle:  python rayfin_yayin_kontrol.py <uygulama klasoru>      -> bulgulari yazar, bulgu varsa cikis kodu 1
  2) Hook:  PreToolUse (Bash|PowerShell). Komut `rayfin up` CALISTIRMIYORSA hicbir sey yapmaz (aninda izin).
            Calistiriyorsa uygulama klasorunu bulur (komuttaki `cd` zinciri ya da calisma klasoru), tarar;
            bulgu varsa yayini DURDURUR (deny). Bilerek verilmis istisna kullanildiysa SORAR (ask) ve istisnalari
            listeler. Tarama hata verirse durdurur (yayin icin fail-closed). stdin en cok 3 sn beklenir (Claude Code
            bazen stdin'i kapatmaz); okunamazsa karismaz.

Neye bakar: yayina giden kaynaklar (on yuz: rayfin.yml staticHosting.path, varsayilan kok -> src/, public/, index.html;
rayfin/functions/src/; rayfin/rayfin.yml; rayfin/data/; kokteki ve on yuzdeki tum .env* dosyalari).
  - Kisisel veri: e-posta adresi, TC kimlik no (saglama kontrolu ile), cep telefonu, kisi kimligi alan adlari
    (PersonNo, EmplId, StudentNo, OgrenciNo, TCKimlik ...; JSON/TS anahtari ya da CSV basligi).
  - Sir: API anahtarlari (Google AIza..., sk-..., sk-proj-..., sk-ant-...), ozel anahtar blogu, .env ya da baglanti
    dizesinde parola, VITE_ ile on yuze giden KEY/SECRET/TOKEN/PASS.
  - LLM (Gemini, OpenAI, Anthropic; SDK ile de) kullanan uygulama: anahtar yalniz Fabric secret'tan (ctx.Secrets)
    okunur, on yuz modeli dogrudan cagirmaz, aylik butce + kisi basi gunluk sinir ve her soru icin kayit vardir,
    rayfin.yml'de secret tanimli.
Taze derleme (staticHosting.folder, varsayilan dist; kaynaklardan ve derleme ayarlarindan yeni) varsa public/ altindan
yalniz pakete giren dosyalar sayilir. Derleme sirasinda URETILEN veri kapsam disidir (rayfin up derlemeyi kontrolden
sonra yapar); oyle veri varsa once derle, kontrolu elle calistir.
Yonetim kiti (rayfin-yonetim): her Rayfin uygulamasinda yonetim paneli + kullanim kaydi standarttir. Kit kurulu degilse,
ortak bir kit dosyasi elle degistirildiyse, kabuk baglantisi (kullanim kaydi, yetkiye bagli Yonetim sekmesi) ya da
veri kaynaklari eksikse yayin durur (kit.py kontrol). Bilerek kitsiz uygulama icin istisna: desen "rayfin-yonetim".
Bilerek izin verilen istisna: uygulama kokunde .yayin-kontrol-izin.json -> {"izin": [{"desen": "<regex>", "neden": "..."}]}
(neden zorunlu). Istisna kullanildiysa hook sorar ve hangi istisnanin neden kullanildigini yazar.
Rapor bulgu degerini yazmaz: yalniz dosya, satir ve tur.
"""

import importlib.util
import json
import os
import re
import sys
import threading
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

READ_TIMEOUT = 3.0
METIN_UZANTI = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".csv", ".txt", ".html", ".css", ".md", ".yml", ".yaml", ".svg", ".py"}
ATLA = re.compile(r"(^|/)(node_modules|dist|\.temp|__tests__|\.git)(/|$)|\.(test|spec)\.[jt]sx?$")
ATLA_KAYNAK = re.compile(r"(^|/)tests?(/|$)")   # yalniz kaynak kodda; public/ oldugu gibi yayina gider
MAKS_BOYUT = 30 * 1024 * 1024

EPOSTA = re.compile(r"[A-Za-z0-9._%+-]{2,}@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?![\w.-])")
EPOSTA_SERBEST = re.compile(r"@(?:example|ornek|test|localhost|contoso|fabrikam)\.|noreply|no-reply|@users\.noreply\.github\.com", re.I)
GORSEL = re.compile(r"\.(?:png|jpe?g|gif|webp|svg|avif|ico)$", re.I)
TC = re.compile(r"(?<![\d.])[1-9]\d{10}(?![\d.])")
TELEFON = re.compile(r"(?<![\d.])(?:\+?90[\s-]?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?![\d.])")
KISI_AD = (r"PersonNo|PersonId|EmplId|EmployeeId|StudentNo|StudentId|OgrenciNo|OgrenciId|SicilNo|TCKimlik|TcKimlikNo|"
           r"NationalId|Passport(?:No)?|BirthDate|DogumTarihi|Phone(?:Number)?|Telefon|E-?mail|Eposta")
KISI_ALAN = re.compile(r"[\"']?\b(" + KISI_AD + r")\b[\"']?\s*:", re.I)
KISI_CSV = re.compile(r"(?:^|[,;\t])\s*[\"']?(" + KISI_AD + r")[\"']?\s*(?=[,;\t]|$)", re.I)
SIRLAR = [
    (re.compile(r"AIza[0-9A-Za-z_\-]{35}"), "Google API anahtarı"),
    (re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"), "özel anahtar bloğu"),
    (re.compile(r"(?i)\bsk-(?:proj-|ant-[a-z0-9]+-)?[A-Za-z0-9_-]{20,}"), "API anahtarı (sk-...)"),
    # PUBLISHABLE / PUBLIC anahtarlar (or. VITE_RAYFIN_PUBLISHABLE_KEY) tasarim geregi on yuzde durur; sir degil.
    (re.compile(r"(?im)^\s*VITE_(?!\w*(?:PUBLISHABLE|PUBLIC))\w*(?:KEY|SECRET|TOKEN|PASS)\w*\s*=\s*\S+"), "VITE_ değişkeniyle ön yüze giden sır"),
]
PAROLA_ENV = re.compile(r"(?im)^\s*\w*(?:PASSWORD|PWD|PASS)\w*\s*=\s*\S{4,}")
PAROLA_BAGLANTI = re.compile(r"(?i)(?:Server|Data Source|Host)=[^;\n]+;[^\n]*(?:Password|Pwd)\s*=\s*[^;\s\"']{4,}")
LLM_IZ = re.compile(r"generativelanguage\.googleapis\.com|GEMINI_API_KEY|gemini-\d|@google/genai|@google/generative-ai|"
                    r"GoogleGenAI|GoogleGenerativeAI|openai\.com/v1|from ['\"]openai['\"]|require\(['\"]openai['\"]\)|"
                    r"api\.anthropic\.com|@anthropic-ai/sdk|ANTHROPIC_API_KEY|OPENAI_API_KEY", re.I)
LLM_ON_YUZ = re.compile(r"generativelanguage\.googleapis\.com|openai\.com/v1|api\.anthropic\.com|@google/genai|"
                        r"@google/generative-ai|@anthropic-ai/sdk|from ['\"]openai['\"]|_API_KEY\s*=", re.I)


def tc_gecerli(s: str) -> bool:
    d = [int(c) for c in s]
    if d[0] == 0:
        return False
    return (sum(d[0:9:2]) * 7 - sum(d[1:8:2])) % 10 == d[9] and sum(d[:10]) % 10 == d[10]


# ------------------------------------------------------------------ uygulama yerlesimi
def yml_metin(kok: Path) -> str:
    return (kok / "rayfin" / "rayfin.yml").read_text(encoding="utf-8", errors="replace")


def static_alan(yml: str, alan: str):
    m = re.search(r"staticHosting:(?:\n[ \t]+.*)*?\n[ \t]+" + alan + r":[ \t]*([^\s#]+)", yml)
    return m.group(1).strip("'\"") if m else None


def on_yuz(kok: Path) -> Path:
    """staticHosting.path (universal sablon: packages/frontend); yoksa kok."""
    p = static_alan(yml_metin(kok), "path")
    return (kok / p) if p else kok


def paket_klasoru(kok: Path) -> Path:
    """staticHosting.folder (varsayilan dist), on yuz klasorune gore."""
    return on_yuz(kok) / (static_alan(yml_metin(kok), "folder") or "dist")


def son_degisiklik(yollar) -> float:
    en = 0.0
    for p in yollar:
        if p.is_file():
            en = max(en, p.stat().st_mtime)
        elif p.is_dir():
            for f in p.rglob("*"):
                # ATLA goreli yola uygulanir: paket klasorunun kendi adi (dist) atlanmasin.
                if f.is_file() and not ATLA.search(f.relative_to(p).as_posix()):
                    en = max(en, f.stat().st_mtime)
    return en


def taze_paket(kok: Path):
    """Paket klasoru kaynaklardan ve derleme ayarlarindan daha yeniyse onu dondur; yoksa None."""
    d = paket_klasoru(kok)
    if not d.is_dir():
        return None
    o = on_yuz(kok)
    girdiler = [o / "src", o / "public", o / "index.html", o / "package.json", kok / "rayfin" / "rayfin.yml",
                *o.glob("vite.config.*"), *o.glob(".env*")]
    kaynak = son_degisiklik(girdiler)
    paket = son_degisiklik([d])
    return d if paket and paket >= kaynak else None


def dosyalar(kok: Path):
    """(dosya, kok'e gore goreli yol, on yuze gore goreli yol ya da None)."""
    o = on_yuz(kok)
    gorulen = set()

    def ver(f: Path):
        f = f.resolve()
        if f in gorulen or not f.is_file():
            return
        gorulen.add(f)
        rel = f.relative_to(kok).as_posix() if f.is_relative_to(kok) else f.as_posix()
        orel = f.relative_to(o).as_posix() if f.is_relative_to(o) else None
        yield f, rel, orel

    for parca in [o / "src", o / "public", o / "index.html", kok / "rayfin" / "functions" / "src",
                  kok / "rayfin" / "rayfin.yml", kok / "rayfin" / "data", *kok.glob(".env*"), *o.glob(".env*")]:
        if parca.is_file():
            yield from ver(parca)
        elif parca.is_dir():
            for f in parca.rglob("*"):
                rel = f.relative_to(parca).as_posix()
                if not f.is_file() or ATLA.search(rel):
                    continue
                if parca.name != "public" and ATLA_KAYNAK.search(rel):
                    continue
                if f.suffix.lower() in METIN_UZANTI or f.name.startswith(".env"):
                    yield from ver(f)


def izinler(kok: Path):
    f = kok / ".yayin-kontrol-izin.json"
    if not f.exists():
        return []
    d = json.loads(f.read_text(encoding="utf-8"))
    out = []
    for x in d.get("izin", []):
        if not str(x.get("neden", "")).strip():
            raise ValueError(".yayin-kontrol-izin.json: her istisnanın 'neden' alanı dolu olmalı")
        out.append((re.compile(x["desen"]), str(x["desen"]), str(x["neden"]).strip()))
    return out


def satir(t: str, i: int) -> int:
    return t.count("\n", 0, i) + 1


# ------------------------------------------------------------------ tarama
def tara_ayrintili(kok: Path):
    """-> (bulgular, kullanilan istisnalar [(desen, neden)])"""
    kok = kok.resolve()
    if not (kok / "rayfin" / "rayfin.yml").exists():
        return [f"{kok}: rayfin/rayfin.yml yok; Rayfin uygulama kökü değil."], []
    izin = izinler(kok)
    kullanilan = {}

    def izinli(s: str) -> bool:
        for rx, desen, neden in izin:
            if rx.search(s):
                kullanilan[desen] = neden
                return True
        return False

    bulgu = []
    llm_on, llm_fonk = [], []
    fonk_metin = ""
    paket = taze_paket(kok)
    for f, rel, orel in dosyalar(kok):
        # public/ derlemede pakete kopyalanir; derleme bazi dosyalari silebilir (or. yalniz yerel onizleme verisi).
        # Taze paket varsa yalniz pakete gercekten giren dosyayi say; yoksa temkinli davran ve hepsini say.
        if orel and orel.startswith("public/") and paket is not None and not (paket / orel[len("public/"):]).exists():
            continue
        if f.stat().st_size > MAKS_BOYUT:
            bulgu.append(f"{rel}: {f.stat().st_size // 1024 // 1024} MB, taranamayacak kadar büyük (elle bak)")
            continue
        try:
            t = f.read_text(encoding="utf-8", errors="replace")
        except OSError as e:
            bulgu.append(f"{rel}: okunamadı ({e})")
            continue
        env_dosyasi = f.name.startswith(".env")
        # rayfin/data/*.ts (ve derlenmis .js / .d.ts kopyalari): sema + yetki politikasi; sunucuda uygulanir, tarayici
        # paketine girmez. Yetkili e-postasi orada gereklidir; alan adlari (email) veri degil sema tanimidir.
        yetki_politikasi = rel.startswith("rayfin/data/") and f.suffix.lower() in {".ts", ".js", ".mjs", ".cjs"}
        veri_dosyasi = not yetki_politikasi and (f.suffix.lower() in {".json", ".csv"} or "/data/" in rel
                                                 or (orel or "").startswith("public/"))
        for m in ([] if yetki_politikasi else EPOSTA.finditer(t)):
            e = m.group(0)
            if GORSEL.search(e) or EPOSTA_SERBEST.search(e) or izinli(e):
                continue
            bulgu.append(f"{rel}:{satir(t, m.start())}: e-posta adresi")
            break
        if veri_dosyasi:
            for m in TC.finditer(t):
                if tc_gecerli(m.group(0)) and not izinli(m.group(0)):
                    bulgu.append(f"{rel}:{satir(t, m.start())}: TC kimlik numarası biçiminde değer")
                    break
            for m in TELEFON.finditer(t):
                if not izinli(m.group(0)):
                    bulgu.append(f"{rel}:{satir(t, m.start())}: telefon numarası biçiminde değer")
                    break
            m = KISI_ALAN.search(t)
            if not m and f.suffix.lower() == ".csv":
                m = KISI_CSV.search(t.split("\n", 1)[0])
            if m and not izinli(m.group(1)):
                bulgu.append(f"{rel}:{satir(t, m.start())}: kişi kimliği alanı '{m.group(1)}' (kişi düzeyinde veri yayına gitmemeli)")
        for r, ad in SIRLAR + ([(PAROLA_ENV, ".env içinde parola")] if env_dosyasi else []) + [(PAROLA_BAGLANTI, "bağlantı dizesinde parola")]:
            m = r.search(t)
            if m and not izinli(m.group(0)):
                bulgu.append(f"{rel}:{satir(t, m.start())}: {ad}")
        if LLM_IZ.search(t):
            (llm_fonk if rel.startswith("rayfin/functions/") else llm_on).append((rel, t, env_dosyasi))
        if rel.startswith("rayfin/functions/src/"):
            fonk_metin += t + "\n"

    # LLM kurali: anahtar Fabric secret'ta, on yuz modeli cagirmaz, butce + sinir + kayit var.
    for rel, t, env in llm_on:
        m = LLM_ON_YUZ.search(t)
        if m:
            neden = "LLM anahtarı .env dosyasında (yalnız Fabric secret)" if env else "ön yüz LLM'i doğrudan çağırıyor ya da anahtar tutuyor (yalnız sunucu fonksiyonu çağırabilir)"
            bulgu.append(f"{rel}:{satir(t, m.start())}: {neden}")
    if llm_fonk:
        yml = yml_metin(kok)
        if not re.search(r"ctx\.Secrets\.[A-Z0-9_]*(?:API_?KEY|KEY|TOKEN)", fonk_metin):
            bulgu.append("LLM anahtarı Fabric secret'tan okunmuyor (ctx.Secrets.<AD>_API_KEY bekleniyor)")
        if re.search(r"process\.env\.[A-Z0-9_]*(?:API_?KEY|TOKEN)|['\"]AIza|['\"]sk-", fonk_metin):
            bulgu.append("LLM anahtarı ortam değişkeninden ya da koddan okunuyor (yalnız Fabric secret)")
        if not re.search(r"secrets:\s*\n(?:[ \t]+.*\n)*?[ \t]*-\s*name:\s*[A-Z0-9_]*(?:API_?KEY|KEY|TOKEN)\b", yml):
            bulgu.append("rayfin.yml 'secrets' altında LLM anahtarı tanımlı değil")
        if not re.search(r"monthly_budget|BUDGET|butce|bütçe", fonk_metin, re.I):
            bulgu.append("LLM için aylık bütçe sınırı yok (sunucuda, model çağrılmadan önce kontrol edilmeli)")
        if not re.search(r"daily_limit|DAILY_LIMIT|gunluk|günlük", fonk_metin, re.I):
            bulgu.append("LLM için kişi başı günlük soru sınırı yok")
        if not re.search(r"INSERT\s+INTO\s+(?:\[?dbo\]?\.)?\[?\w*Log", fonk_metin, re.I):
            bulgu.append("LLM çağrıları kayıt tablosuna yazılmıyor (kim, ne zaman, soru, yanıt, token, maliyet)")
    # Kit istisnası yalnız desen birebir "rayfin-yonetim" ise (geniş bir desen kit denetimini kapatmasın).
    kit_istisna = next(((d, n) for _, d, n in izin if d == "rayfin-yonetim"), None)
    for x in kit_bulgulari(kok):
        if kit_istisna:
            kullanilan[kit_istisna[0]] = kit_istisna[1]
        else:
            bulgu.append(f"rayfin-yonetim: {x}")
    if bulgu and paket is None and any(b.startswith("public/") or "/public/" in b.split(":")[0] for b in bulgu):
        bulgu.append("Not: derlenmiş paket yok ya da kaynaklardan eski; derleme bazı public/ dosyalarını pakete koymuyorsa önce derle "
                     "(npm run build) ve kontrolü tekrar çalıştır: yalnız pakete giren dosyalar sayılır.")
    return bulgu, sorted(kullanilan.items())


KIT_PY = Path(__file__).resolve().parents[2] / "rayfin-yonetim" / "scripts" / "kit.py"


def kit_bulgulari(kok: Path) -> list:
    """Yonetim kiti kontrolu (rayfin-yonetim/scripts/kit.py kontrol). Kit betigi yoksa bu da bulgudur (fail-closed)."""
    if not KIT_PY.exists():
        return [f"kit betiği bulunamadı ({KIT_PY}); Munin rayfin paketini kur/güncelle"]
    spec = importlib.util.spec_from_file_location("rayfin_kit", KIT_PY)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return list(mod.kontrol(kok))


def tara(kok: Path) -> list:
    return tara_ayrintili(kok)[0]


# ------------------------------------------------------------------ yayin komutunu bulma
# `rayfin up` yalniz KOMUT olarak calistirildiginda: satir basi, ; && || | ( { } sonrasi, VAR=deger / env / time / sudo
# onekleriyle ya da npx / npm exec / pnpm (exec|dlx) / yarn / bunx / node_modules/.bin ile.
ONEK = r"(?:(?:\w+=\S*|env|time|sudo|command|exec)\s+)*"
BASLATICI = (r"(?:npx(?:\.cmd|\.ps1)?\s+(?:-y\s+|--yes\s+|-p\s+\S+\s+|--package(?:=|\s+)\S+\s+)*|npm\s+exec\s+(?:--\s+)?|"
             r"pnpm\s+(?:exec\s+|dlx\s+)?|yarn\s+(?:dlx\s+)?|bunx\s+|node\s+|\.?/?(?:[\w.-]+/)*node_modules/\.bin/){0,2}")
YAYIN_KOMUTU = re.compile(
    r"(?:^|[;&|(){}\n])\s*" + ONEK + BASLATICI +
    r"(?:@microsoft/)?rayfin(?:-cli)?(?:@[\w.^~-]+)?(?:\.cmd|\.ps1)?\s+up\b(?![^\n;&|]*\s(?:--help|-h)\b)",
    re.I,
)
SCRIPT_CAGRI = re.compile(r"(?:^|[;&|(){}\n])\s*" + ONEK + r"(?:npm(?:\.cmd)?\s+run(?:-script)?|pnpm\s+(?:run\s+)?|yarn\s+(?:run\s+)?|bun\s+run)\s+([\w:.-]+)", re.I)
KABUK_ARG = re.compile(r"\b(?:bash|sh|zsh|cmd(?:\.exe)?|pwsh|powershell(?:\.exe)?)\s+(?:-\w+\s+)*(?:-c|-Command|/c|/k)\s+$", re.I)


def tirnaksiz(komut: str) -> str:
    """Tirnak icindeki metni (heredoc/here-string govdesi dahil) bosalt: aciklama metninde gecen 'rayfin up' komut
    sayilmasin. Kabuk calistiricisinin (-c, -Command, /c) argumani KORUNUR: o bir komuttur."""
    k = re.sub(r"(?ms)<<-?\s*['\"]?(\w+)['\"]?[^\n]*\n.*?^\s*\1\s*$", "", komut)          # heredoc govdesi
    k = re.sub(r"(?s)@'\r?\n.*?\r?\n'@|@\"\r?\n.*?\r?\n\"@", "''", k)                        # PowerShell here-string
    parcalar, i = [], 0
    for m in re.finditer(r"\"(?:\\.|[^\"\\])*\"|(?<![\w])'[^'\n]*'", k):
        parcalar.append(k[i:m.start()])
        if KABUK_ARG.search(k[max(0, m.start() - 80):m.start()]):
            parcalar.append("\n" + m.group(0)[1:-1] + "\n")       # kabuga verilen komut: icerigi komut olarak say
        else:
            parcalar.append('""')
        i = m.end()
    parcalar.append(k[i:])
    return "".join(parcalar)


def yol(a: str, taban: Path) -> Path:
    a = a.strip().strip("'\"")
    a = re.sub(r"^/([a-zA-Z])/", r"\1:/", a)                      # git bash /c/... -> c:/...
    a = re.sub(r"^(~|\$HOME|\$env:USERPROFILE)(?=[/\\]|$)", str(Path.home()).replace("\\", "/"), a)
    p = Path(a)
    return (p if p.is_absolute() else taban / p).resolve()


CD = re.compile(r"(?:^|[;&|(){}\n])\s*(?:cd|chdir|Set-Location|Push-Location|pushd|sl)\s+(?:-(?:Path|LiteralPath)\s+)?"
                r"(\"[^\"]+\"|'[^']+'|[^\s;&|)}]+)", re.I | re.M)


def uygulama_kokleri(komut: str, cwd: str) -> list:
    """cd zincirini sirayla izler; her yayin noktasindaki klasorden yukari Rayfin kokunu arar."""
    taban = Path(cwd or os.getcwd())
    k = tirnaksiz(komut)
    olaylar = sorted([(m.start(), "cd", m.group(1)) for m in CD.finditer(k)] +
                     [(m.start(), "up", None) for m in YAYIN_KOMUTU.finditer(k)] +
                     [(m.start(), "up", None) for m in SCRIPT_CAGRI.finditer(k)])
    m = re.search(r"--prefix\s+([\"']?)([^\"'\s]+)\1", komut)
    if m:
        olaylar.append((10 ** 9, "prefix", m.group(2)))
    kokler = []
    for _, tur, deger in olaylar:
        if tur == "cd":
            try:
                taban = yol(deger, taban)
            except (OSError, ValueError):
                pass
            continue
        aday = yol(deger, taban) if tur == "prefix" else taban
        for q in [aday, *aday.parents]:
            if (q / "rayfin" / "rayfin.yml").exists():
                kokler.append(q)
                break
    return list(dict.fromkeys(kokler))


def script_govdesi(kok: Path, ad: str) -> str:
    adaylar = [kok / "package.json"]
    if (kok / "rayfin" / "rayfin.yml").exists():
        adaylar.insert(0, on_yuz(kok) / "package.json")
    for pj in adaylar:
        try:
            g = (json.loads(pj.read_text(encoding="utf-8")).get("scripts") or {}).get(ad)
        except (OSError, ValueError):
            continue
        if isinstance(g, str):
            return g
    return ""


def yayin_mi(komut: str, cwd: str) -> bool:
    k = tirnaksiz(komut)
    if YAYIN_KOMUTU.search(k):
        return True
    # npm run <ad>: package.json script'i rayfin up calistiriyor mu (komuttaki cd zincirine gore klasor)
    if SCRIPT_CAGRI.search(k):
        taban = Path(cwd or os.getcwd())
        olaylar = sorted([(m.start(), "cd", m.group(1)) for m in CD.finditer(k)] +
                         [(m.start(), "run", m.group(1)) for m in SCRIPT_CAGRI.finditer(k)])
        for _, tur, deger in olaylar:
            if tur == "cd":
                try:
                    taban = yol(deger, taban)
                except (OSError, ValueError):
                    pass
                continue
            for q in [taban, *taban.parents][:4]:
                govde = script_govdesi(q, deger)
                if govde and YAYIN_KOMUTU.search("\n" + tirnaksiz(govde)):
                    return True
    return False


# ------------------------------------------------------------------ hook
def karar(tur: str, neden: str):
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": tur,
                                             "permissionDecisionReason": neden}}, ensure_ascii=False))


def read_payload(timeout: float = READ_TIMEOUT) -> dict:
    """Tam bir JSON nesnesi gelince EOF'u bekleme (Claude Code bazen stdin'i kapatmaz); ek olarak zaman siniri.
    Okuma ayri is parcaciginda, bayt olarak ve UTF-8 cozulerek; sure dolarsa {} (karisma)."""
    box = {"obj": {}}

    def reader():
        buf = b""
        while True:
            try:
                chunk = os.read(0, 65536)
            except OSError:
                return
            if not chunk:
                break
            buf += chunk
            try:
                obj, _ = json.JSONDecoder().raw_decode(buf.decode("utf-8").lstrip())
            except ValueError:
                continue
            if isinstance(obj, dict):
                box["obj"] = obj
                return
        try:
            obj = json.loads(buf.decode("utf-8", errors="replace") or "{}")
            box["obj"] = obj if isinstance(obj, dict) else {}
        except ValueError:
            pass
    t = threading.Thread(target=reader, daemon=True)
    t.start()
    t.join(timeout)
    return box["obj"]


def hook_karari(girdi):
    """PreToolUse payload -> (karar, neden) ya da None (karisma)."""
    if not isinstance(girdi, dict):
        return None
    ti = girdi.get("tool_input")
    komut = ti.get("command") if isinstance(ti, dict) else None
    if not isinstance(komut, str):
        return None
    cwd = girdi.get("cwd") if isinstance(girdi.get("cwd"), str) else os.getcwd()
    try:
        if not yayin_mi(komut, cwd):
            return None
        kokler = uygulama_kokleri(komut, cwd)
        if not kokler:
            return ("deny", "Yayın kontrolü: Rayfin uygulama klasörü bulunamadı (komutta `cd <uygulama>` olmalı ya da "
                            "uygulama klasöründe çalıştırılmalı). Kontrol yapılmadan yayın yok.")
        rapor, istisna = [], []
        for k in kokler:
            b, kul = tara_ayrintili(k)
            rapor += [f"[{k.name}] {x}" for x in b]
            istisna += [f"[{k.name}] /{d}/ — {n}" for d, n in kul]
        if rapor:
            return ("deny", "Yayın kontrolü (SDLC) durdurdu; yayından önce düzelt ya da gerekçeli istisna ekle "
                            "(.yayin-kontrol-izin.json):\n- " + "\n- ".join(rapor[:25]))
        if istisna:
            return ("ask", "Yayın kontrolü temiz, ama şu istisnalarla geçti; onaylıyor musun?\n- " + "\n- ".join(istisna[:25]))
        return None
    except Exception as e:  # noqa: BLE001 - yayin icin fail-closed
        return ("deny", f"Yayın kontrolü çalışamadı ({type(e).__name__}: {e}); kontrol yapılmadan yayın yok.")


def main() -> int:
    try:
        k = hook_karari(read_payload())
        if k:
            karar(*k)
    except Exception:  # noqa: BLE001 - okuma/ayristirma hatasi: karisma
        pass
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    if len(sys.argv) > 1:
        b, kul = tara_ayrintili(Path(sys.argv[1]))
        if kul:
            print("Kullanılan istisnalar:\n- " + "\n- ".join(f"/{d}/ — {n}" for d, n in kul))
        print("Temiz: kişisel veri, sır ya da LLM kuralı bulgusu yok." if not b else "Bulgular:\n- " + "\n- ".join(b))
        sys.stdout.flush()
        os._exit(1 if b else 0)
    rc = main()
    os._exit(rc)       # okuyucu is parcacigi stdin'de takiliysa bekleme
