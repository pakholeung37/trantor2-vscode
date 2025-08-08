# Trantor IDE (Experimental)

This VS Code extension experiments with turning a low-code web app into an IDE-like experience.

Features:

- Virtual File System (in-memory) mounted under `trantor:` scheme.
- Custom Webview-based viewer for metadata JSON files (`*.tmeta`, `*.trantor.json`).
- pnpm for dependency management & TypeScript build.

## Development

- Build: `pnpm run compile`
- Watch: `pnpm run watch`
- Run: F5 ("Run Extension")

## Commands

- `Trantor: Mount Virtual Workspace` — adds the virtual FS as a workspace folder.
- `Trantor: Open Metadata Preview` — opens current JSON-like file in the custom viewer.
