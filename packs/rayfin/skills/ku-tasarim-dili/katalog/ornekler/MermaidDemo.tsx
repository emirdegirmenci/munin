import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import './diagram.css';
import { kuMermaidClassDefs, kuMermaidConfig } from '../../ku-tema/mermaid';

const FLOW = `flowchart TB
  K1[E-posta arşivi] --> L[(Fabric Lakehouse)]
  K2[İntranet] --> L
  K3[Mobil uygulama] --> L
  L -->|günlük yenileme| M[Anlamsal model]
  M --> P[Pano]
  P --> Y1([Yönetici: haftalık özet])
  P -->|eşik aşılırsa| Y2([Yönetici: bildirim])
${kuMermaidClassDefs}
  class K1,K2,K3 src
  class L,M fab
  class Y1,Y2 out`;

const SEQ = `sequenceDiagram
  autonumber
  participant Y as Yönetici
  participant P as Pano
  participant F as Fabric
  Y->>P: Panoyu açar
  P->>F: Son 9 ayın sayıları
  F-->>P: Aylık + birim kırılımı
  P-->>Y: KPI kartları ve grafikler
  Y->>P: "Bilgi İşlem" birimine tıklar
  P->>F: Filtreli sorgu
  F-->>P: Birim ayrıntısı
  P-->>Y: Güncellenmiş görünüm`;

mermaid.initialize(kuMermaidConfig);

function Diagram({ id, code }: { id: string; code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    mermaid
      .render(id, code)
      .then(({ svg }) => {
        if (live && ref.current) ref.current.innerHTML = svg;
      })
      .catch((e: unknown) => live && setErr(String(e)));
    return () => {
      live = false;
    };
  }, [id, code]);
  return err ? <pre style={{ color: '#b91c1c', whiteSpace: 'pre-wrap' }}>{err}</pre> : <div className="dg-svg" ref={ref} />;
}

export default function MermaidDemo() {
  return (
    <div className="dg">
      <header>
        <h1>Mermaid · metinden diyagram</h1>
        <p>Aynı veri akışı (akış şeması) ve bir pano oturumu (sıralama diyagramı); diyagramlar metin olarak sürümlenir.</p>
      </header>
      <div className="dg-two">
        <div className="dg-pane">
          <h3>Akış şeması</h3>
          <Diagram id="mm-flow" code={FLOW} />
        </div>
        <div className="dg-pane">
          <h3>Sıralama diyagramı</h3>
          <Diagram id="mm-seq" code={SEQ} />
        </div>
      </div>
    </div>
  );
}
