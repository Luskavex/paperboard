// Pure board logic: no DOM, no storage. Every function returns a new board.
export const COLUMNS = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "Doing" },
  { id: "done", title: "Done" },
];

export function emptyBoard() {
  return { version: 1, cards: [] };
}

const uid = () => (globalThis.crypto?.randomUUID?.() ?? String(Date.now() + Math.random()));

export function addCard(board, title, column = "todo") {
  const t = String(title ?? "").trim().slice(0, 200);
  if (!t) return board;
  if (!COLUMNS.some((c) => c.id === column)) throw new Error(`unknown column: ${column}`);
  return { ...board, cards: [...board.cards, { id: uid(), title: t, column }] };
}

export function removeCard(board, id) {
  return { ...board, cards: board.cards.filter((c) => c.id !== id) };
}

export function renameCard(board, id, title) {
  const t = String(title ?? "").trim().slice(0, 200);
  if (!t) return board;
  return { ...board, cards: board.cards.map((c) => (c.id === id ? { ...c, title: t } : c)) };
}

/** Move a card to `column`, placed before the card `beforeId` (or at the end). */
export function moveCard(board, id, column, beforeId = null) {
  const card = board.cards.find((c) => c.id === id);
  if (!card || !COLUMNS.some((c) => c.id === column)) return board;
  const rest = board.cards.filter((c) => c.id !== id);
  const moved = { ...card, column };
  const at = beforeId ? rest.findIndex((c) => c.id === beforeId) : -1;
  if (at < 0) return { ...board, cards: [...rest, moved] };
  return { ...board, cards: [...rest.slice(0, at), moved, ...rest.slice(at)] };
}

/** Step a card one column left (-1) or right (+1). */
export function stepCard(board, id, dir) {
  const card = board.cards.find((c) => c.id === id);
  if (!card) return board;
  const i = COLUMNS.findIndex((c) => c.id === card.column) + dir;
  return i < 0 || i >= COLUMNS.length ? board : moveCard(board, id, COLUMNS[i].id);
}

export const inColumn = (board, column) => board.cards.filter((c) => c.column === column);

/** Validate untrusted JSON (from storage or an imported file). Throws on anything unexpected. */
export function parseBoard(text) {
  const data = JSON.parse(text);
  if (!data || data.version !== 1 || !Array.isArray(data.cards)) throw new Error("not a paperboard file");
  const ids = new Set();
  const cards = data.cards.slice(0, 2000).map((c) => {
    if (typeof c?.id !== "string" || typeof c.title !== "string" || !COLUMNS.some((k) => k.id === c.column))
      throw new Error("invalid card");
    if (ids.has(c.id)) throw new Error("duplicate card id");
    ids.add(c.id);
    return { id: c.id.slice(0, 64), title: c.title.slice(0, 200), column: c.column };
  });
  return { version: 1, cards };
}
