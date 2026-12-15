/**
 * rayfin-yonetim kiti — güvenlik ve davranış testleri (kit.py ile kurulur; elle değiştirme).
 * Sunucu tarafı: girişsiz 401, yetkisiz 403, sahip olmayan yönetici ekleyemez, başka alan adı eklenemez,
 * doğrulanmış e-posta alınamazsa ret (fail-closed), istemci e-postasına güvenilmez, girdiler süzülür.
 * Ön yüz: Yönetim sekmesi hata/yetkisizlikte gizli, doğrudan adres varsayılan sayfaya döner, ekleme formu yalnız sahibe.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ayarDogrula,
  dogrulanmisEposta,
  epostaNormal,
  girisGerekli,
  olaylariTemizle,
  sahipListesi,
  yetkiKarari,
  YetkiHatasi,
  type KitKimlikCtx,
} from '../../rayfin/functions/src/kit/cekirdekYetki';
import {
  ayarKaydet,
  kullaniciHatasi,
  kullanimKaydet,
  yetkiDurumu,
  yonetimVerisi,
  yoneticiEkle,
  yoneticiKaldir,
  type KitHavuz,
} from '../../rayfin/functions/src/kit/yonetim';

const SAHIP = 'sahip@example.com';
const YONETICI = 'yonetici@example.com';
const SIRADAN = 'siradan@example.com';

function ctx(email: string | null, opts: { giris?: boolean; sahipler?: string; claimsHata?: boolean; secretHata?: boolean } = {}): KitKimlikCtx {
  const { giris = true, sahipler = SAHIP, claimsHata = false, secretHata = false } = opts;
  return {
    user: giris ? { id: 'sub-1' } : undefined,
    getClaims: () => {
      if (claimsHata) throw new Error('token doğrulanamadı');
      return { email: email ?? undefined };
    },
    Secrets: secretHata
      ? new Proxy({}, { get: () => { throw new Error('secret yok'); } })
      : { YONETIM_SAHIPLERI: sahipler },
  };
}

/** Sahte SQL havuzu: sorguları kaydeder; AdminUsers'ta YONETICI aktif. */
function havuz(opts: { chatHata?: string } = {}) {
  const sorgular: { sql: string; p: Record<string, unknown> }[] = [];
  const h: KitHavuz = {
    request() {
      const p: Record<string, unknown> = {};
      const istek = {
        input(ad: string, deger: unknown) {
          p[ad] = deger;
          return istek;
        },
        async query(sql: string) {
          sorgular.push({ sql, p });
          if (opts.chatHata && /FROM dbo\.ChatLogs/.test(sql)) throw new Error(opts.chatHata);
          if (/FROM dbo\.AdminUsers WHERE email = @e AND status = 'aktif'/.test(sql)) return { recordset: p.e === YONETICI ? [{ v: 1 }] : [] };
          if (/SELECT TOP 1 status FROM dbo\.AdminUsers/.test(sql)) return { recordset: p.e === YONETICI ? [{ status: 'aktif' }] : [] };
          return { recordset: [] };
        },
      };
      return istek;
    },
  };
  return { h, sorgular };
}

const yazdi = <T extends { sql: string }>(s: T[]) => s.filter((x) => /^\s*(INSERT|UPDATE|SET XACT_ABORT)/i.test(x.sql));
/** Yönetici/ayar tablosuna yazan sorgular (ret denetim kaydı hariç). */
const degisiklik = <T extends { sql: string }>(s: T[]) => yazdi(s).filter((x) => /AdminUsers|AppSettings/.test(x.sql));

