/**
 * rayfin-yonetim kiti — Yönetim sekmesi kimde görünür. Karar SUNUCUDA verilir (yonetimDurumu: doğrulanmış e-posta +
 * YONETIM_SAHIPLERI secret'ı + AdminUsers tablosu). Ön yüzde e-posta listesi yok; bu yalnız sekmeyi göster/gizle kararıdır,
 * panelin verisi yine sunucuda her istekte yetki kontrolünden geçer. Hata = yetkisiz (fail-closed). Elle değiştirme.
 */
import { useEffect, useState } from 'react';

import { kitFonksiyon } from './api';

export interface YonetimDurumu {
  hazir: boolean;
  email: string;
  sahip: boolean;
  yonetici: boolean;
}

const YOK: YonetimDurumu = { hazir: true, email: '', sahip: false, yonetici: false };
let bekleyen: Promise<YonetimDurumu> | null = null;

export function yonetimDurumuAl(yenile = false): Promise<YonetimDurumu> {
  if (!bekleyen || yenile)
    bekleyen = kitFonksiyon<{ email?: unknown; sahip?: unknown; yonetici?: unknown }>('yonetimDurumu')
      .then((r) => ({ hazir: true, email: String(r?.email ?? ''), sahip: r?.sahip === true, yonetici: r?.yonetici === true }))
      .catch(() => YOK);
  return bekleyen;
}

/** Test için önbelleği boşaltır. */
export function yonetimDurumuSifirla() {
  bekleyen = null;
}

export function useYonetim(): YonetimDurumu {
  const [d, setD] = useState<YonetimDurumu>({ ...YOK, hazir: false });
  useEffect(() => {
    let canli = true;
    void yonetimDurumuAl().then((v) => canli && setD(v));
    return () => {
      canli = false;
    };
  }, []);
  return d;
}

/** Yönetim sayfası yalnız yöneticiye: başkası doğrudan adresle gelirse varsayılan sayfa (yetkiniz yok yazılmaz). */
export function izinliSayfa<T extends string>(istenen: T, yonetici: boolean, varsayilan: T, yonetimId = 'yonetim'): T {
  return istenen === yonetimId && !yonetici ? varsayilan : istenen;
}
