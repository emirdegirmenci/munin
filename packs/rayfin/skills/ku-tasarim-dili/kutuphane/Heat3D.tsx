import { useEffect, useRef, type JSX } from 'react';
import * as THREE from 'three';

/* Optional 3D view of a weekday x hour count matrix.
   Hours run along X, weekdays along Z. Bars grow from the floor. */

const RAMP = ['#eef5fe', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
const ZERO_COLOR = '#e4e7ee';
const FLOOR_COLOR = '#f3f5f9';
const LABEL_COLOR = '#6b6a78';
const MAX_H = 3;
const ZERO_H = 0.04;
const BAR = 0.78; // bar footprint inside a 1x1 cell
const GROW_MS = 900;
const UPDATE_MS = 450;
const STAGGER_MS = 22; // per hour column
const PHI_MIN = 0.45; // polar angle from vertical (rad)
const PHI_MAX = 1.2;

type HoverInfo = { row: string; hour: number; value: number; clientX: number; clientY: number };

type Props = {
  rows: string[];
  cols: number[];
  value: (r: number, c: number) => number;
  onHover?: (info: HoverInfo | null) => void;
};

type BarData = { r: number; c: number; v: number; from: number; to: number; delay: number };

type Ctx = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  content: THREE.Group;
  boxGeo: THREE.BoxGeometry;
  bars: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>[];
  heights: Map<string, number>;
  anim: { start: number; duration: number } | null;
  view: { theta: number; phi: number; radius: number; minR: number; maxR: number };
  grid: { w: number; d: number };
  hovered: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial> | null;
  invalidate: () => void;
  frame: () => void;
};

