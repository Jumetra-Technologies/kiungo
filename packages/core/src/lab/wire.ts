/**
 * What a wire looks like on the canvas, from the pins at its ends. Shared by
 * the lab's canvas and the projects page's preview, so a wire is the same
 * color in both.
 */

import { getPinout, pinTone, type LabPin, type PinTone } from "./pinout";
import type { LabNode, LabWire } from "./types";

/** The pins at each end of a wire, and whether each end is a board. */
export function wireEnds(wire: LabWire, nodes: readonly LabNode[]) {
  const nodeOf = (id: string) => nodes.find((n) => n.id === id);
  const pinOf = (nid: string, pid: string): LabPin | undefined => {
    const n = nodeOf(nid);
    return n ? getPinout(n.partId).pins.find((p) => p.id === pid) : undefined;
  };
  return {
    from: pinOf(wire.from.node, wire.from.pin),
    to: pinOf(wire.to.node, wire.to.pin),
    boardIsSource: getPinout(nodeOf(wire.from.node)?.partId ?? "").controller,
    boardIsTarget: getPinout(nodeOf(wire.to.node)?.partId ?? "").controller,
  };
}

/** A wire takes the color of what it carries: power and ground first, then the peripheral's side. */
export function wireTone(wire: LabWire, nodes: readonly LabNode[]): PinTone {
  const { from: a, to: b, boardIsSource, boardIsTarget } = wireEnds(wire, nodes);
  const tones = [a, b].filter((p): p is LabPin => !!p).map(pinTone);
  const peripheralPin = boardIsSource && !boardIsTarget ? b : !boardIsSource && boardIsTarget ? a : undefined;
  if (tones.includes("power")) return "power";
  if (tones.includes("ground")) return "ground";
  if (peripheralPin) return pinTone(peripheralPin);
  return tones.find((t) => t !== "muted" && t !== "digital") ?? tones[0] ?? "digital";
}
