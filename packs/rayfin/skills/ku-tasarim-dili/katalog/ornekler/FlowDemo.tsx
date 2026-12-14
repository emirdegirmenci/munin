import '@xyflow/react/dist/style.css';
import { Background, Controls, MarkerType, MiniMap, Position, ReactFlow, type Edge, type Node } from '@xyflow/react';
import { SUBTITLE } from './data';
import { kuFlowArrowColor, kuFlowBackground, kuFlowEdge, kuFlowNode } from '../../ku-tema/reactflow';
import './diagram.css';

const src = kuFlowNode.source;
const fab = kuFlowNode.platform;
const pano = kuFlowNode.app;
const yon = kuFlowNode.person;
const side = { sourcePosition: Position.Right, targetPosition: Position.Left };

const nodes: Node[] = [
  { id: 'e', position: { x: 0, y: 0 }, data: { label: 'Kaynak · E-posta arşivi' }, style: src, ...side },
  { id: 'i', position: { x: 0, y: 90 }, data: { label: 'Kaynak · İntranet' }, style: src, ...side },
  { id: 'm', position: { x: 0, y: 180 }, data: { label: 'Kaynak · Mobil uygulama' }, style: src, ...side },
  { id: 'lh', position: { x: 280, y: 90 }, data: { label: 'Fabric · Lakehouse (ham)' }, style: fab, ...side },
  { id: 'sm', position: { x: 590, y: 90 }, data: { label: 'Fabric · Anlamsal model' }, style: fab, ...side },
  { id: 'p', position: { x: 880, y: 90 }, data: { label: 'Pano (React)' }, style: pano, ...side },
  { id: 'y', position: { x: 1160, y: 20 }, data: { label: 'Yönetici · haftalık özet' }, style: yon, ...side },
  { id: 'y2', position: { x: 1160, y: 160 }, data: { label: 'Yönetici · mobil bildirim' }, style: yon, ...side },
];
const arrow = { markerEnd: { type: MarkerType.ArrowClosed, color: kuFlowArrowColor }, ...kuFlowEdge };
const edges: Edge[] = [
  { id: 'e1', source: 'e', target: 'lh', ...arrow },
  { id: 'e2', source: 'i', target: 'lh', ...arrow },
  { id: 'e3', source: 'm', target: 'lh', ...arrow },
  { id: 'e4', source: 'lh', target: 'sm', label: 'günlük yenileme', ...arrow, animated: true },
  { id: 'e5', source: 'sm', target: 'p', ...arrow },
  { id: 'e6', source: 'p', target: 'y', ...arrow },
  { id: 'e7', source: 'p', target: 'y2', label: 'eşik aşılırsa', ...arrow },
];

export default function FlowDemo() {
  return (
    <div className="dg">
      <header>
        <h1>Veri akışı · React Flow</h1>
        <p>Kaynak → Fabric → Pano → Yönetici · düğümler sürüklenebilir, yakınlaştırılabilir · {SUBTITLE}</p>
      </header>
      <div className="dg-canvas">
        <ReactFlow nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.15 }} proOptions={{ hideAttribution: false }}>
          <Background gap={18} color={kuFlowBackground.color} bgColor={kuFlowBackground.bg} />
          <Controls />
          <MiniMap pannable zoomable />
        </ReactFlow>
      </div>
    </div>
  );
}
