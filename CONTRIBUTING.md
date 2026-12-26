# Contributing to VaultVale

Thank you for helping improve **VaultVale**!

## Core Principles

- **100% Local & Private**: Vault scanning, pixel rendering, audio synthesis, and postcard exports run entirely locally in Obsidian with zero analytics or telemetry.
- **No Remote Assets**: Keep all sprites, fonts, styles, and audio procedural or bundled locally.
- **Mobile & Desktop Compatible**: Keep `isDesktopOnly: false` in `manifest.json` and avoid Node/Electron-only APIs in `src/`.
- **Clean DOM Helpers**: Prefer Obsidian helpers (`createEl`, `createDiv`, `createSpan`) over raw `document.createElement` or `innerHTML`.

## Local Development

```bash
npm ci
npm run build
npm test
```

- `npm run build` runs `tsc -noEmit -skipLibCheck && node esbuild.config.mjs production` and outputs `main.js`.
- `npm test` runs the static security, vault scanner, snapshot gating, and license unit tests.
- Optionally run `python3 scripts/visual-audit.py` (requires Playwright) to verify narrow sidebar and desktop layouts.

## Submitting Changes

1. Open an issue first for larger features or biome/art changes so we keep the aesthetic cohesive.
2. Keep pull requests small and focused, with `npm run build` and `npm test` passing.
3. Do not commit secrets, personal license keys, or `__pycache__/`.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
