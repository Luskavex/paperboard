# Paperboard

A kanban board that runs entirely in your browser. No account, no server, no build step,
no dependencies: three files you can open from disk or host anywhere static.

## Features

- Three columns: To do, Doing, Done
- Drag and drop, or focus a card and press <kbd>←</kbd>/<kbd>→</kbd>; <kbd>Delete</kbd> removes it
- Double-click a card to rename it
- Saved automatically to `localStorage`; export and import as JSON
- Screen-reader announcements for every change

## Run

Serve the folder with any static server (ES modules don't load from `file://`):

```console
python3 -m http.server
```

then open http://localhost:8000.

## Security and privacy

- A strict Content-Security-Policy: scripts and styles only from the page itself, no network access.
- All rendering uses `textContent`; card titles are never parsed as HTML.
- Imported files are validated (`parseBoard`): unknown fields are dropped, bad ids and columns
  are rejected, sizes are capped.

## Tests

The board logic (`src/board.js`) is pure and covered by Node's built-in test runner:

```console
npm test
```

## License

MIT
