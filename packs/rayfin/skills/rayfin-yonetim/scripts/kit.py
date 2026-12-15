#!/usr/bin/env python3
"""rayfin-yonetim kiti: Rayfin uygulamasına yönetim paneli + kullanım kaydı (+ isteğe bağlı analiz asistanı) kurar.

Kullanım:
  python kit.py kur <uygulama> [--chatbot]   kiti kurar (dosyalar, fonksiyon bloğu, şema, secret bildirimi)
  python kit.py guncelle <uygulama>          değiştirilmemiş kit dosyalarını yeni sürümle değiştirir
  python kit.py kontrol <uygulama> [--json]  kit eksik/elle değiştirilmiş mi; 0 = temiz, 1 = sorun

Kit dosyaları "elle değiştirme" dosyalarıdır: aynı kod her uygulamada birebir aynı kalır. Uygulamaya özgü olan yalnız
src/kitAyar.ts (veri kaynakları, sayfa adları), asistan araçları ve kabuktaki bağlantı satırlarıdır. Ortak dosyada bir
değişiklik gerekiyorsa Munin'deki kiti değiştir (PR), sonra her uygulamada `kit.py guncelle`.
Model çağrısı yapmaz, ağa çıkmaz, Fabric'e yazmaz.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

SURUM = "1.0.0"
KIT = Path(__file__).resolve().parent.parent / "kit"
MANIFEST = ".rayfin-kit.json"

# Uygulamadaki yol -> chatbot'a özel mi
DOSYALAR: dict[str, bool] = {
    "rayfin/data/kitKapali.ts": False,
    "rayfin/data/kitSchema.ts": False,
    "rayfin/data/ChatLog.ts": False,
    "rayfin/data/AppSetting.ts": False,
    "rayfin/data/UsageEvent.ts": False,
    "rayfin/data/AdminUser.ts": False,
    "rayfin/data/AdminAudit.ts": False,
    "rayfin/functions/src/kit/cekirdekYetki.ts": False,
    "rayfin/functions/src/kit/yonetim.ts": False,
    "rayfin/functions/src/kit/sql.ts": False,
    "rayfin/functions/src/kit/cekirdek.ts": True,
    "src/kit/api.ts": False,
    "src/kit/yetki.ts": False,
    "src/kit/kullanim.ts": False,
    "src/kit/Yonetim.tsx": False,
    "src/kit/Yoneticiler.tsx": False,
    "src/kit/BudgetCard.tsx": False,
    "src/kit/Kaynaklar.tsx": False,
    "src/kit/kit.css": False,
    "src/kit/ChatPanel.tsx": True,
    "src/__tests__/rayfinKit.test.tsx": False,
}
KIT_VARLIKLAR = ["ChatLog", "AppSetting", "UsageEvent", "AdminUser", "AdminAudit"]

IMPORT_BLOK = """// <rayfin-kit:import> — kit.py yönetir, elle değiştirme
import * as kitYonetim from './kit/yonetim.js';
import { kitSql } from './kit/sql.js';
import { SQL_DATABASE as KIT_SQL_DATABASE, SQL_SERVER as KIT_SQL_SERVER } from './yer.js';
// </rayfin-kit:import>"""

YER_TASLAK = """
/**
 * Uygulamanın kendi Fabric SQL Database öğesi (rayfin up oluşturur). Sunucu adı çalışma alanına aittir; veritabanı adı
 * ilk yayından sonra Fabric'ten okunup buraya yazılır. Boşken yönetim paneli ve kullanım kaydı çalışmaz (fail-closed).
 * (rayfin-yonetim kiti, kit.py ekledi)
 */
export const SQL_SERVER = '';
export const SQL_DATABASE = '';
"""

