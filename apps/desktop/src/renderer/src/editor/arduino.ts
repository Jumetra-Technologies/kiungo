/**
 * What the code editor knows about Arduino code, kept apart from Monaco so it
 * can be tested on its own: the completions offered as you type (functions,
 * constants and code shapes such as setup/loop and for), the parameter hints
 * shown inside a call, and where a typed semicolon belongs.
 */

/** One completion. `snippet` uses Monaco's snippet syntax: `${1:pin}` is a stop Tab moves to, `${1|HIGH,LOW|}` a choice. */
export interface ArduinoCompletion {
  label: string;
  kind: "function" | "constant" | "keyword" | "snippet" | "method";
  snippet: string;
  /** One line shown beside the completion. */
  detail: string;
  /** A short explanation shown under it. */
  doc?: string;
}

/** A function's parameters, for the hint shown while typing inside its call. */
export interface ArduinoSignature {
  label: string;
  params: string[];
  doc: string;
}

interface Fn {
  name: string;
  params: string[];
  /** The snippet's arguments, in order. */
  args: string[];
  /** A statement on its own (it returns nothing), so the completion ends it with `;`. */
  statement: boolean;
  doc: string;
}

const FUNCTIONS: Fn[] = [
  { name: "pinMode", params: ["pin", "mode"], args: ["${1:pin}", "${2|OUTPUT,INPUT,INPUT_PULLUP|}"], statement: true, doc: "Sets a pin to work as an output or an input." },
  { name: "digitalWrite", params: ["pin", "value"], args: ["${1:pin}", "${2|HIGH,LOW|}"], statement: true, doc: "Turns a digital pin on (HIGH) or off (LOW)." },
  { name: "digitalRead", params: ["pin"], args: ["${1:pin}"], statement: false, doc: "Reads a digital pin: HIGH or LOW." },
  { name: "analogRead", params: ["pin"], args: ["${1:A0}"], statement: false, doc: "Reads an analog pin: 0 to 1023." },
  { name: "analogWrite", params: ["pin", "value"], args: ["${1:pin}", "${2:128}"], statement: true, doc: "Writes a PWM value, 0 to 255, to a pin marked ~." },
  { name: "delay", params: ["ms"], args: ["${1:1000}"], statement: true, doc: "Pauses the sketch for this many milliseconds." },
  { name: "delayMicroseconds", params: ["us"], args: ["${1:10}"], statement: true, doc: "Pauses the sketch for this many microseconds." },
  { name: "millis", params: [], args: [], statement: false, doc: "Milliseconds since the board started." },
  { name: "micros", params: [], args: [], statement: false, doc: "Microseconds since the board started." },
  { name: "pulseIn", params: ["pin", "value", "timeout"], args: ["${1:pin}", "${2|HIGH,LOW|}"], statement: false, doc: "How long, in microseconds, a pulse on the pin lasts." },
  { name: "tone", params: ["pin", "frequency", "duration"], args: ["${1:pin}", "${2:440}"], statement: true, doc: "Plays a square wave of this frequency (Hz) on a pin." },
  { name: "noTone", params: ["pin"], args: ["${1:pin}"], statement: true, doc: "Stops the tone on a pin." },
  { name: "map", params: ["value", "fromLow", "fromHigh", "toLow", "toHigh"], args: ["${1:value}", "${2:0}", "${3:1023}", "${4:0}", "${5:255}"], statement: false, doc: "Re-maps a number from one range to another." },
  { name: "constrain", params: ["x", "low", "high"], args: ["${1:x}", "${2:0}", "${3:255}"], statement: false, doc: "Keeps a number between two limits." },
  { name: "min", params: ["x", "y"], args: ["${1:x}", "${2:y}"], statement: false, doc: "The smaller of two numbers." },
  { name: "max", params: ["x", "y"], args: ["${1:x}", "${2:y}"], statement: false, doc: "The larger of two numbers." },
  { name: "abs", params: ["x"], args: ["${1:x}"], statement: false, doc: "A number without its sign." },
  { name: "random", params: ["min", "max"], args: ["${1:0}", "${2:100}"], statement: false, doc: "A random number from min up to (not including) max." },
  { name: "randomSeed", params: ["seed"], args: ["${1:analogRead(A0)}"], statement: true, doc: "Starts the random numbers from a different place." },
  { name: "attachInterrupt", params: ["interrupt", "function", "mode"], args: ["digitalPinToInterrupt(${1:2})", "${2:onPin}", "${3|RISING,FALLING,CHANGE,LOW|}"], statement: true, doc: "Runs a function when a pin changes." },
  { name: "detachInterrupt", params: ["interrupt"], args: ["digitalPinToInterrupt(${1:2})"], statement: true, doc: "Stops running the function for a pin's interrupt." },
];

