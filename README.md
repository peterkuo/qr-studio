# QR Studio

Create permanent, high-error-correction static QR codes directly in your browser — no expiring dynamic redirects, no logins, no ads, and zero uploads.

**Status:** `v001 · Beta` (planned GitHub Pages URL: `https://peterkuo.github.io/qr-studio/` · pending initial GitHub repository publication)

## Features

- **4 QR code types:** URL / plain text, WiFi (`WIFI:` with WPA/WEP/open & hidden network escaping), vCard 3.0 contact cards, and Email (`mailto:`).
- **Print-ready styling:** Curated high-contrast swatches, custom foreground/background colors, optional transparent background, linear/radial foreground gradients, and independent shapes for modules (`square`, `rounded`, `dots`, `diamond`), corner frames (`square`, `rounded`, `circle`), and corner dots (`square`, `rounded`, `dot`).
- **Center logos & safety guardrails:** Upload a local PNG/JPG/WebP/SVG logo (max 2 MB, never uploaded) or pick from 8 built-in monochrome vector marks. Adding a logo automatically switches error correction to **H (30%)** and displays a warning if lowered.
- **Live scannability check:** Real-time WCAG luminance contrast ratio badge warns on low contrast or inverted color combinations.
- **Vector & high-DPI exports:** Download pure standalone **SVG**, high-resolution **PNG** (`512`, `1024`, `2048`, or `4096 px`), copy PNG to clipboard, share via Web Share API, or inspect and copy the raw payload text.
- **Local presets & JSON backup:** Save up to 50 QR presets strictly on-device (`localStorage`) with one-click JSON export/import backup. WiFi passwords are only saved when you explicitly save a preset.
- **Zero-dependency & offline:** Pure client-side HTML/CSS/JS using `@paulmillr/qr` (MIT License) with Service Worker caching and a downloadable single-file offline HTML copy.

## Privacy & Page Views

All QR generation, logo processing, and saved presets stay 100% on your device.

On the official hosted site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page views only under the fixed path `/qr-studio/` with a fixed title and random cache buster. URL parameters, fragments, QR payloads, logos, and user actions are never sent. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and Offline Use

Browser tabs check for a new release when opened or reloaded online. An installed app keeps an isolated copy; open **? → Check for updates and install** inside the installed app to upgrade. Active edits prevent unexpected reloads.

Press `Ctrl+S` / `⌘S` or open **? → Download offline HTML** to keep a fixed standalone HTML copy that never auto-updates, even when online.

- **iPhone / iPad:** In Safari, tap Share → Add to Home Screen → Add.
- **Android:** In Chrome, open the ⋮ menu and choose Install or Add to Home screen.

## Languages

Full UI is currently available in **English** and **Traditional Chinese (`zh-TW`)** during Beta. All 18 localized shell/help/install strings and directory names are included; complete 18-language studio control translations will be added before graduating from Beta.

## Version History

Open **? → Version history** while online to open or download older releases with isolated storage. No earlier versions exist for `v001`.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Preview opens at [http://127.0.0.1:4173/](http://127.0.0.1:4173/). All 18 localized public directory labels are stored in `tools/directory-names.json`.

## Third-Party Notice

- **@paulmillr/qr 0.3.0** (`qr.js`) — MIT License, © 2023 Paul Miller (`paulmillr.com`).

## Author and License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