AYAR_TASLAK = """/**
 * rayfin-yonetim kiti — bu uygulamaya özgü ayarlar (kit.py bir kez oluşturur; uygulamanın dosyasıdır, düzenlenir).
 * KAYNAKLAR: Yönetim › Veri kaynakları (hangi sayfa, hangi model/tablo, asıl kaynak, yenileme). Gerçek kaynaklarla doldur.
 * SAYFA_ADLARI: kullanım tablolarında sayfa kimliği yerine görünen ad.
 */
import type { VeriKaynaklari } from '@/kit/Kaynaklar';

export const CHATBOT = __CHATBOT__;

export const KAYNAKLAR: VeriKaynaklari = {
  akis: ['TODO: veri akışını adım adım yaz (kaynak sistem → model/tablo → uygulama)'],
  satirlar: [{ ne: 'TODO: sayfa', tablolar: ['TODO: tablo'], kaynak: 'TODO: asıl kaynak', yenileme: 'TODO: ne zaman' }],
};

export const SAYFA_ADLARI: Record<string, string> = {};
"""


def sha(metin: str) -> str:
    return hashlib.sha256(metin.replace("\r\n", "\n").encode("utf-8")).hexdigest()


def oku(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def yaz(p: Path, metin: str) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(metin.replace("\r\n", "\n"), encoding="utf-8", newline="\n")


def kit_metni(rel: str) -> str:
    return oku(KIT / rel)


def yonetim_blogu() -> str:
    return oku(KIT / "bloklar" / "function_app.yonetim.ts").strip()


def blok_bul(metin: str, ad: str) -> re.Match[str] | None:
    return re.search(rf"// <rayfin-kit:{ad}>.*?// </rayfin-kit:{ad}>", metin, re.S)


def manifest_oku(app: Path) -> dict:
    p = app / MANIFEST
    return json.loads(oku(p)) if p.exists() else {}


def secilen(chatbot: bool) -> list[str]:
    return [r for r, sadece_chat in DOSYALAR.items() if chatbot or not sadece_chat]


# ------------------------------------------------------------------ yamalar


def fonksiyon_yamasi(app: Path, notlar: list[str]) -> dict[str, str]:
    fa = app / "rayfin/functions/src/function_app.ts"
    if not fa.exists():
        raise SystemExit(f"{fa} yok: önce `npx rayfin functions init` ile fonksiyonları aç.")
    s = oku(fa)
    for gerekli in ("UserDataFunctions", "RayfinContext", "AudienceType"):
        if gerekli not in s:
            notlar.append(f"function_app.ts '{gerekli}' içe aktarmıyor: ilk satıra ekle (kit bloğu bunu kullanır).")
    m = blok_bul(s, "import")
    if m:
        s = s[: m.start()] + IMPORT_BLOK + s[m.end() :]
    else:
        son = list(re.finditer(r"^import [^;]+;\s*$", s, re.M))
        if not son:
            raise SystemExit("function_app.ts'te import satırı bulunamadı.")
        i = son[-1].end()
        s = s[:i] + "\n" + IMPORT_BLOK + s[i:]
    blok = yonetim_blogu()
    m = blok_bul(s, "yonetim")
    s = s[: m.start()] + blok + s[m.end() :] if m else s.rstrip() + "\n\n" + blok + "\n"
    yaz(fa, s)
    return {"import": sha(IMPORT_BLOK), "yonetim": sha(blok)}


def yer_yamasi(app: Path, notlar: list[str]) -> None:
    yer = app / "rayfin/functions/src/yer.ts"
    s = oku(yer) if yer.exists() else "/** Fabric yerleşimi (rayfin-yonetim kiti oluşturdu). */\n"
    if re.search(r"export const SQL_SERVER\b", s) and re.search(r"export const SQL_DATABASE\b", s):
        if re.search(r"SQL_DATABASE\s*=\s*''", s):
            notlar.append("yer.ts SQL_DATABASE boş: ilk yayından sonra Fabric'teki SQL veritabanı adını yaz, sonra fonksiyonları yeniden yayınla.")
        return
    yaz(yer, s.rstrip() + "\n" + YER_TASLAK)
    notlar.append("yer.ts'e SQL_SERVER/SQL_DATABASE eklendi (boş): ilk yayından sonra doldur (README: veritabanı adını Fabric'ten oku).")


def sema_yamasi(app: Path, notlar: list[str]) -> None:
    p = app / "rayfin/data/schema.ts"
    if not p.exists():
        yaz(p, "import { kitSchema, type KitSchema } from './kitSchema.js';\n\nexport type AppSchema = KitSchema;\n\nexport const schema = [...kitSchema];\n")
        return
    s = oku(p)
    if "kitSchema" in s:
        return
    for v in KIT_VARLIKLAR:
        s = re.sub(rf"^import \{{ {v} \}} from '\./{v}\.js';\n", "", s, flags=re.M)
        s = re.sub(rf"^\s*{v}: {v};\n", "", s, flags=re.M)
        s = re.sub(rf"\b{v},\s*", "", s)
        s = re.sub(rf",\s*{v}\b", "", s)
        s = re.sub(rf"\[\s*{v}\s*\]", "[]", s)
    s = "import { kitSchema, type KitSchema } from './kitSchema.js';\n" + s
    s2 = re.sub(r"export type (\w+) = \{", r"export type \1 = KitSchema & {", s, count=1)
    s2 = re.sub(r"export const schema = \[", "export const schema = [...kitSchema, ", s2, count=1)
    if s2 == s or "...kitSchema" not in s2:
        notlar.append("schema.ts otomatik düzenlenemedi: AppSchema = KitSchema & {...} ve schema = [...kitSchema, ...] yap.")
    s2 = s2.replace("[...kitSchema, ]", "[...kitSchema]")
    yaz(p, s2)


def yml_yamasi(app: Path, chatbot: bool, notlar: list[str]) -> None:
    p = app / "rayfin/rayfin.yml"
    s = oku(p)
    if not re.search(r"\n  data:\n    enabled: true", s):
        notlar.append("rayfin.yml'de data servisi kapalı: `data: enabled: true, dialect: mssql` yap.")
    if not re.search(r"\n  functions:\n    enabled: true", s):
        notlar.append("rayfin.yml'de functions servisi kapalı: `functions: enabled: true` yap.")
    gerek = [("YONETIM_SAHIPLERI", "Yonetim paneli sahipleri (virgulle ayrik e-postalar); yonetici ekleyip kaldirabilirler")]
    if chatbot:
        gerek.append(("GEMINI_API_KEY", "Analiz asistani icin Google Gemini API anahtari (yalniz sunucu fonksiyonu okur)"))
    for ad, aciklama in gerek:
        if re.search(rf"name:\s*{ad}\b", s):
            continue
        satir = f'  - name: {ad}\n    description: "{aciklama}"\n'
        s = re.sub(r"^secrets:\s*\[\s*\]\s*$", "secrets:", s, flags=re.M)
        if re.search(r"^secrets:\s*$", s, re.M):
            s = re.sub(r"^secrets:\s*\n", "secrets:\n" + satir, s, count=1, flags=re.M)
        else:
            s = s.rstrip() + "\nsecrets:\n" + satir
        notlar.append(f"Secret {ad} bildirildi: yayından önce `npx rayfin secret set --env-file <geçici dosya>` ile değer ver, dosyayı sil.")
    yaz(p, s)
    sg = app / "rayfin/functions/src/secrets.generated.ts"
    if sg.exists():
        t = oku(sg)
        for ad, _ in gerek:
            if ad not in t:
                t = re.sub(r"(interface RayfinSecretRegistry \{\n)", rf"\1    {ad}: string;\n", t, count=1)
        yaz(sg, t)


def paket_kontrol(app: Path, notlar: list[str]) -> None:
    pj = app / "rayfin/functions/package.json"
    if pj.exists():
        d = json.loads(oku(pj))
        if "mssql" not in d.get("dependencies", {}):
            notlar.append("Fonksiyonlarda mssql yok: `cd rayfin/functions && npm install mssql && npm install -D @types/mssql`.")


def kabuk_kontrol(app: Path) -> list[str]:
    """Kabuk bağlantıları: kullanım kaydı, yetkiye bağlı Yönetim sekmesi."""
    src = app / "src"
    metin = "\n".join(oku(p) for p in src.rglob("*.tsx") if "kit" not in p.parts and "__tests__" not in p.parts) if src.exists() else ""
    eksik = []
    if "useKullanimKaydi" not in metin:
        eksik.append("Kabukta useKullanimKaydi(sayfa) yok: kim hangi sayfaya girdi kaydedilmiyor.")
    if "useYonetim" not in metin or "<Yonetim" not in metin:
        eksik.append("Kabukta Yönetim sekmesi yok: useYonetim() ile yalnız yöneticiye göster, <Yonetim .../> ekle.")
    if "izinliSayfa" not in metin:
        eksik.append("Kabukta izinliSayfa yok: doğrudan #/yonetim adresi yetkisizi varsayılan sayfaya döndürmeli.")
    return eksik


# ------------------------------------------------------------------ komutlar


def kur(app: Path, chatbot: bool, zorla: bool) -> int:
    if not (app / "rayfin/rayfin.yml").exists():
        raise SystemExit(f"{app} bir Rayfin uygulaması değil (rayfin/rayfin.yml yok).")
    if not (app / "rayfin/functions/src/function_app.ts").exists():
        raise SystemExit("rayfin/functions/src/function_app.ts yok: önce `npx rayfin functions init` ile fonksiyonları aç.")
    eski = manifest_oku(app)
    chatbot = chatbot or bool(eski.get("chatbot"))
    notlar: list[str] = []
    hashler: dict[str, str] = {}
    for rel in secilen(chatbot):
        hedef = app / rel
        yeni = kit_metni(rel)
        if hedef.exists():
            mevcut = oku(hedef)
            bilinen = eski.get("dosyalar", {}).get(rel)
            if sha(mevcut) != sha(yeni) and sha(mevcut) != bilinen and not zorla:
                notlar.append(f"ATLANDI {rel}: uygulamada kitten farklı bir dosya var (eski kopya ya da elle değişiklik). İnceleyip --zorla ile değiştir.")
                hashler[rel] = bilinen or ""
                continue
        yaz(hedef, yeni)
        hashler[rel] = sha(yeni)
    bloklar = fonksiyon_yamasi(app, notlar)
    yer_yamasi(app, notlar)
    sema_yamasi(app, notlar)
    yml_yamasi(app, chatbot, notlar)
    paket_kontrol(app, notlar)
    ayar = app / "src/kitAyar.ts"
    if not ayar.exists():
        yaz(ayar, AYAR_TASLAK.replace("__CHATBOT__", "true" if chatbot else "false"))
        notlar.append("src/kitAyar.ts oluşturuldu: KAYNAKLAR'ı gerçek veri kaynaklarıyla doldur (TODO kalmasın).")
    yaz(app / MANIFEST, json.dumps({"kit": "rayfin-yonetim", "surum": SURUM, "chatbot": chatbot, "dosyalar": hashler, "bloklar": bloklar}, ensure_ascii=False, indent=2) + "\n")
    notlar += kabuk_kontrol(app)
    print(f"rayfin-yonetim {SURUM} {'güncellendi' if eski else 'kuruldu'}: {app.name} ({'asistanlı' if chatbot else 'asistansız'}), {len(hashler)} dosya.")
    for n in notlar:
        print(f"  - {n}")
    return 0


def kontrol(app: Path) -> list[str]:
    m = manifest_oku(app)
    if not m:
        return [f"Yönetim kiti kurulu değil: python {Path(__file__).as_posix()} kur {app.as_posix()}"]
    sorun: list[str] = []
    chatbot = bool(m.get("chatbot"))
    for rel in secilen(chatbot):
        p = app / rel
        if not p.exists():
            sorun.append(f"Kit dosyası eksik: {rel}")
            continue
        h = sha(oku(p))
        if h != sha(kit_metni(rel)):
            if h == m.get("dosyalar", {}).get(rel):
                sorun.append(f"Kit dosyası güncel değil: {rel} (kit.py guncelle)")
            else:
                sorun.append(f"Kit dosyası elle değiştirilmiş: {rel} (ortak kodu Munin'deki kitte değiştir, sonra kit.py guncelle)")
    fa = app / "rayfin/functions/src/function_app.ts"
    s = oku(fa) if fa.exists() else ""
    beklenen = {"import": IMPORT_BLOK, "yonetim": yonetim_blogu()}
    for ad, metin in beklenen.items():
        b = blok_bul(s, ad)
        if not b:
            sorun.append(f"function_app.ts'te kit bloğu yok: rayfin-kit:{ad}")
        elif s.count(f"// <rayfin-kit:{ad}>") > 1:
            sorun.append(f"function_app.ts'te kit bloğu birden çok: rayfin-kit:{ad}")
        elif sha(b.group(0)) != sha(metin):
            sorun.append(f"function_app.ts kit bloğu kitten farklı (elle değişmiş ya da eski): rayfin-kit:{ad} (kit.py guncelle)")
    sema = app / "rayfin/data/schema.ts"
    if not sema.exists() or "...kitSchema" not in oku(sema):
        sorun.append("schema.ts kit tablolarını içermiyor (...kitSchema).")
    yml = oku(app / "rayfin/rayfin.yml")
    if not re.search(r"name:\s*YONETIM_SAHIPLERI\b", yml):
        sorun.append("rayfin.yml'de YONETIM_SAHIPLERI secret'ı bildirilmemiş.")
    if chatbot and not re.search(r"name:\s*GEMINI_API_KEY\b", yml):
        sorun.append("Asistan kurulu ama rayfin.yml'de GEMINI_API_KEY secret'ı yok.")
    ayar = app / "src/kitAyar.ts"
    if not ayar.exists():
        sorun.append("src/kitAyar.ts yok (veri kaynakları).")
    elif "TODO" in oku(ayar):
        sorun.append("src/kitAyar.ts'te TODO var: veri kaynakları doldurulmamış.")
    sorun += kabuk_kontrol(app)
    return sorun


def main() -> int:
    for akis in (sys.stdout, sys.stderr):
        try:
            akis.reconfigure(encoding="utf-8")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    alt = ap.add_subparsers(dest="komut", required=True)
    k = alt.add_parser("kur")
    k.add_argument("uygulama")
    k.add_argument("--chatbot", action="store_true", help="analiz asistanını da kur (Gemini, aynı model, bütçe + sınır)")
    k.add_argument("--zorla", action="store_true", help="kitten farklı mevcut dosyaların üstüne yaz")
    g = alt.add_parser("guncelle")
    g.add_argument("uygulama")
    c = alt.add_parser("kontrol")
    c.add_argument("uygulama")
    c.add_argument("--json", action="store_true")
    a = ap.parse_args()
    app = Path(a.uygulama).resolve()
    if a.komut == "kur":
        return kur(app, a.chatbot, a.zorla)
    if a.komut == "guncelle":
        if not manifest_oku(app):
            raise SystemExit("Kit kurulu değil: önce kur.")
        return kur(app, False, False)
    sorun = kontrol(app)
    if a.json:
        print(json.dumps({"temiz": not sorun, "sorunlar": sorun}, ensure_ascii=False))
    else:
        print("Temiz" if not sorun else "\n".join(f"- {x}" for x in sorun))
    return 0 if not sorun else 1


if __name__ == "__main__":
    sys.exit(main())