const SERIAL: Fn[] = [
  { name: "begin", params: ["baud"], args: ["${1|9600,115200|}"], statement: true, doc: "Opens the serial port at this speed. Match it in the Serial monitor." },
  { name: "println", params: ["value"], args: ["${1}"], statement: true, doc: "Prints a value and starts a new line." },
  { name: "print", params: ["value"], args: ["${1}"], statement: true, doc: "Prints a value on the same line." },
  { name: "available", params: [], args: [], statement: false, doc: "How many bytes are waiting to be read." },
  { name: "read", params: [], args: [], statement: false, doc: "Reads one byte, or -1 if none is waiting." },
  { name: "write", params: ["value"], args: ["${1}"], statement: true, doc: "Sends a byte or bytes as they are." },
  { name: "parseInt", params: [], args: [], statement: false, doc: "Reads the next whole number that arrives." },
  { name: "readStringUntil", params: ["terminator"], args: ["'${1:\\n}'"], statement: false, doc: "Reads characters until this one arrives." },
];

const CONSTANTS: Array<[string, string]> = [
  ["HIGH", "A pin on (5 V)"],
  ["LOW", "A pin off (0 V)"],
  ["OUTPUT", "Pin mode: the pin drives something"],
  ["INPUT", "Pin mode: the pin reads something"],
  ["INPUT_PULLUP", "Pin mode: reads, with the built-in pull-up resistor"],
  ["LED_BUILTIN", "The board's own LED (pin 13 on an Uno)"],
  ...["A0", "A1", "A2", "A3", "A4", "A5"].map((a): [string, string] => [a, "Analog input pin"]),
];

const KEYWORDS = ["int", "long", "unsigned long", "float", "double", "bool", "byte", "char", "void", "const", "String", "true", "false", "return", "break", "continue", "else", "static", "volatile"];

/** Code shapes: Tab after the word writes the whole thing, with Tab stops in it. */
const SHAPES: ArduinoCompletion[] = [
  { label: "setup", kind: "snippet", snippet: "void setup() {\n\t$0\n}", detail: "void setup() { … }", doc: "Runs once when the board starts." },
  { label: "loop", kind: "snippet", snippet: "void loop() {\n\t$0\n}", detail: "void loop() { … }", doc: "Runs again and again after setup." },
  { label: "sketch", kind: "snippet", snippet: "void setup() {\n\t$1\n}\n\nvoid loop() {\n\t$0\n}", detail: "setup and loop", doc: "The two functions every sketch has." },
  { label: "for", kind: "snippet", snippet: "for (int ${1:i} = 0; ${1:i} < ${2:10}; ${1:i}++) {\n\t$0\n}", detail: "for (int i = 0; i < 10; i++) { … }", doc: "Repeats a block a set number of times." },
  { label: "if", kind: "snippet", snippet: "if (${1:condition}) {\n\t$0\n}", detail: "if (…) { … }" },
  { label: "ifelse", kind: "snippet", snippet: "if (${1:condition}) {\n\t$2\n} else {\n\t$0\n}", detail: "if (…) { … } else { … }" },
  { label: "while", kind: "snippet", snippet: "while (${1:condition}) {\n\t$0\n}", detail: "while (…) { … }" },
  { label: "switch", kind: "snippet", snippet: "switch (${1:value}) {\n\tcase ${2:0}:\n\t\t$3\n\t\tbreak;\n\tdefault:\n\t\t$0\n\t\tbreak;\n}", detail: "switch (…) { case …: }" },
  { label: "function", kind: "snippet", snippet: "${1:void} ${2:name}(${3}) {\n\t$0\n}", detail: "A function of your own" },
  { label: "#define", kind: "snippet", snippet: "#define ${1:LED_PIN} ${2:13}", detail: "#define NAME value" },
  { label: "#include", kind: "snippet", snippet: "#include <${1:Servo.h}>", detail: "#include <Library.h>" },
  { label: "pin", kind: "snippet", snippet: "const int ${1:LED_PIN} = ${2:13};", detail: "const int NAME = pin;", doc: "Names a pin once, so the rest of the sketch uses the name." },
  { label: "blink", kind: "snippet", snippet: "digitalWrite(${1:LED_BUILTIN}, HIGH);\ndelay(${2:500});\ndigitalWrite(${1:LED_BUILTIN}, LOW);\ndelay(${2:500});", detail: "on, wait, off, wait" },
];

function call(fn: Fn): string {
  return `${fn.name}(${fn.args.join(", ")})${fn.statement ? ";" : ""}`;
}

