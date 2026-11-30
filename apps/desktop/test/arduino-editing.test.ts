// @vitest-environment node
import { describe, expect, it } from "vitest";
import { afterSerialDot, ARDUINO_COMPLETIONS, callAt, SERIAL_COMPLETIONS, semicolonTarget } from "../src/renderer/src/editor/arduino";

/** Types `;` at the `|` in `text` the way the editor would, and returns the line and where the cursor ends up. */
function typeSemicolon(text: string): string {
  const column = text.indexOf("|") + 1;
  const line = text.replace("|", "");
  const target = semicolonTarget(line, column);
  if (!target) return line.slice(0, column - 1) + ";|" + line.slice(column - 1);
  const done = target.insert ? line.slice(0, target.column - 1) + ";" + line.slice(target.column - 1) : line;
  const cursor = target.insert ? target.column + 1 : target.column;
  return done.slice(0, cursor - 1) + "|" + done.slice(cursor - 1);
}

describe("the semicolon inside a call's brackets", () => {
  it("lands after the closing brackets, with the cursor after it", () => {
    expect(typeSemicolon("  delay(100|)")).toBe("  delay(100);|");
    expect(typeSemicolon("  digitalWrite(LED_PIN, HIGH|)")).toBe("  digitalWrite(LED_PIN, HIGH);|");
    expect(typeSemicolon("  Serial.println(analogRead(A0|))")).toBe("  Serial.println(analogRead(A0));|");
    expect(typeSemicolon("  delay(100|) // wait")).toBe("  delay(100);| // wait");
  });

  it("steps over a semicolon that is already there", () => {
    expect(typeSemicolon("  delay(100|);")).toBe("  delay(100);|");
    expect(typeSemicolon("  delay(500|)  ;")).toBe("  delay(500)  ;|");
  });

  it("is typed where it is everywhere else", () => {
    expect(typeSemicolon("  for (int i = 0|)")).toBe("  for (int i = 0;|)");
    expect(typeSemicolon('  Serial.println("a|")')).toBe('  Serial.println("a;|")');
    expect(typeSemicolon("  int x = 5|")).toBe("  int x = 5;|");
    expect(typeSemicolon("  delay(100|) + 2")).toBe("  delay(100;|) + 2");
    expect(typeSemicolon("  // delay(100|)")).toBe("  // delay(100;|)");
    // A bracket that isn't closing one opened before the cursor.
    expect(typeSemicolon("  x|)")).toBe("  x;|)");
  });
});

describe("parameter hints", () => {
  it("names the call and the argument the cursor is on", () => {
    expect(callAt("  digitalWrite(")).toMatchObject({ signature: { label: "digitalWrite(pin, value)" }, arg: 0 });
    expect(callAt("  digitalWrite(LED_PIN, ")).toMatchObject({ arg: 1 });
    expect(callAt("  analogWrite(pin, map(x, 0, 1023, ")).toMatchObject({ signature: { label: "map(value, fromLow, fromHigh, toLow, toHigh)" }, arg: 3 });
    expect(callAt("  analogWrite(pin, map(x, 0, 1023, 0, 255), ")).toMatchObject({ signature: { label: "analogWrite(pin, value)" }, arg: 1 });
    expect(callAt("  Serial.begin(")).toMatchObject({ signature: { label: "Serial.begin(baud)" }, arg: 0 });
    expect(callAt('  Serial.println("a, (b", ')).toMatchObject({ signature: { label: "Serial.println(value)" } });
  });

  it("stays quiet outside a known call", () => {
    expect(callAt("  myOwn(")).toBeNull();
    expect(callAt("  delay(100); ")).toBeNull();
    expect(callAt("void loop() {")).toBeNull();
  });
});

describe("completions", () => {
  const byLabel = new Map(ARDUINO_COMPLETIONS.map((c) => [c.label, c]));

  it("end statements with a semicolon and leave values open", () => {
    expect(byLabel.get("digitalWrite")?.snippet).toBe("digitalWrite(${1:pin}, ${2|HIGH,LOW|});");
    expect(byLabel.get("pinMode")?.snippet).toBe("pinMode(${1:pin}, ${2|OUTPUT,INPUT,INPUT_PULLUP|});");
    expect(byLabel.get("delay")?.snippet).toBe("delay(${1:1000});");
    expect(byLabel.get("digitalRead")?.snippet).toBe("digitalRead(${1:pin})");
    expect(byLabel.get("analogRead")?.snippet).toBe("analogRead(${1:A0})");
  });

  it("write whole code shapes", () => {
    expect(byLabel.get("setup")?.snippet).toBe("void setup() {\n\t$0\n}");
    expect(byLabel.get("for")?.snippet).toContain("for (int ${1:i} = 0;");
    for (const name of ["HIGH", "LOW", "OUTPUT", "INPUT", "INPUT_PULLUP", "LED_BUILTIN", "A0"]) expect(byLabel.has(name), name).toBe(true);
  });

  it("are Serial's methods after Serial.", () => {
    expect(afterSerialDot("  Serial.")).toBe(true);
    expect(afterSerialDot("  Serial.pri")).toBe(true);
    expect(afterSerialDot("  mySerial.")).toBe(false);
    expect(SERIAL_COMPLETIONS.find((c) => c.label === "begin")?.snippet).toBe("begin(${1|9600,115200|});");
  });

  it("have one entry per name", () => {
    const labels = ARDUINO_COMPLETIONS.map((c) => c.label);
    expect(new Set(labels).size).toBe(labels.length);
  });
});
