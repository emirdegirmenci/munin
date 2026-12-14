import '@excalidraw/excalidraw/index.css';
import { Excalidraw, convertToExcalidrawElements } from '@excalidraw/excalidraw';
import './diagram.css';
import { KU } from '../../ku-tema/palette';

// Yazı tiplerini CDN yerine kendi sunucumuzdan (public/fonts) yükle.
(window as unknown as { EXCALIDRAW_ASSET_PATH: string }).EXCALIDRAW_ASSET_PATH = window.location.origin + window.location.pathname;

type Skel = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>;

const rect = (id: string, x: number, y: number, text: string, bg: string): Skel[number] => ({
  type: 'rectangle',
  id,
  x,
  y,
  width: 200,
  height: 70,
  backgroundColor: bg,
  strokeColor: KU.ink,
  fillStyle: 'hachure',
  roundness: { type: 3 },
  label: { text, fontSize: 18 },
});
const arrow = (from: string, to: string, x: number, y: number, w: number, h: number, text?: string): Skel[number] => ({
  type: 'arrow',
  x,
  y,
  width: w,
  height: h,
  start: { id: from },
  end: { id: to },
  ...(text ? { label: { text, fontSize: 14 } } : {}),
});

// Serbest metnin genişliği el yazısı yazı tipi yüklenmeden (daha dar yedek yazı tipiyle) ölçülüyor;
// sondaki bölünmez boşluklar kırpılmayı önlüyor.
const PAD = '    ';

const skeleton: Skel = [
  { type: 'text', x: 0, y: -90, text: 'Duyuru verisi nasıl panoya geliyor?' + PAD, fontSize: 26, strokeColor: KU.ink },
  rect('k1', 0, 0, 'E-posta arşivi', '#9dc8f7'),
  rect('k2', 0, 110, 'İntranet', '#9dc8f7'),
  rect('k3', 0, 220, 'Mobil uygulama', '#9dc8f7'),
  rect('f', 320, 110, 'Fabric\nLakehouse + model', '#8fe3df'),
  rect('p', 640, 110, 'Pano', '#fbd98a'),
  rect('y', 960, 110, 'Yönetici', '#e9a3ad'),
  arrow('k1', 'f', 200, 35, 120, 105),
  arrow('k2', 'f', 200, 145, 120, 0),
  arrow('k3', 'f', 200, 255, 120, -105),
  arrow('f', 'p', 520, 145, 120, 0, 'günlük'),
  arrow('p', 'y', 840, 145, 120, 0),
  { type: 'text', x: 640, y: 210, text: 'KPI + 4 grafik' + PAD, fontSize: 16, strokeColor: KU.mute },
];

const elements = convertToExcalidrawElements(skeleton);

export default function ExcalidrawDemo() {
  return (
    <div className="dg">
      <header>
        <h1>Excalidraw · el çizimi tarzı</h1>
        <p>Aynı veri akışı; tuval düzenlenebilir (sürükle, çiz, yazı ekle). Yazı tipleri yerel olarak sunuluyor.</p>
      </header>
      <div className="dg-canvas">
        <Excalidraw
          langCode="tr-TR"
          initialData={{ elements, appState: { viewBackgroundColor: '#ffffff', currentItemFontFamily: 1 }, scrollToContent: true }}
        />
      </div>
    </div>
  );
}