describe('kit sunucu — kimlik ve yetki çekirdeği', () => {
  it('girişsiz 401', () => {
    expect(() => girisGerekli(ctx(SAHIP, { giris: false }))).toThrow(YetkiHatasi);
    try {
      girisGerekli(ctx(SAHIP, { giris: false }));
    } catch (e) {
      expect((e as YetkiHatasi).kod).toBe(401);
    }
  });
  it('e-posta küçük harfe iner, geçersiz olan reddedilir', () => {
    expect(epostaNormal(' SAHIP@Example.com ')).toBe(SAHIP);
    expect(epostaNormal('x')).toBeNull();
    expect(epostaNormal('a@b')).toBeNull();
    expect(epostaNormal("a'; DROP TABLE x;--@example.com")).toBeNull();
  });
  it('token doğrulanamazsa e-posta yok (fail-closed)', () => {
    expect(dogrulanmisEposta(ctx(SAHIP, { claimsHata: true }))).toBeNull();
    expect(yetkiKarari(null, new Set([SAHIP]), true)).toEqual({ email: '', sahip: false, yonetici: false });
  });
  it('sahipler secretten; secret yoksa kimse sahip değil', () => {
    expect([...sahipListesi(ctx(null, { sahipler: `${SAHIP}; IKINCI@example.com\n bozuk` }))]).toEqual([SAHIP, 'ikinci@example.com']);
    expect(sahipListesi(ctx(null, { secretHata: true })).size).toBe(0);
    expect(sahipListesi(ctx(null, { sahipler: '' })).size).toBe(0);
  });
  it('ayar: bilinmeyen ad ve aralık dışı değer reddedilir', () => {
    expect(() => ayarDogrula('baska', '1')).toThrow();
    expect(() => ayarDogrula('monthly_budget_usd', '-1')).toThrow();
    expect(() => ayarDogrula('monthly_budget_usd', '1000')).toThrow();
    expect(() => ayarDogrula('daily_limit', '2.5')).toThrow();
    expect(ayarDogrula('monthly_budget_usd', '1,5')).toEqual({ ad: 'monthly_budget_usd', deger: '1.5' });
  });
  it('kullanım olayları süzülür: bilinmeyen tür atılır, en çok 50, metin kısalır, saat düzelir', () => {
    const simdi = new Date('2026-12-15T10:00:00Z');
    const r = olaylariTemizle(
      [
        { kind: 'page_view', page: 'x'.repeat(100), detail: 'a\u0000b', at: '2026-12-15T09:59:00Z' },
        { kind: 'hack', page: 'p' },
        { kind: 'filter', page: 'p', at: '2020-01-01T00:00:00Z' },
        null,
      ],
      simdi,
    );
    expect(r).toHaveLength(2);
    expect(r[0].page).toHaveLength(64);
    expect(r[0].detail).toBe('a b');
    expect(r[1].at).toEqual(simdi);
    expect(olaylariTemizle(Array.from({ length: 80 }, () => ({ kind: 'page_view' })))).toHaveLength(50);
    expect(olaylariTemizle('değil')).toEqual([]);
  });
});

