# Changelog

Changes to the Kiungo desktop app. Versions are the app's (`apps/desktop/package.json`) and follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html): patch for fixes, minor for new features, major for a change that breaks saved projects. The newest section is what the release notes say (`.github/scripts/desktop-release-manifest.mjs`), and `__tests__/Version.test.ts` fails if the app's version has no section here.

Versions up to 0.13.3 were released from `jumetra-frontend`; their notes are in its CHANGELOG.

## [0.15.0] - 2026-11-30

The code editor types like a code editor: the caret sits exactly between characters, brackets and quotes close themselves, and Arduino code completes as you type. The same change as jumetra-frontend 1.55.0 (desktop 0.13.19), carried over to this repository.

### Fixed
- **The caret drifted onto the characters as a line got longer.** The editor measured its characters before its code font (JetBrains Mono) had loaded, so it placed the caret by the stand-in font's narrower widths (Consolas on Windows), about two thirds of a pixel short per character: a dozen characters in, it stood on the character before. The editor now measures again once the font has loaded, and the caret is a 2 px line between characters, never a block.

### Added
- **Completions as you type in `.ino`, `.h` and `.cpp` files.** Tab or Enter takes one, and Tab moves through its blanks:
  - Arduino's functions, ending a statement with its `;`: `digitalWrite(pin, HIGH);` with HIGH or LOW to pick, `pinMode(pin, OUTPUT);`, `delay(1000);`, `analogRead(A0)`, `tone`, `map`, `millis` and more.
  - `Serial.` offers `begin(9600);`, `println()`, `print()`, `available()`, `read()` and the rest.
  - Code shapes: `setup`, `loop`, `sketch` (both), `for`, `if`, `ifelse`, `while`, `switch`, `function`, `#define`, `#include`, `pin` (`const int LED_PIN = 13;`) and `blink`.
  - The constants (`HIGH`, `LOW`, `OUTPUT`, `INPUT_PULLUP`, `LED_BUILTIN`, `A0`–`A5`), the common types, and every word already in the open files, so a name such as `LED_PIN` completes after its first use.
- **Parameter hints.** Inside a call to an Arduino function the editor shows its parameters, with the one being typed in bold: `digitalWrite(pin, value)`.
- **A semicolon typed inside a call's last brackets lands after them.** `delay(100|)` then `;` gives `delay(100);`, the caret after it. If the `;` is already there the caret steps past it. In a `for (…)` header, a string, a comment or the middle of a line it is typed where it is.

### Changed
- `(`, `[`, `{`, `"` and `'` close themselves, typing the closer steps over it (also one that was already there), and Backspace on an empty pair removes both. Enter between `{` and `}` indents the new line.
- Matching brackets are highlighted and colored by pair, with a guide for the pair the caret is in.

## [0.14.0] - 2026-11-10

Kiungo's desktop app now lives in its own repository, `Jumetra-Technologies/kiungo`, and updates from there.

### Changed
- **Updates come from the new repository.** Copies up to 0.13 are offered this version through the old update feed, then follow the new one.
- **The sidebar starts with your modules.** The Current workspace dropdown (Everything, Research Focus, Engineering Focus and the rest) is gone, with the footer label, the dashboard's Current focus tile and the Workspace focus buttons in Settings. Roles still decide which modules show.

[0.15.0]: https://github.com/Jumetra-Technologies/kiungo/releases/tag/desktop-v0.15.0
[0.14.0]: https://github.com/Jumetra-Technologies/kiungo/releases/tag/desktop-v0.14.0
