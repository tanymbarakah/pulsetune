<div align="center">

<img src="build/icon.png" alt="PulseTune Logo" width="88" height="88" />

# PulseTune

**Precision Windows Performance, Cleanup, Privacy & System Maintenance Suite**

[![Latest Release](https://img.shields.io/github/v/release/tanymbarakah/pulsetune?color=007AFF&style=flat-square&label=Release)](https://github.com/tanymbarakah/pulsetune/releases/latest)
[![License: GPL v3](https://img.shields.io/badge/License-GPL--3.0-16A34A?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0A84FF?style=flat-square)](#download--installation)
[![Downloads](https://img.shields.io/github/downloads/tanymbarakah/pulsetune/total?color=2563EB&style=flat-square&label=Downloads)](https://github.com/tanymbarakah/pulsetune/releases)

Engineered by **[Tanym Barakah](https://tanymbarakah.github.io/)** at **[NIHAR TECHNOLOGIES](https://nihartechnologies.com/)**

[Download v1.5.0](#-download--installation) • [Screenshots](#-interface--feature-gallery) • [Features](#-core-capabilities) • [Build from Source](#-development--build-from-source) • [License](#-license)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/01-dashboard-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/02-dashboard-light.png" />
  <img alt="PulseTune Dashboard Preview" src="docs/screenshots/01-dashboard-dark.png" width="100%" />
</picture>

*PulseTune adapts seamlessly to Windows Light & Dark mode — featuring an Apple-inspired frosted-glass Material UI, Lucide iconography, live hardware telemetry, and transparent one-click system maintenance while preserving smooth Windows animations.*

</div>

---

## ✨ Why PulseTune?

Most Windows "PC optimizers" are bloated, disable smooth visual animations, hide behind paywalls, or break system stability. **PulseTune** is built with a completely different philosophy:

- **Smooth Animations Preserved:** Tunes Windows responsiveness (`MenuShowDelay` down to `0 ms`, classic instant context menu, app hang/shutdown timeouts) without ever stripping away Windows smooth animations or font rendering.
- **Transparent & Modular:** Every cleanup category, registry tweak, service toggle, and deep-uninstall remnant can be inspected and run individually — with one-click **Reset to Defaults** and **System Restore Point** creation.
- **Ironclad Safety Guardrails:** Permanently protects 52+ critical Windows core processes, NTFS junctions, system directories, root registry hives, personal files, and browser passwords/bookmarks.
- **Direct Desktop Auto-Updates:** Automatically checks GitHub Releases, sends native Windows Desktop Toast Notifications, verifies **SHA-256** integrity checksums, and launches upgrades in one click.

---

## 📸 Interface & Feature Gallery

### Adaptive Soft Light & Midnight Dark Themes
Switch effortlessly between **Auto (Windows Adaptive)**, **Soft Light**, and **Midnight Dark** using the spring-animated sliding-pill theme toggle in the top bar.

| Midnight Dark Mode | Soft Alabaster Light Mode |
| :---: | :---: |
| ![Dashboard Dark Mode](docs/screenshots/01-dashboard-dark.png) | ![Dashboard Light Mode](docs/screenshots/02-dashboard-light.png) |

---

### Modular Cleanup, Storage Intelligence & Parameters

| Cleanup & Storage (Auto Browser Cleaner + Disk Analyzer) | Parameters & Privacy (Live MenuShowDelay & Power Plans) |
| :---: | :---: |
| ![Cleanup and Storage](docs/screenshots/03-cleanup-storage.png) | ![Parameters and Privacy](docs/screenshots/04-parameters-privacy.png) |
| Clean System Temp, Recycle Bin, 5 Browsers, IDE/Dev caches, analyze folder sizes visually, find SHA-256 duplicates, and schedule daily/weekly maintenance. | Tune `MenuShowDelay` live via Win32 `SPI_SETMENUSHOWDELAY`, toggle Classic Right-Click Menu, switch Power Plans, harden Privacy & manage shell context menus. |

---

### Automatic Task Killer & Pro Deep App Uninstaller

| Automatic Task Killer & Windows Services Optimizer | Pro Deep App Uninstaller + Windows Store (AppX) Remover |
| :---: | :---: |
| ![Tasks and Services](docs/screenshots/05-tasks-services.png) | ![Deep Uninstaller](docs/screenshots/06-deep-uninstaller.png) |
| Detects & stops non-essential background updaters with Auto-Guard scheduling, custom whitelists, 52+ protected core processes, and curated Windows Services control. | Runs official uninstallers, stops locked app processes, scans all drives & Registry hives for remnants, and removes pre-installed Windows Store bloatware safely. |

---

### Network Toolkit, Hardware SMART Health & Admin Maintenance

| Network Toolkit (Live Speed, 1-Click DNS & Ping) | Hardware & SSD SMART Health Diagnostics |
| :---: | :---: |
| ![Network Toolkit](docs/screenshots/07-network-toolkit.png) | ![Hardware Health](docs/screenshots/08-hardware-health.png) |
| Monitor live Download/Upload speed, switch DNS to Cloudflare / Google / AdGuard / Quad9 / DHCP in one click, run ping latency tests & reset Winsock/TCP-IP. | Inspect Motherboard, BIOS, CPU, GPU driver & live temperature (`AMD ADL` / `NVML` / `Ryzen Master`), RAM modules/speed, and physical SSD/HDD SMART health. |

<details>
<summary><strong>View Admin Maintenance & System Tray Preview (Theme-Aware Console)</strong></summary>
<br />
<img src="docs/screenshots/09-admin-tray-light.png" alt="Admin Maintenance and System Tray" width="100%" />
</details>

---

## 🧩 Core Capabilities

| Category | Included Tools |
| :--- | :--- |
| **Live Dashboard** | Real-time CPU Usage & Temp (`Ryzen Master SDK` / `LibreHardwareMonitor` / `ACPI`), GPU Usage & Temp (`AMD ADL` / `NVML` / `GPU Engine`), RAM Usage + 1-click RAM Cleaner, Live Network Down/Up speed, Drive Health & Capacity, **Focus / Game Boost Mode**. |
| **Cleanup & Storage** | Safe Cleanup & **Hard Cleanup (Deep Force Clean)**, Automatic & Manual **Internet Browsing Data Cleaner** (Firefox, Edge, Brave, Opera, Chrome, INetCache), **Visual Disk Space Analyzer**, **SHA-256 Duplicate File Finder**, **Empty Folder & Broken Shortcut Cleaner**, **Large Junk Finder**, **Scheduled Auto-Maintenance**. |
| **Parameters & Privacy** | Live `MenuShowDelay` (`0–400 ms`), Classic Windows 10 Right-Click Menu toggle, Fast App Hang/Shutdown Timeouts, Power Plan Quick Switcher, **Windows 11 Privacy & Telemetry Shield**, **Context Menu Extension Manager**, 1-Click **Reset Defaults**. |
| **Tasks, Startup & Services** | **Automatic Task Killer** (`Auto-Guard` + Whitelist + 52+ Protected Core Processes), **Windows Services Optimizer** (curated safe non-critical services), **Windows Startup Manager** (`HKCU` / `HKLM`). |
| **Pro Deep Uninstaller** | 3-Step Deep Uninstall Wizard (Official Uninstaller → Multi-drive & Registry Leftover Scan → Permanent Purge with Restore Point option) + **Windows Store (AppX/UWP) Bloatware Remover**. |
| **Network, Hardware & Admin** | 1-Click DNS Switcher, Ping Tester, Winsock/TCP-IP Reset, Full Hardware & SMART Diagnostics, **System Tray Mode**, **Admin Maintenance Center** (DNS Flush, Windows Update Cache, SSD Re-TRIM / HDD Defrag, DISM & SFC, Restore Point), **Optimization History & TXT/JSON Export**. |

---

## 📦 Download & Installation

Grab the latest verified release from **[GitHub Releases (v1.5.0)](https://github.com/tanymbarakah/pulsetune/releases/latest)**:

| Package | Best For | Direct Download |
| :--- | :--- | :--- |
| **Portable (`.exe`)** | Zero-install — run immediately from any drive or USB | [PulseTune-1.5.0-Portable.exe](https://github.com/tanymbarakah/pulsetune/releases/download/v1.5.0/PulseTune-1.5.0-Portable.exe) |
| **Windows Installer (`.msi`)** | Full Windows installation with Start Menu & Desktop shortcuts | [PulseTune-1.5.0-Setup.msi](https://github.com/tanymbarakah/pulsetune/releases/download/v1.5.0/PulseTune-1.5.0-Setup.msi) |
| **Microsoft Store Package (`.msix`)** | Modern MSIX / Microsoft Store packaging | [PulseTune-1.5.0-Store.msix](https://github.com/tanymbarakah/pulsetune/releases/download/v1.5.0/PulseTune-1.5.0-Store.msix) |
| **Checksums** | SHA-256 integrity verification for all release binaries | [SHA256SUMS.txt](https://github.com/tanymbarakah/pulsetune/releases/download/v1.5.0/SHA256SUMS.txt) |

> **Note on Windows SmartScreen:** PulseTune is an independent open-source GPL-3.0 release. If Windows SmartScreen prompts on first launch after downloading from GitHub, verify the file hash against `SHA256SUMS.txt`, then click **More info → Run anyway**.

---

## 🛠 Development & Build from Source

### Prerequisites
- **Windows 10 / 11 (x64)**
- **Node.js 20+** and **npm**

### Run Locally
```bash
git clone https://github.com/tanymbarakah/pulsetune.git
cd pulsetune
npm install
npm run build:ui
npm start
```

### Build Release Packages
```bash
# Build Portable .exe + Windows .msi Installer
npm run build:all
```

Release binaries are generated inside `release/` (excluded from Git via `.gitignore` and published cleanly through GitHub Releases).

---

## 👤 Developer & Organization

- **Developer:** Tanym Barakah
- **Organization:** NIHAR TECHNOLOGIES
- **Website:** [https://nihartechnologies.com/](https://nihartechnologies.com/)
- **Portfolio:** [https://tanymbarakah.github.io/](https://tanymbarakah.github.io/)
- **Contact:** [tanymbarakah@nihartechnologies.com](mailto:tanymbarakah@nihartechnologies.com)

---

## 📄 License

Copyright © 2026 **NIHAR TECHNOLOGIES** — Developed by **Tanym Barakah**.  
Published as free, open-source software under the **[GNU General Public License v3.0 (GPL-3.0)](LICENSE)**.