describe('kit sunucu — yönetim fonksiyonları', () => {
  it('yetkiDurumu: sahip, tablodaki yönetici, sıradan kullanıcı', async () => {
    expect(await yetkiDurumu(ctx(SAHIP), havuz().h)).toEqual({ email: SAHIP, sahip: true, yonetici: true });
    expect(await yetkiDurumu(ctx(YONETICI), havuz().h)).toEqual({ email: YONETICI, sahip: false, yonetici: true });
    expect(await yetkiDurumu(ctx(SIRADAN), havuz().h)).toEqual({ email: SIRADAN, sahip: false, yonetici: false });
  });
  it('yonetimVerisi: girişsiz 401, sıradan kullanıcı 403 ve hiçbir veri sorgusu çalışmaz', async () => {
    await expect(yonetimVerisi(ctx(SAHIP, { giris: false }), havuz().h, 30)).rejects.toMatchObject({ kod: 401 });
    const { h, sorgular } = havuz();
    await expect(yonetimVerisi(ctx(SIRADAN), h, 30)).rejects.toMatchObject({ kod: 403 });
    expect(sorgular.some((s) => /UsageEvents|ChatLogs|AppSettings|AdminAudits/.test(s.sql))).toBe(false);
  });
  it('yonetimVerisi: token doğrulanamazsa secret sahibi bile reddedilir', async () => {
    await expect(yonetimVerisi(ctx(SAHIP, { claimsHata: true }), havuz().h, 30)).rejects.toMatchObject({ kod: 403 });
  });
  it('yonetimVerisi: yönetici görür', async () => {
    const v = await yonetimVerisi(ctx(YONETICI), havuz().h, 30);
    expect(v.durum.yonetici).toBe(true);
    expect(v.gun).toBe(30);
  });
  it('yoneticiEkle: yalnız sahip; yönetici ve sıradan kullanıcı 403, değişiklik yok, deneme denetime yazılır', async () => {
    for (const e of [YONETICI, SIRADAN]) {
      const { h, sorgular } = havuz();
      await expect(yoneticiEkle(ctx(e), h, 'yeni@example.com')).rejects.toMatchObject({ kod: 403 });
      expect(degisiklik(sorgular)).toHaveLength(0);
      const red = yazdi(sorgular);
      expect(red).toHaveLength(1);
      expect(red[0].p).toMatchObject({ actor: e, action: 'red_yonetici_ekle', target: 'yeni@example.com' });
    }
  });
  it('yoneticiEkle: başka alan adı 403; geçersiz e-posta reddedilir', async () => {
    const { h, sorgular } = havuz();
    await expect(yoneticiEkle(ctx(SAHIP), h, 'disari@example.org')).rejects.toMatchObject({ kod: 403 });
    await expect(yoneticiEkle(ctx(SAHIP), h, 'bozuk')).rejects.toThrow('Geçerli bir e-posta');
    expect(degisiklik(sorgular)).toHaveLength(0);
  });
  it('yoneticiEkle: sahip ekler, kim/kimi/eski/yeni denetime yazılır', async () => {
    const { h, sorgular } = havuz();
    expect(await yoneticiEkle(ctx(SAHIP), h, 'Yeni@Example.com')).toBe('yeni@example.com');
    const w = yazdi(sorgular);
    // değişiklik ve denetim TEK transaction: biri yazılamazsa ikisi de geri alınır
    expect(w).toHaveLength(1);
    expect(w[0].sql).toMatch(/SET XACT_ABORT ON; BEGIN TRAN;[\s\S]*INSERT INTO dbo\.AdminUsers[\s\S]*INSERT INTO dbo\.AdminAudits[\s\S]*COMMIT TRAN/);
    expect(w[0].p).toMatchObject({ e: 'yeni@example.com', u: SAHIP, actor: SAHIP, action: 'yonetici_ekle', target: 'yeni@example.com', new: 'aktif' });
  });
  it('yoneticiKaldir: yalnız sahip; kayıt silinmez, durum değişir ve denetime yazılır', async () => {
    await expect(yoneticiKaldir(ctx(YONETICI), havuz().h, YONETICI)).rejects.toMatchObject({ kod: 403 });
    const { h, sorgular } = havuz();
    await yoneticiKaldir(ctx(SAHIP), h, YONETICI);
    expect(sorgular.some((s) => /DELETE/i.test(s.sql))).toBe(false);
    expect(yazdi(sorgular).map((s) => s.sql).join()).toMatch(/status = 'kaldirildi'[\s\S]*AdminAudits/);
  });
  it('ayarKaydet: sıradan kullanıcı 403; yönetici kaydeder, eski/yeni denetime yazılır', async () => {
    await expect(ayarKaydet(ctx(SIRADAN), havuz().h, 'daily_limit', '10')).rejects.toMatchObject({ kod: 403 });
    const { h, sorgular } = havuz();
    await ayarKaydet(ctx(YONETICI), h, 'daily_limit', '10');
    const a = yazdi(sorgular).find((s) => /AdminAudits/.test(s.sql));
    expect(a?.sql).toMatch(/BEGIN TRAN;[\s\S]*AppSettings[\s\S]*AdminAudits[\s\S]*COMMIT TRAN/);
    expect(a?.p).toMatchObject({ actor: YONETICI, action: 'ayar', target: 'daily_limit', new: '10' });
  });
  it('yonetimVerisi: soru kaydı okunamazsa hata panele gider; yalnız tablo yoksa boş', async () => {
    await expect(yonetimVerisi(ctx(YONETICI), havuz({ chatHata: 'Login timeout' }).h, 30)).rejects.toThrow('Login timeout');
    const v = await yonetimVerisi(ctx(YONETICI), havuz({ chatHata: "Invalid object name 'dbo.ChatLogs'." }).h, 30);
    expect(v.sorular).toEqual([]);
  });
  it('kullanıcıya giden hata: yetki kodu korunur, teknik ayrıntı gizlenir', () => {
    const y = kullaniciHatasi(new YetkiHatasi('Yetkiniz yok', 403));
    expect(y).toBeInstanceOf(YetkiHatasi);
    expect((y as YetkiHatasi).kod).toBe(403);
    expect(kullaniciHatasi(new Error("Invalid column name 'x' at 10.0.0.1")).message).toBe('İşlem şu an yapılamadı, lütfen tekrar deneyin.');
  });
  it('kullanimKaydet: girişsiz 401; e-posta tokendan, istemciden değil', async () => {
    await expect(kullanimKaydet(ctx(SIRADAN, { giris: false }), havuz().h, { events: [{ kind: 'page_view' }], sessionId: 's', screenW: 1, browser: 'x' })).rejects.toMatchObject({ kod: 401 });
    const { h, sorgular } = havuz();
    const n = await kullanimKaydet(ctx(SIRADAN), h, { events: [{ kind: 'page_view', page: 'ana', email: SAHIP }], sessionId: 's', screenW: 99999, browser: 'x' });
    expect(n).toBe(1);
    expect(sorgular[0].p).toMatchObject({ email: SIRADAN, uid: 'sub-1', w: 20000, page: 'ana' });
  });
});