function asCompletion(fn: Fn, kind: "function" | "method", prefix = ""): ArduinoCompletion {
  return { label: fn.name, kind, snippet: call(fn), detail: `${prefix}${fn.name}(${fn.params.join(", ")})`, doc: fn.doc };
}

/** Everything offered at the start of a word: Arduino's functions, constants, types and code shapes. */
export const ARDUINO_COMPLETIONS: readonly ArduinoCompletion[] = [
  ...FUNCTIONS.map((fn) => asCompletion(fn, "function")),
  ...CONSTANTS.map(([label, detail]): ArduinoCompletion => ({ label, kind: "constant", snippet: label, detail })),
  ...KEYWORDS.map((label): ArduinoCompletion => ({ label, kind: "keyword", snippet: label, detail: "keyword" })),
  { label: "Serial", kind: "constant", snippet: "Serial", detail: "The USB serial port" },
  ...SHAPES,
];

/** What follows `Serial.`. */
export const SERIAL_COMPLETIONS: readonly ArduinoCompletion[] = SERIAL.map((fn) => asCompletion(fn, "method", "Serial."));

/** True when the text before the cursor ends in `Serial.` (and maybe the start of a method's name). */
export function afterSerialDot(before: string): boolean {
  return /\bSerial\s*\.\s*\w*$/.test(before);
}

const SIGNATURES = new Map<string, ArduinoSignature>([
  ...FUNCTIONS.map((fn): [string, ArduinoSignature] => [fn.name, { label: `${fn.name}(${fn.params.join(", ")})`, params: fn.params, doc: fn.doc }]),
  ...SERIAL.map((fn): [string, ArduinoSignature] => [`Serial.${fn.name}`, { label: `Serial.${fn.name}(${fn.params.join(", ")})`, params: fn.params, doc: fn.doc }]),
]);

/**
 * The call the cursor is inside and which argument it is on, from the line's
 * text before the cursor: `digitalWrite(LED_PIN, ` is digitalWrite's second.
 * Strings and nested calls are skipped over.
 */
export function callAt(before: string): { signature: ArduinoSignature; arg: number } | null {
  let depth = 0;
  let commas = 0;
  let quote: string | null = null;
  // Strings first, read forwards, so a bracket or comma in one doesn't count.
  const masked = [...before].map((ch, i) => {
    if (quote) {
      if (ch === quote && before[i - 1] !== "\\") quote = null;
      return " ";
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      return " ";
    }
    return ch;
  });
  for (let i = masked.length - 1; i >= 0; i--) {
    const ch = masked[i];
    if (ch === ")") depth++;
    else if (ch === "(") {
      if (depth === 0) {
        const name = /((?:Serial\s*\.\s*)?\w+)\s*$/.exec(masked.slice(0, i).join(""))?.[1]?.replace(/\s+/g, "");
        const signature = name ? SIGNATURES.get(name) : undefined;
        return signature ? { signature, arg: Math.min(commas, Math.max(0, signature.params.length - 1)) } : null;
      }
      depth--;
    } else if (ch === "," && depth === 0) commas++;
    else if (ch === ";" || ch === "{" || ch === "}") return null;
  }
  return null;
}

/**
 * Where a semicolon typed at `column` (1-based, as Monaco counts) should go.
 * Inside the last brackets of a call, such as `delay(100|)`, it goes after
 * them: `delay(100);`, the cursor after it. If one is already there, the
 * cursor just steps past it. Anywhere else (a `for` header, a string, the
 * middle of a line) it is typed where it is: null.
 */
export function semicolonTarget(line: string, column: number): { column: number; insert: boolean } | null {
  const before = line.slice(0, column - 1);
  const after = line.slice(column - 1);
  const close = /^(\)+)(\s*)(;?)/.exec(after);
  if (!close) return null;
  // Only when nothing but the closing brackets (and maybe their `;` and a comment) is left on the line.
  const rest = after.slice(close[0].length).trim();
  if (rest !== "" && !rest.startsWith("//")) return null;
  // `for (…;…;…)` takes its semicolons inside the brackets.
  if (/\bfor\s*\(/.test(before)) return null;
  // In a string or a comment, a semicolon is just a character.
  if ((before.match(/(?<!\\)"/g)?.length ?? 0) % 2 === 1 || (before.match(/(?<!\\)'/g)?.length ?? 0) % 2 === 1 || before.includes("//")) return null;
  // The brackets after the cursor must close ones opened before it on this line.
  const open = (before.match(/\(/g)?.length ?? 0) - (before.match(/\)/g)?.length ?? 0);
  if (open < close[1].length) return null;
  const end = column + close[1].length;
  return close[3] ? { column: end + close[2].length + 1, insert: false } : { column: end, insert: true };
}
