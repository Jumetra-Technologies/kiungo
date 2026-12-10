/**
 * A project's design laid out for its card on the Projects page and Home
 * (DSK-10): every part where it sits on the canvas, at the size the lab's 2D
 * view draws it, and every wire on the same path between the same pins. It
 * is data, not markup, so the interface draws the parts with the lab's own
 * pictures, in the current theme's colors.
 */

import { getBezierPath, Position } from "@xyflow/system";
import { nodeLayout, pinY } from "../lab/layout";
import { pinTone, type PinTone } from "../lab/pinout";
import { wireTone } from "../lab/wire";
import type { LabNode, LabWire } from "../lab/types";

/** The 2D view: boards and parts as they look from above, which reads best small. */
const VIEW = "top" as const;
/** Room round the parts, for the curve of wires that leave them sideways. */
const PAD = 40;
/** Enough for any real build; a card doesn't need more. */
const MAX_PARTS = 80;
const MAX_WIRES = 400;
/** React Flow's handles: their size decides where a wire's end sits. */
const CARD_HANDLE = 11;
const BARE_HANDLE = 9;

export interface PreviewPin {
  /** px from the part's top-left. */
  x: number;
  y: number;
  tone: PinTone;
  wired: boolean;
}

export interface PreviewPart {
  id: string;
  partId: string;
  label: string;
  /** Top-left and size in the preview's units (canvas px, moved so the design starts at the padding). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Drawn as itself (a board or breadboard), not as a card with pin rails. */
  bare: boolean;
  /** Card parts: the rail pins. Bare parts: only the wired pins (as the lab shows them, small). */
  pins: PreviewPin[];
}

export interface DesignPreview {
  /** viewBox width and height. */
  width: number;
  height: number;
  /** Drawn first to last: parts higher on the canvas draw over parts below them, as in the lab. */
  parts: PreviewPart[];
  wires: Array<{ d: string; tone: PinTone }>;
}

interface Spot {
  x: number;
  y: number;
  position: Position;
  tone: PinTone;
}

function layoutOf(node: LabNode, wired: Set<string>) {
  const layout = nodeLayout(node.partId, VIEW);
  const spots = new Map<string, Spot>();
  const pins: PreviewPin[] = [];
  if (layout.bare) {
    for (const pin of [...layout.left, ...layout.right]) {
      const spot = layout.bare.pins[pin.id];
      if (!spot) continue;
      const tone = pinTone(pin);
      spots.set(pin.id, { x: spot.x, y: spot.y, position: spot.position, tone });
      if (wired.has(`${node.id}|${pin.id}`)) pins.push({ x: spot.x, y: spot.y, tone, wired: true });
    }
  } else {
    layout.left.forEach((pin, i) => {
      const tone = pinTone(pin);
      spots.set(pin.id, { x: 0, y: pinY(i), position: Position.Left, tone });
      pins.push({ x: 0, y: pinY(i), tone, wired: wired.has(`${node.id}|${pin.id}`) });
    });
    layout.right.forEach((pin, i) => {
      const tone = pinTone(pin);
      spots.set(pin.id, { x: layout.w, y: pinY(i), position: Position.Right, tone });
      pins.push({ x: layout.w, y: pinY(i), tone, wired: wired.has(`${node.id}|${pin.id}`) });
    });
  }
  return { w: layout.w, h: layout.h, bare: !!layout.bare, spots, pins };
}

/** Where React Flow ends a wire: the outer edge of the pin's handle, on the side the wire leaves by. */
function wireEnd(node: LabNode, spot: Spot, bare: boolean) {
  const r = (bare ? BARE_HANDLE : CARD_HANDLE) / 2;
  const x = node.x + spot.x;
  const y = node.y + spot.y;
  if (spot.position === Position.Left) return { x: x - r, y };
  if (spot.position === Position.Right) return { x: x + r, y };
  if (spot.position === Position.Top) return { x, y: y - r };
  return { x, y: y + r };
}

const round = (n: number) => Math.round(n * 10) / 10;

export function designPreview(allNodes: readonly LabNode[], allWires: readonly LabWire[]): DesignPreview {
  const nodes = allNodes.filter((n) => Number.isFinite(n.x) && Number.isFinite(n.y)).slice(0, MAX_PARTS);
  if (!nodes.length) return { width: 160, height: 100, parts: [], wires: [] };
  const ids = new Set(nodes.map((n) => n.id));
  const wires = allWires.filter((w) => ids.has(w.from.node) && ids.has(w.to.node)).slice(0, MAX_WIRES);
  const wired = new Set(wires.flatMap((w) => [`${w.from.node}|${w.from.pin}`, `${w.to.node}|${w.to.pin}`]));
  const laid = new Map(nodes.map((n) => [n.id, { node: n, ...layoutOf(n, wired) }]));

  const paths: Array<{ d: string; tone: PinTone; xs: number[]; ys: number[] }> = [];
  for (const wire of wires) {
    const a = laid.get(wire.from.node)!;
    const b = laid.get(wire.to.node)!;
    const sa = a.spots.get(wire.from.pin);
    const sb = b.spots.get(wire.to.pin);
    if (!sa || !sb) continue;
    const s = wireEnd(a.node, sa, a.bare);
    const t = wireEnd(b.node, sb, b.bare);
    const [d] = getBezierPath({ sourceX: s.x, sourceY: s.y, sourcePosition: sa.position, targetX: t.x, targetY: t.y, targetPosition: sb.position, curvature: 0.4 });
    paths.push({ d, tone: wireTone(wire, nodes), xs: [s.x, t.x], ys: [s.y, t.y] });
  }

  const boxes = [...laid.values()];
  const minX = Math.min(...boxes.map((b) => b.node.x), ...paths.flatMap((p) => p.xs)) - PAD;
  const minY = Math.min(...boxes.map((b) => b.node.y), ...paths.flatMap((p) => p.ys)) - PAD;
  const maxX = Math.max(...boxes.map((b) => b.node.x + b.w), ...paths.flatMap((p) => p.xs)) + PAD;
  const maxY = Math.max(...boxes.map((b) => b.node.y + b.h), ...paths.flatMap((p) => p.ys)) + PAD;

  // The lab layers parts by height on the canvas (see LabCanvas's layerOf): lowest first, so higher ones draw over.
  const order = [...boxes].sort((p, q) => q.node.y - p.node.y || (q.node.id < p.node.id ? -1 : 1));
  return {
    width: Math.round(maxX - minX),
    height: Math.round(maxY - minY),
    parts: order.map((b) => ({
      id: b.node.id,
      partId: b.node.partId,
      label: b.node.label,
      x: round(b.node.x - minX),
      y: round(b.node.y - minY),
      w: b.w,
      h: b.h,
      bare: b.bare,
      pins: b.pins.map((p) => ({ ...p, x: round(p.x), y: round(p.y) })),
    })),
    // The same paths, moved by the same amount: a translate keeps every curve exact.
    wires: paths.map((p) => ({ d: translatePath(p.d, -minX, -minY), tone: p.tone })),
  };
}

/** Moves an absolute SVG path (M and C commands, as getBezierPath writes them). */
function translatePath(d: string, dx: number, dy: number): string {
  let i = 0;
  return d.replace(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi, (n) => String(round(Number(n) + (i++ % 2 === 0 ? dx : dy))));
}