// ------------------------------------------------------------------ ön yüz

const kitFonksiyon = vi.fn();
vi.mock('@/kit/api', () => ({
  kitFonksiyon: (...a: unknown[]) => kitFonksiyon(...a),
  hataMetni: (e: unknown) => (e instanceof Error ? e.message : String(e)),
}));

const { izinliSayfa, useYonetim, yonetimDurumuSifirla } = await import('@/kit/yetki');
const { Yonetim } = await import('@/kit/Yonetim');

function Durum() {
  const d = useYonetim();
  return <span>{d.hazir ? (d.yonetici ? 'yonetici' : 'yok') : 'bekliyor'}</span>;
}

const BOS_VERI = {
  durum: { email: YONETICI, sahip: false, yonetici: true },
  gun: 30,
  ayarlar: {},
  sahipSayisi: 1,
  yoneticiler: [],
  sayfalar: [],
  kisiler: [],
  gunluk: [],
  sonOlaylar: [],
  sorular: [],
  denetim: [],
};

describe('kit ön yüz', () => {
  beforeEach(() => {
    yonetimDurumuSifirla();
    kitFonksiyon.mockReset();
  });
  afterEach(() => vi.clearAllMocks());

  it('doğrudan /yonetim adresi yetkisizi varsayılan sayfaya döndürür', () => {
    expect(izinliSayfa('yonetim', false, 'ana')).toBe('ana');
    expect(izinliSayfa('yonetim', true, 'ana')).toBe('yonetim');
    expect(izinliSayfa('rapor', false, 'ana')).toBe('rapor');
  });
  it('sunucu hatası = yetkisiz (sekme gizli)', async () => {
    kitFonksiyon.mockRejectedValue(new Error('ağ'));
    render(<Durum />);
    await waitFor(() => expect(screen.getByText('yok')).toBeTruthy());
  });
  it('sunucu "yonetici: true" demedikçe yetki yok', async () => {
    kitFonksiyon.mockResolvedValue({ yonetici: 'true' });
    render(<Durum />);
    await waitFor(() => expect(screen.getByText('yok')).toBeTruthy());
  });
  it('panel verisi istemci tarafından nesneye çevrilmiş gelse de açılır', async () => {
    kitFonksiyon.mockResolvedValue(BOS_VERI);
    render(<Yonetim chatbot={false} kaynaklar={{ akis: [], satirlar: [] }} />);
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Kullanım' })).toBeTruthy());
    expect(screen.queryByText(/okunamadı/)).toBeNull();
  });
  it('yönetici ekleme formu yalnız sahibe görünür', async () => {
    kitFonksiyon.mockResolvedValue(JSON.stringify(BOS_VERI));
    const { unmount } = render(<Yonetim chatbot={false} kaynaklar={{ akis: [], satirlar: [] }} />);
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Yöneticiler' })).toBeTruthy());
    expect(screen.queryByRole('tab', { name: 'Asistan' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Yöneticiler' }));
    await waitFor(() => expect(screen.getByText(/Ekleme ve kaldırma yalnız sahiplere açık/)).toBeTruthy());
    expect(screen.queryByLabelText('Yönetici e-postası')).toBeNull();
    unmount();

    kitFonksiyon.mockResolvedValue(JSON.stringify({ ...BOS_VERI, durum: { email: SAHIP, sahip: true, yonetici: true } }));
    render(<Yonetim chatbot kaynaklar={{ akis: [], satirlar: [] }} />);
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Asistan' })).toBeTruthy());
    fireEvent.click(screen.getByRole('tab', { name: 'Yöneticiler' }));
    await waitFor(() => expect(screen.getByLabelText('Yönetici e-postası')).toBeTruthy());
  });
});
