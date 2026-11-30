/**
 * The code editor's everyday helpers for Arduino code: completions as you
 * type (Tab or Enter takes one, and its Tab stops follow), parameter hints
 * inside a call, a semicolon typed inside a call's last brackets landing after
 * them, and a caret that stays exactly between characters once the editor's
 * font has loaded.
 */

import { afterSerialDot, ARDUINO_COMPLETIONS, callAt, SERIAL_COMPLETIONS, semicolonTarget, type ArduinoCompletion } from "./arduino";
import { monaco } from "./monaco";

/** The editor's settings for typing: a thin caret, closing brackets and quotes, and completions. */
export const TYPING_OPTIONS: monaco.editor.IStandaloneEditorConstructionOptions = {
  // A thin line between characters, never a block over one, even if overtype is ever switched on.
  cursorStyle: "line",
  overtypeCursorStyle: "line",
  cursorWidth: 2,
  cursorBlinking: "smooth",
  // Ligatures would join characters the caret should stand between.
  fontLigatures: false,
  // ( [ { " ' close themselves; typing the closer steps over it; Backspace on an empty pair removes both.
  autoClosingBrackets: "languageDefined",
  autoClosingQuotes: "languageDefined",
  autoClosingOvertype: "always",
  autoClosingDelete: "always",
  autoSurround: "languageDefined",
  autoIndent: "full",
  // Completions as you type, from Arduino's names and the words already in the open files.
  quickSuggestions: { other: true, comments: false, strings: false },
  suggestOnTriggerCharacters: true,
  wordBasedSuggestions: "allDocuments",
  snippetSuggestions: "inline",
  tabCompletion: "on",
  suggest: { showWords: true, preview: true, localityBonus: true },
  parameterHints: { enabled: true },
  // Matching brackets light up and their pairs get guides.
  matchBrackets: "always",
  bracketPairColorization: { enabled: true },
  guides: { bracketPairs: "active", indentation: true },
};

const KIND = {
  function: monaco.languages.CompletionItemKind.Function,
  method: monaco.languages.CompletionItemKind.Method,
  constant: monaco.languages.CompletionItemKind.Constant,
  keyword: monaco.languages.CompletionItemKind.Keyword,
  snippet: monaco.languages.CompletionItemKind.Snippet,
} as const;

function item(c: ArduinoCompletion, range: monaco.IRange): monaco.languages.CompletionItem {
  return {
    label: c.label,
    kind: KIND[c.kind],
    detail: c.detail,
    documentation: c.doc,
    insertText: c.snippet,
    insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
    range,
    // Arduino's names sort just ahead of the words found in the file.
    sortText: `0${c.label}`,
  };
}

let registered = false;

/** Adds the Arduino completions and parameter hints for C++ files, once for the app. */
export function registerArduinoLanguage(): void {
  if (registered) return;
  registered = true;

  monaco.languages.registerCompletionItemProvider("cpp", {
    triggerCharacters: ["."],
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      const before = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
      // `#def` takes its `#` with it, so #define replaces the whole of it.
      const hash = before[word.startColumn - 2] === "#" ? 1 : 0;
      const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn - hash, endColumn: word.endColumn };
      if (afterSerialDot(before)) return { suggestions: SERIAL_COMPLETIONS.map((c) => item(c, range)) };
      // After any other `.`, `->` or `::` the names are a library's, not Arduino's.
      if (/(\.|->|::)\s*\w*$/.test(before)) return { suggestions: [] };
      // Not inside a comment or a #include line.
      if (/\/\/|^\s*#\s*include\b/.test(before)) return { suggestions: [] };
      return { suggestions: ARDUINO_COMPLETIONS.map((c) => item(c, range)) };
    },
  });

  monaco.languages.registerSignatureHelpProvider("cpp", {
    signatureHelpTriggerCharacters: ["(", ","],
    signatureHelpRetriggerCharacters: [")"],
    provideSignatureHelp(model, position) {
      const before = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
      const at = callAt(before);
      if (!at) return null;
      const { signature, arg } = at;
      return {
        value: {
          signatures: [{ label: signature.label, documentation: signature.doc, parameters: signature.params.map((p) => ({ label: p })) }],
          activeSignature: 0,
          activeParameter: arg,
        },
        dispose: () => {},
      };
    },
  });
}

/**
 * Wires the per-editor helpers into one editor: the semicolon that lands
 * after a call's brackets, and re-measuring the font once it has loaded (the
 * editor measures characters as it is made; if the code font arrives after
 * that, the caret is drawn against the stand-in font's widths and drifts onto
 * the characters).
 */
export function attachSmartEditing(editor: monaco.editor.IStandaloneCodeEditor): monaco.IDisposable {
  const semicolon = editor.onKeyDown((e) => {
    if (e.browserEvent.key !== ";" || e.browserEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const model = editor.getModel();
    const selections = editor.getSelections();
    if (!model || !selections || selections.length !== 1 || !selections[0].isEmpty()) return;
    if (editor.getOption(monaco.editor.EditorOption.readOnly)) return;
    const position = selections[0].getPosition();
    const target = semicolonTarget(model.getLineContent(position.lineNumber), position.column);
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    const line = position.lineNumber;
    if (target.insert) {
      const at = new monaco.Range(line, target.column, line, target.column);
      editor.pushUndoStop();
      editor.executeEdits("kiungo-semicolon", [{ range: at, text: ";" }], [new monaco.Selection(line, target.column + 1, line, target.column + 1)]);
      editor.pushUndoStop();
    } else {
      editor.setPosition({ lineNumber: line, column: target.column });
    }
  });

  let gone = false;
  const remeasure = () => {
    if (!gone) monaco.editor.remeasureFonts();
  };
  const fonts = typeof document !== "undefined" ? document.fonts : undefined;
  if (fonts) {
    const family = editor.getOption(monaco.editor.EditorOption.fontFamily);
    const size = editor.getOption(monaco.editor.EditorOption.fontSize);
    // Load the code font now (a font only loads once something uses it), then measure again.
    void fonts.load(`${size}px ${family}`).then(remeasure, () => {});
    void fonts.ready.then(remeasure, () => {});
    fonts.addEventListener("loadingdone", remeasure);
  }

  return {
    dispose() {
      gone = true;
      semicolon.dispose();
      fonts?.removeEventListener("loadingdone", remeasure);
    },
  };
}
