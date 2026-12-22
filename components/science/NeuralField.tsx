"use client";

import { useMemo, useRef } from "react";
import {
  mulberry32,
  useCanvasLoop,
  useInView,
  usePaletteRef,
  usePrefersReducedMotion,
} from "@/lib/canvas";

const LAYERS = [4, 7, 7, 5, 2];
const LAYER_LABELS = ["input", "h₁", "h₂", "h₃", "output"];

type Node = { layer: number; index: number; activation: number };
type Edge = { from: number; to: number; weight: number; phase: number };
type Signal = { edge: number; progress: number; speed: number; strength: number };

/**
 * Fig. 1: a small feed-forward network with signals propagating through it.
 * Nodes fire when signals arrive; the pointer injects activation into nearby nodes.
 * A fake-but-plausible training readout (epoch, loss) ticks in the corner.
 */
export default function NeuralField() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = usePaletteRef();
  const reduced = usePrefersReducedMotion();
  const inView = useInView(wrapRef);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  // Topology is fixed and seeded so it's identical on every visit.
  const net = useMemo(() => {
    const rand = mulberry32(42);
    const nodes: Node[] = [];
    const layerStart: number[] = [];
    LAYERS.forEach((count, layer) => {
      layerStart.push(nodes.length);
      for (let index = 0; index < count; index++) nodes.push({ layer, index, activation: 0 });
    });
    const edges: Edge[] = [];
    const outgoing: number[][] = nodes.map(() => []);
    for (let l = 0; l < LAYERS.length - 1; l++) {
      for (let i = 0; i < LAYERS[l]; i++) {
        for (let j = 0; j < LAYERS[l + 1]; j++) {
          // Keep ~70% of connections so the graph reads as a graph, not a solid mesh.
          if (rand() > 0.7) continue;
          const from = layerStart[l] + i;
          outgoing[from].push(edges.length);
          edges.push({
            from,
            to: layerStart[l + 1] + j,
            weight: rand() * 2 - 1,
            phase: rand() * Math.PI * 2,
          });
        }
      }
    }
    return { nodes, edges, outgoing, signals: [] as Signal[], spawnTimer: 0, epoch: 1, loss: 0.92 };
  }, []);

  const animate = inView && !reduced;

  useCanvasLoop(
    canvasRef,
    (ctx, { w, h }, t, dt) => {
      const pal = palette.current;
      if (!pal || w === 0) return;
      const { nodes, edges, outgoing, signals } = net;

      const padX = Math.max(28, w * 0.08);
      const padTop = 40;
      const padBottom = 44;
      const pos = (n: Node) => {
        const count = LAYERS[n.layer];
        const x = padX + (n.layer / (LAYERS.length - 1)) * (w - padX * 2);
        const span = h - padTop - padBottom;
        const gap = span / (Math.max(...LAYERS) - 1);
        const y = padTop + span / 2 + (n.index - (count - 1) / 2) * gap;
        return { x, y };
      };

      // --- simulation -------------------------------------------------------
      if (dt > 0) {
        net.spawnTimer -= dt;
        if (net.spawnTimer <= 0) {
          net.spawnTimer = 0.18 + Math.random() * 0.25;
          const input = Math.floor(Math.random() * LAYERS[0]);
          nodes[input].activation = 1;
          outgoing[input].forEach((e) => {
            if (Math.random() < 0.55) signals.push({ edge: e, progress: 0, speed: 0.9 + Math.random() * 0.6, strength: 1 });
          });
        }

        // Pointer: excite nodes within reach and let them fire.
        if (pointer.current) {
          nodes.forEach((n, i) => {
            const p = pos(n);
            const d = Math.hypot(p.x - pointer.current!.x, p.y - pointer.current!.y);
            if (d < 70 && n.activation < 0.4 && Math.random() < 0.08) {
              n.activation = 1;
              outgoing[i].forEach((e) => {
                if (Math.random() < 0.6) signals.push({ edge: e, progress: 0, speed: 1.2, strength: 1 });
              });
            }
          });
        }

        for (let s = signals.length - 1; s >= 0; s--) {
          const sig = signals[s];
          sig.progress += sig.speed * dt;
          if (sig.progress >= 1) {
            const target = edges[sig.edge].to;
            const node = nodes[target];
            node.activation = Math.min(1, node.activation + 0.55 * sig.strength);
            if (node.activation > 0.6) {
              outgoing[target].forEach((e) => {
                if (Math.random() < 0.35 && signals.length < 140) {
                  signals.push({ edge: e, progress: 0, speed: 0.9 + Math.random() * 0.6, strength: sig.strength * 0.92 });
                }
              });
            }
            signals.splice(s, 1);
          }
        }
        nodes.forEach((n) => (n.activation = Math.max(0, n.activation - dt * 1.4)));

        // Training readout: loss decays towards a floor, then a new run starts.
        net.loss = Math.max(0.0031, net.loss * (1 - dt * 0.18));
        net.epoch += dt * 6;
        if (net.loss <= 0.0032 && Math.random() < dt * 0.15) {
          net.loss = 0.9;
          net.epoch = 1;
        }
      } else {
        // Still frame (reduced motion / off screen): a plausible snapshot.
        nodes.forEach((n, i) => (n.activation = (i * 37) % 5 === 0 ? 0.9 : 0));
      }

      // --- drawing ----------------------------------------------------------
      ctx.clearRect(0, 0, w, h);

      // Edges: faint, weight-coloured, "breathing" as if still training.
      edges.forEach((e) => {
        const a = pos(nodes[e.from]);
        const b = pos(nodes[e.to]);
        const wobble = dt > 0 ? Math.sin(t * 0.6 + e.phase) * 0.15 : 0;
        const mag = Math.min(1, Math.abs(e.weight + wobble));
        ctx.globalAlpha = (pal.dark ? 0.1 : 0.12) + mag * 0.16;
        ctx.strokeStyle = e.weight >= 0 ? pal.ink : pal.accent;
        ctx.lineWidth = 0.6 + mag * 0.7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });

      // Signals: bright dots with a short tail.
      ctx.fillStyle = pal.accent;
      signals.forEach((sig) => {
        const e = edges[sig.edge];
        const a = pos(nodes[e.from]);
        const b = pos(nodes[e.to]);
        for (let k = 0; k < 4; k++) {
          const p = Math.max(0, sig.progress - k * 0.035);
          ctx.globalAlpha = (1 - k / 4) * 0.9 * sig.strength;
          ctx.beginPath();
          ctx.arc(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, 2.2 - k * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Nodes.
      nodes.forEach((n) => {
        const p = pos(n);
        if (n.activation > 0.02) {
          ctx.globalAlpha = n.activation * 0.25;
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6 + n.activation * 10, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (n.activation > 0.02) {
          ctx.globalAlpha = n.activation;
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Annotations.
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.muted;
      ctx.font = `10px ${pal.mono}`;
      ctx.textAlign = "center";
      LAYER_LABELS.forEach((label, l) => {
        const x = padX + (l / (LAYERS.length - 1)) * (w - padX * 2);
        ctx.fillText(label.toUpperCase(), x, h - 14);
      });
      ctx.textAlign = "left";
      ctx.fillText(`EPOCH ${String(Math.floor(net.epoch)).padStart(4, "0")}`, 12, 18);
      ctx.textAlign = "right";
      ctx.fillStyle = pal.accent;
      ctx.fillText(`L(θ) = ${net.loss.toFixed(4)}`, w - 12, 18);
      ctx.textAlign = "left";
    },
    animate
  );

  return (
    <div
      ref={wrapRef}
      className="relative h-full w-full"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
      onPointerLeave={() => (pointer.current = null)}
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
    </div>
  );
}
