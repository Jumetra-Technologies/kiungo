# Changelog

Changes to the Kiungo desktop app. Versions are the app's (`apps/desktop/package.json`) and follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html): patch for fixes, minor for new features, major for a change that breaks saved projects. The newest section is what the release notes say (`.github/scripts/desktop-release-manifest.mjs`), and `__tests__/Version.test.ts` fails if the app's version has no section here.

Versions up to 0.13.3 were released from `jumetra-frontend`; their notes are in its CHANGELOG.

## [0.16.0] - 2026-11-30

Stop for builds and uploads, a time limit on uploads, and Upload to keeps the board you chose. The same change as jumetra-frontend 1.56.0 (desktop 0.13.20), carried over to this repository.

### Fixed
- **An upload could go to a port that isn't the board.** Upload to treated every serial port as an Arduino Uno, a Bluetooth link or a built-in modem included, and when the chosen board was unplugged (to wire it) it moved by itself to the first port left. Plugged back in, the board was no longer the one chosen, so the upload went to the other port and waited there.
  - Only a port USB says is one of the project's boards is chosen for you. Any other port is listed by its own name ("Serial port", "USB serial device") and is used only when you pick it.
  - The board you chose stays chosen while it's unplugged ("COM5 (unplugged)"), and is chosen again when it's back: on its port, or on a new one when USB says it's the same board.
  - Upload to can't be changed while a build or upload runs, so it always names the port being used.
- A list of boards that arrived after a board was plugged in or out could bring back the old list.

### Added
- **Stop works for builds and uploads.** The toolbar's Stop, and a Stop beside "Uploading to the Arduino Uno on COM5…", end the build or upload and the program Arduino CLI started for it (avrdude or esptool), so the board's port is free straight away. The lab's Stop does the same for a Run on a real board.
  - A stopped upload says "Upload stopped. The port is free, so you can upload again."; a stopped build says "Build stopped."
  - After 5 seconds the upload line counts the seconds.
- **Uploads have a time limit**: 60 seconds (120 for the ESP32, whose uploads are bigger). One that runs on is stopped, and says what to check: that the port is the board's (unplug it and see which port goes), the USB cable, and other programs using the board.
- **Builds have a time limit of 15 minutes**, long enough for a first build's downloads.

## [0.14.0] - 2026-11-10

Kiungo's desktop app now lives in its own repository, `Jumetra-Technologies/kiungo`, and updates from there.

### Changed
- **Updates come from the new repository.** Copies up to 0.13 are offered this version through the old update feed, then follow the new one.
- **The sidebar starts with your modules.** The Current workspace dropdown (Everything, Research Focus, Engineering Focus and the rest) is gone, with the footer label, the dashboard's Current focus tile and the Workspace focus buttons in Settings. Roles still decide which modules show.

[0.16.0]: https://github.com/Jumetra-Technologies/kiungo/releases/tag/desktop-v0.16.0
[0.14.0]: https://github.com/Jumetra-Technologies/kiungo/releases/tag/desktop-v0.14.0