function rampColor(v: number, max: number): string {
  if (v <= 0 || max <= 0) return ZERO_COLOR;
  const i = Math.max(1, Math.min(7, Math.ceil((v / max) * 7)));
  return RAMP[i];
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function makeLabel(text: string, align: 'left' | 'right' | 'center'): THREE.Sprite {
  const W = 256;
  const H = 64;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  if (g) {
    g.font = "500 34px 'Segoe UI', system-ui, sans-serif";
    g.fillStyle = LABEL_COLOR;
    g.textBaseline = 'middle';
    g.textAlign = align;
    const x = align === 'left' ? 4 : align === 'right' ? W - 4 : W / 2;
    g.fillText(text, x, H / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(1.6, 0.4, 1);
  if (align === 'right') s.center.set(1, 0.5);
  else if (align === 'left') s.center.set(0, 0.5);
  return s;
}

function disposeGroup(group: THREE.Group) {
  for (const child of [...group.children]) {
    group.remove(child);
    if (child instanceof THREE.Mesh) {
      // shared box geometry is disposed with the context; floor geometry is unique
      if (child.userData.ownGeo) (child.geometry as THREE.BufferGeometry).dispose();
      (child.material as THREE.Material).dispose();
    } else if (child instanceof THREE.Sprite) {
      child.material.map?.dispose();
      child.material.dispose();
    }
  }
}

function updateCamera(ctx: Ctx) {
  const { theta, phi, radius } = ctx.view;
  const sp = Math.sin(phi);
  ctx.camera.position.set(radius * sp * Math.sin(theta), radius * Math.cos(phi), radius * sp * Math.cos(theta));
  ctx.camera.lookAt(0, 0.6, 0);
}

/** Distance at which a sphere around the grid fits the current frustum. */
function fitRadius(ctx: Ctx): number {
  const { w, d } = ctx.grid;
  const r = Math.sqrt((w / 2 + 1.2) ** 2 + (d / 2 + 1) ** 2 + (MAX_H / 2) ** 2);
  const vfov = THREE.MathUtils.degToRad(ctx.camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * ctx.camera.aspect);
  return (r / Math.sin(Math.min(vfov, hfov) / 2)) * 0.92;
}

export default function Heat3D({ rows, cols, value, onHover }: Props): JSX.Element {
  const boxRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<Ctx | null>(null);
  const hoverRef = useRef(onHover);
  hoverRef.current = onHover;

  /* One-time scene, renderer, controls, resize, cleanup. */
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    box.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd9dfe8, 1.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-6, 12, 8);
    scene.add(sun);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    const content = new THREE.Group();
    scene.add(content);

    const boxGeo = new THREE.BoxGeometry(BAR, 1, BAR);
    boxGeo.translate(0, 0.5, 0); // base sits on the floor; scale.y = height

    let raf = 0;
    const ctx: Ctx = {
      renderer,
      scene,
      camera,
      content,
      boxGeo,
      bars: [],
      heights: new Map(),
      anim: null,
      view: { theta: Math.PI / 5, phi: 0.92, radius: 20, minR: 8, maxR: 40 },
      grid: { w: 16, d: 7 },
      hovered: null,
      invalidate: () => {
        if (!raf) raf = requestAnimationFrame(ctx.frame);
      },
      frame: () => {
        raf = 0;
        const a = ctx.anim;
        if (a) {
          const now = performance.now();
          let running = false;
          for (const m of ctx.bars) {
            const b = m.userData as BarData;
            const t = Math.min(1, Math.max(0, (now - a.start - b.delay) / a.duration));
            if (t < 1) running = true;
            m.scale.y = b.from + (b.to - b.from) * easeOut(t);
          }
          if (running) ctx.invalidate();
          else ctx.anim = null;
        }
        renderer.render(scene, camera);
      },
    };
    ctxRef.current = ctx;

    let sized = false;
    const resize = () => {
      const w = Math.max(1, box.clientWidth);
      const h = Math.max(1, box.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const fit = fitRadius(ctx);
      ctx.view.minR = fit * 0.55;
      ctx.view.maxR = fit * 1.6;
      ctx.view.radius = !sized ? fit : THREE.MathUtils.clamp(ctx.view.radius, ctx.view.minR, ctx.view.maxR);
      sized = true;
      updateCamera(ctx);
      ctx.invalidate();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    resize();

    /* Tiny manual controls: drag = rotate around Y (+ small tilt), wheel = zoom. */
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let drag: { id: number; x: number; y: number } | null = null;

    const setHovered = (m: Ctx['hovered']) => {
      if (ctx.hovered === m) return;
      if (ctx.hovered) ctx.hovered.material.emissiveIntensity = 0;
      ctx.hovered = m;
      if (m) m.material.emissiveIntensity = 0.16;
      ctx.invalidate();
    };

    const clearHover = () => {
      if (ctx.hovered) setHovered(null);
      hoverRef.current?.(null);
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      renderer.domElement.setPointerCapture(e.pointerId);
      clearHover();
    };
    const onMove = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        ctx.view.theta -= dx * 0.008;
        ctx.view.phi = THREE.MathUtils.clamp(ctx.view.phi - dy * 0.005, PHI_MIN, PHI_MAX);
        updateCamera(ctx);
        ctx.invalidate();
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(ctx.bars, false)[0];
      if (!hit) {
        clearHover();
        return;
      }
      const m = hit.object as THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;
      setHovered(m);
      const b = m.userData as BarData;
      const r = ctx.content.userData as { rows: string[]; cols: number[] };
      hoverRef.current?.({ row: r.rows[b.r], hour: r.cols[b.c], value: b.v, clientX: e.clientX, clientY: e.clientY });
    };
    const onUp = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) {
        drag = null;
        if (renderer.domElement.hasPointerCapture(e.pointerId)) renderer.domElement.releasePointerCapture(e.pointerId);
      }
    };
    const onLeave = () => {
      if (!drag) clearHover();
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = ctx.view;
      v.radius = THREE.MathUtils.clamp(v.radius * Math.exp(e.deltaY * 0.0012), v.minR, v.maxR);
      updateCamera(ctx);
      ctx.invalidate();
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ctx.invalidate = () => {};
      ro.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('wheel', onWheel);
      disposeGroup(content);
      boxGeo.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
      ctxRef.current = null;
    };
  }, []);

  /* Rebuild bars + labels whenever the data changes (<= 7x16 boxes, cheap). */
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const nr = rows.length;
    const nc = cols.length;

    if (ctx.hovered) {
      ctx.hovered = null;
      hoverRef.current?.(null);
    }
    disposeGroup(ctx.content);
    ctx.bars = [];
    ctx.content.userData = { rows, cols };

    const gridChanged = ctx.grid.w !== nc || ctx.grid.d !== nr;
    ctx.grid = { w: Math.max(1, nc), d: Math.max(1, nr) };

    const vals: number[][] = [];
    let max = 0;
    for (let r = 0; r < nr; r++) {
      const row: number[] = [];
      for (let c = 0; c < nc; c++) {
        const v = Number(value(r, cols[c])) || 0;
        row.push(v);
        if (v > max) max = v;
      }
      vals.push(row);
    }

    const x0 = -(nc - 1) / 2;
    const z0 = -(nr - 1) / 2;

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(nc + 0.5, nr + 0.5),
      new THREE.MeshStandardMaterial({ color: FLOOR_COLOR, roughness: 1, metalness: 0 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    floor.userData.ownGeo = true;
    ctx.content.add(floor);

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const firstBuild = ctx.heights.size === 0;
    const nextHeights = new Map<string, number>();

    for (let r = 0; r < nr; r++) {
      for (let c = 0; c < nc; c++) {
        const v = vals[r][c];
        const to = v > 0 && max > 0 ? Math.max(0.08, (v / max) * MAX_H) : ZERO_H;
        const key = `${rows[r]}|${cols[c]}`;
        const prev = ctx.heights.get(key);
        const from = reduced ? to : prev ?? (firstBuild ? 0.0001 : ZERO_H);
        nextHeights.set(key, to);

        const mat = new THREE.MeshStandardMaterial({
          color: rampColor(v, max),
          roughness: 0.62,
          metalness: 0,
          emissive: 0xffffff,
          emissiveIntensity: 0,
        });
        const m = new THREE.Mesh(ctx.boxGeo, mat);
        m.position.set(x0 + c, 0, z0 + r);
        m.scale.y = from;
        const data: BarData = { r, c, v, from, to, delay: reduced ? 0 : c * STAGGER_MS };
        m.userData = data;
        ctx.content.add(m);
        ctx.bars.push(m);
      }
    }
    ctx.heights = nextHeights;

    // Weekday labels along the left edge, every 3rd hour along the front edge.
    for (let r = 0; r < nr; r++) {
      const s = makeLabel(rows[r], 'right');
      s.position.set(x0 - 0.65, 0.05, z0 + r);
      ctx.content.add(s);
    }
    for (let c = 0; c < nc; c += 3) {
      const s = makeLabel(String(cols[c]).padStart(2, '0'), 'center');
      s.position.set(x0 + c, 0.05, z0 + nr - 1 + 0.95);
      ctx.content.add(s);
    }

    if (gridChanged) {
      const fit = fitRadius(ctx);
      ctx.view.minR = fit * 0.55;
      ctx.view.maxR = fit * 1.6;
      ctx.view.radius = fit;
      updateCamera(ctx);
    }

    ctx.anim = reduced ? null : { start: performance.now(), duration: firstBuild ? GROW_MS : UPDATE_MS };
    ctx.invalidate();
  }, [rows, cols, value]);

  return <div ref={boxRef} className="three-box" />;
}
