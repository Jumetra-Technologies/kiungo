import { memo } from "react";
import type { DesignPreview, PreviewPart } from "@kiungo/core/project";
import { getPart } from "@kiungo/core/parts";
import { getPinout } from "@kiungo/core/lab/pinout";
import { NODE, nodeLayout } from "@kiungo/core/lab/layout";
import { PartPlanGraphic } from "@kiungo/lab/views/PartPlanView";
import { TONE_VAR } from "@kiungo/lab/PartNode";
import { cn } from "@kiungo/ui/cn";

/**
 * A project's design, small: each board and part drawn with the lab's own 2D
 * picture where it sits on the canvas, each wire on its path in its color.
 * The layout comes from the saved circuit (see designPreview), so the card
 * changes whenever the project is saved; the part pictures are drawn once and
 * reused (see planImage).
 */
export const DesignThumbnail = memo(function DesignThumbnail({ thumbnail, className }: { thumbnail: DesignPreview | null; className?: string }) {
  return (
    <div className={cn("hhip-canvas-grid hhip-lab relative overflow-hidden", className)} aria-hidden data-testid="design-thumbnail">
      {thumbnail?.parts.length ? (
        <svg viewBox={`0 0 ${thumbnail.width} ${thumbnail.height}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full p-2">
          {/* Wires under the parts, as on the canvas. */}
          {thumbnail.wires.map((w, i) => (
            <path key={i} d={w.d} fill="none" stroke={TONE_VAR[w.tone]} strokeWidth={1.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
          {thumbnail.parts.map((p) => (
            <Part key={p.id} part={p} />
          ))}
        </svg>
      ) : thumbnail ? (
        <span className="absolute inset-0 flex items-center justify-center text-[12px] text-muted">No parts yet</span>
      ) : null}
    </div>
  );
});

function Part({ part }: { part: PreviewPart }) {
  const model = getPart(part.partId);
  const layout = nodeLayout(part.partId, "top");
  const pins = part.pins.map((pin, i) => (
    <circle
      key={i}
      cx={pin.x}
      cy={pin.y}
      r={part.bare ? 4.5 : 5.5}
      fill={pin.wired ? TONE_VAR[pin.tone] : "var(--surface)"}
      stroke={TONE_VAR[pin.tone]}
      strokeWidth={2}
    />
  ));

  if (part.bare && layout.bare) {
    // A board or breadboard drawn as itself, with its name above it.
    const g = layout.bare.graphic;
    return (
      <g transform={`translate(${part.x} ${part.y})`}>
        <text x={6} y={20} fontSize={13} fontWeight={600} fill="var(--foreground)">
          {part.label}
        </text>
        {model ? (
          <foreignObject x={g.left} y={g.top} width={g.width} height={g.height}>
            <PartPlanGraphic model={model} powered={false} className="h-full w-full drop-shadow-[0_4px_10px_rgba(15,23,42,0.22)]" />
          </foreignObject>
        ) : null}
        {pins}
      </g>
    );
  }

  // A part on a card: name in the header, its picture between the pin rails.
  const slot = layout.slot;
  return (
    <g transform={`translate(${part.x} ${part.y})`}>
      <rect width={part.w} height={part.h} rx={14} fill="var(--surface)" stroke="var(--border)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      <line x1={0} y1={NODE.header} x2={part.w} y2={NODE.header} stroke="var(--border)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      <text x={14} y={28} fontSize={13} fontWeight={600} fill="var(--foreground)">
        {part.label}
      </text>
      {model ? (
        <foreignObject x={slot.x} y={slot.y} width={slot.w} height={slot.h}>
          <div className="flex h-full w-full items-center justify-center p-1.5">
            <PartPlanGraphic model={model} powered={false} rotate={getPinout(part.partId).controller} className="h-full w-full drop-shadow-[0_3px_6px_rgba(15,23,42,0.18)]" />
          </div>
        </foreignObject>
      ) : null}
      {pins}
    </g>
  );
}
