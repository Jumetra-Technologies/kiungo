import { describe, expect, it } from "vitest";
import { uploadTargetsFor } from "@kiungo/core/hardware/boards";
import type { DetectedBoard } from "@kiungo/core/hardware/usb";
import { resolveTarget, suggestTarget } from "../src/renderer/src/hardware/UploadPicker";

const targets = uploadTargetsFor("arduino-uno");
const port = (p: string, usbId: string | null, serialNumber: string | null = null): DetectedBoard => ({ port: p, protocol: "serial", usbId, serialNumber, matches: [] });
const UNO = port("COM5", "2341:0043", "8573");
// A port that isn't a board: a Bluetooth link or a built-in modem.
const OTHER = port("COM3", null);

describe("which board Upload to picks (HW-01)", () => {
  it("never suggests a port USB can't name", () => {
    expect(suggestTarget(OTHER, targets)).toBeNull();
    expect(suggestTarget(port("COM7", "1234:5678"), targets)).toBeNull();
    expect(suggestTarget(UNO, targets)).toBe("uno");
  });

  it("with nothing chosen, picks the board and not another serial port", () => {
    expect(resolveTarget(null, [OTHER], targets)).toBeNull();
    expect(resolveTarget(null, [OTHER, UNO], targets)).toMatchObject({ port: "COM5", board: "uno", usbId: "2341:0043", serialNumber: "8573" });
  });

  it("keeps the chosen board while it's unplugged, instead of moving to another port", () => {
    const chosen = { port: "COM5", board: "uno" as const, usbId: "2341:0043", serialNumber: "8573" };
    expect(resolveTarget(chosen, [OTHER], targets)).toBe(chosen);
    expect(resolveTarget(chosen, [], targets)).toBe(chosen);
    expect(resolveTarget(chosen, [OTHER, UNO], targets)).toBe(chosen);
  });

  it("follows the same board to a new port", () => {
    const chosen = { port: "COM5", board: "uno" as const, usbId: "2341:0043", serialNumber: "8573" };
    expect(resolveTarget(chosen, [OTHER, { ...UNO, port: "COM6" }], targets)).toMatchObject({ port: "COM6", board: "uno" });
    // A different Uno, with another serial number, isn't followed when one is known.
    expect(resolveTarget(chosen, [OTHER, port("COM6", "2341:0043", "9999")], targets)).toBe(chosen);
  });

  it("keeps a port the person picked themselves, even one USB can't name", () => {
    const chosen = { port: "COM3", board: "uno" as const, usbId: null, serialNumber: null };
    expect(resolveTarget(chosen, [OTHER, UNO], targets)).toBe(chosen);
  });
});
