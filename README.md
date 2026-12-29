# PulseTune

**PulseTune** is a precision Windows performance, cleanup, and system maintenance dashboard engineered by **Tanym Barakah** at **NIHAR TECHNOLOGIES**.

Built with **Electron**, **React**, **Material UI**, and **Lucide Icons**, PulseTune provides transparent, modular optimization controls while keeping Windows smooth animations intact.

## Key Features

- **Live System Dashboard**: Real-time CPU load, RAM usage, drive health & free space, thermal sensors, and automatic cleanup status indicator.
- **Adaptive & Forced Theme Engine**: Automatically follows Windows System Light/Dark theme, or force Light / Dark mode anytime.
- **Modular Permanent Cleanup**: Individual controls for System Temp, Explorer Thumbnails, DirectX/AMD Shader Caches, Recycle Bin, Browser Caches (Firefox, Edge, Brave, Opera, Chrome), and Developer Caches (Android Studio logs/temp, Gradle, NuGet, pip, leftover updaters).
- **Responsiveness & UI Parameters**: Set `MenuShowDelay` down to `0 ms` live (via Win32 `SPI_SETMENUSHOWDELAY`), toggle Classic Windows 10 Right-Click Context Menu, tune app hang/shutdown timeouts, disable Windows background ads/tips, and switch Power Plans — all while preserving smooth Windows animations.
- **Automatic Task Killer**: Safely detects and terminates non-essential background updaters/bloat helpers with an ironclad system-process protection list, customizable whitelist, and optional Auto-Guard scheduler.
- **RAM Cleaner**: Releases excess working-set memory on demand.
- **Startup Manager**: Inspect and toggle Windows startup items cleanly.
- **Large Junk & Old Installer Finder**: Scans drives for oversized installers, logs, and temp files with explicit user selection before deletion.
- **Admin Maintenance & Safety**: One-click UAC elevation for DNS flush, Windows Update cache cleanup, SSD TRIM / HDD Defrag, DISM & SFC integrity repair, and System Restore Point creation, plus 1-click Undo/Reset for registry tweaks.
- **Pro Deep App Uninstaller**: Lists installed 64-bit, 32-bit, and user applications, runs their official uninstaller, then deeply scans and permanently purges leftover installation folders, AppData/ProgramData files, Start Menu/Desktop shortcuts, startup entries, and Windows Registry settings (with built-in system protection guardrails).
- **Desktop Auto-Update Notifier & In-App Updater**: Checks GitHub Releases automatically, fires native Windows Desktop Toast Notifications, verifies SHA-256 checksums, and installs updates in one click.
- **Optimization History & Report Export**: Tracks every action and exports clean `.txt` or `.json` reports.

## Development

```bash
npm install
npm run dev
```

To build both the Windows Portable `.exe` and `.msi` Installer:

```bash
npm run build:all
```

The release artifacts are output to `release/PulseTune-1.5.0-Portable.exe`, `release/PulseTune-1.5.0-Setup.msi`, and `release/PulseTune-1.5.0-Store.msix` (excluded from Git via `.gitignore` — attach them to GitHub Releases rather than committing binaries to source control).

## Developer

- **Developer:** Tanym Barakah
- **Organization:** NIHAR TECHNOLOGIES
- **Website:** https://nihartechnologies.com/
- **Portfolio:** https://tanymbarakah.github.io/
- **Email:** tanymbarakah@nihartechnologies.com

## License

Licensed under the **GNU General Public License v3.0 (GPL-3.0)**. See [LICENSE](LICENSE) for details.
