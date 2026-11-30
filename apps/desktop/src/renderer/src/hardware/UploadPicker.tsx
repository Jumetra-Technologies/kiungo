import { ChevronDown, Usb } from "lucide-react";
import type { BoardsState } from "@kiungo/api";
import { hardwareBoard, type HardwareBoard, type HardwareBoardId } from "@kiungo/core/hardware/boards";
import { identifyBoard, type DetectedBoard } from "@kiungo/core/hardware/usb";
import { Menu, type MenuEntry } from "@kiungo/ui/menu";
import { cn } from "@kiungo/ui/cn";

export interface UploadTarget {
  port: string;
  board: HardwareBoardId;
  /** The USB device on the port when it was picked, so the board is found again on a new port. */
  usbId?: string | null;
  serialNumber?: string | null;
}

/**
 * Which of this project's boards a port is, when USB says it's one of them.
 * Null for a port USB can't name (a Bluetooth link, a built-in modem): those
 * are serial ports too, but never picked for you.
 */
export function suggestTarget(detected: DetectedBoard, targets: HardwareBoard[]): HardwareBoardId | null {
  return identifyBoard(detected).likely.find((id) => targets.some((t) => t.id === id)) ?? null;
}

const withDevice = (target: UploadTarget, on: DetectedBoard): UploadTarget => ({ ...target, usbId: on.usbId, serialNumber: on.serialNumber });

/**
 * The board Upload to shows now, as boards are plugged in and out (HW-01).
 *
 * A chosen board stays chosen while it's unplugged (it reads "unplugged"),
 * and is chosen again when it's back: on its port, or on a new port when USB
 * says it's the same board (its serial number, or, for a board without one,
 * its USB ID when only one board has it). Nothing chosen: the first port that is one of this project's
 * boards. Returns `current` itself when nothing changes.
 */
export function resolveTarget(current: UploadTarget | null, list: DetectedBoard[], targets: HardwareBoard[]): UploadTarget | null {
  if (current) {
    const here = list.find((b) => b.port === current.port);
    if (here && (!current.usbId || here.usbId === current.usbId)) return current;
    // A board with a serial number is followed only by it; one without (most clones), by its USB ID when no other board has it.
    const moved = current.serialNumber
      ? list.find((b) => b.serialNumber === current.serialNumber)
      : current.usbId && list.filter((b) => b.usbId === current.usbId).length === 1
        ? list.find((b) => b.usbId === current.usbId)
        : undefined;
    if (moved) return { ...current, port: moved.port, usbId: moved.usbId, serialNumber: moved.serialNumber };
    // Its port is something else now, or it's unplugged: keep it, so another port is never used by surprise.
    if (here || current.usbId !== undefined) return current;
    // Remembered before Kiungo noted which device it was: suggest, as for nothing chosen.
  }
  const first = list.find((b) => suggestTarget(b, targets));
  const board = first ? suggestTarget(first, targets) : null;
  if (!first || !board) return current;
  return withDevice({ port: first.port, board }, first);
}

/** "Upload to": the plugged-in board, and which board it is when USB can't tell (HW-01). */
export function UploadPicker({ boards, targets, value, onChange, onHelp, busy = false }: { boards: BoardsState | null; targets: HardwareBoard[]; value: UploadTarget | null; onChange: (t: UploadTarget) => void; onHelp: () => void; busy?: boolean }) {
  const list = boards?.boards ?? [];
  const plugged = value ? list.find((b) => b.port === value.port) : undefined;
  const items: MenuEntry[] = [];
  if (list.length) items.push({ type: "label", id: "plugged", label: "Plugged in" });
  for (const b of list) {
    const identity = identifyBoard(b);
    const suggested = suggestTarget(b, targets);
    const name = `${identity.name} · ${b.port}`;
    if (identity.certain && targets.length && identity.likely.length === 1 && targets.some((t) => t.id === identity.likely[0])) {
      items.push({
        id: b.port,
        label: name,
        checked: value?.port === b.port,
        onSelect: () => onChange(withDevice({ port: b.port, board: identity.likely[0] }, b)),
      });
    } else {
      items.push({
        id: b.port,
        label: name,
        hint: identity.certain ? undefined : "Which board is it?",
        checked: value?.port === b.port,
        items: targets.map((t) => ({
          id: `${b.port}:${t.id}`,
          label: t.name,
          hint: t.id === suggested && !identity.certain ? "Likely" : undefined,
          checked: value?.port === b.port && value.board === t.id,
          onSelect: () => onChange(withDevice({ port: b.port, board: t.id }, b)),
        })),
      });
    }
  }
  if (!list.length)
    items.push({
      id: "none",
      label: boards?.message ?? "No board plugged in",
      disabled: true,
    });
  items.push({ type: "separator", id: "sep" }, { id: "help", label: "My board isn't listed…", onSelect: onHelp });

  const label = value && plugged ? `${hardwareBoard(value.board)?.name ?? value.board} · ${value.port}` : value ? `${value.port} (unplugged)` : list.length ? "Choose a board" : "No board";
  return (
    <Menu
      label="Upload to"
      items={items}
      disabled={busy}
      buttonClassName={cn("inline-flex h-8 min-w-0 max-w-[200px] items-center gap-1.5 rounded-[8px] px-2 text-[12.5px] hover:bg-muted-bg disabled:opacity-60 disabled:hover:bg-transparent", value && plugged ? "text-foreground" : "text-muted")}
      title={busy ? "Stop the upload to pick another board" : "Upload to"}
    >
      <Usb className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate" data-testid="upload-target">
        {label}
      </span>
      <ChevronDown className="size-3.5 shrink-0" aria-hidden />
    </Menu>
  );
}
