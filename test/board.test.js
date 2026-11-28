import { test } from "node:test";
import assert from "node:assert/strict";
import { addCard, emptyBoard, inColumn, moveCard, parseBoard, removeCard, renameCard, stepCard } from "../src/board.js";

const seed = () => ["a", "b", "c"].reduce((b, t) => addCard(b, t), emptyBoard());

test("adds trimmed cards and ignores blanks", () => {
  const b = addCard(addCard(emptyBoard(), "  write tests  "), "   ");
  assert.deepEqual(b.cards.map((c) => c.title), ["write tests"]);
});

test("functions never mutate their input", () => {
  const b = seed(), copy = structuredClone(b);
  stepCard(b, b.cards[0].id, 1); removeCard(b, b.cards[1].id); renameCard(b, b.cards[2].id, "x");
  assert.deepEqual(b, copy);
});

test("steps between columns and stops at the edges", () => {
  let b = seed(); const id = b.cards[0].id;
  b = stepCard(b, id, -1); assert.equal(b.cards.find((c) => c.id === id).column, "todo");
  b = stepCard(stepCard(b, id, 1), id, 1); assert.equal(b.cards.find((c) => c.id === id).column, "done");
  b = stepCard(b, id, 1); assert.equal(b.cards.find((c) => c.id === id).column, "done");
});

test("moves before a given card", () => {
  const b = seed(); const [a, , c] = b.cards;
  const next = moveCard(b, c.id, "todo", a.id);
  assert.deepEqual(inColumn(next, "todo").map((x) => x.title), ["c", "a", "b"]);
});

test("rejects malformed or hostile imports", () => {
  assert.throws(() => parseBoard("{}"));
  assert.throws(() => parseBoard(JSON.stringify({ version: 1, cards: [{ id: 1, title: "x", column: "todo" }] })));
  assert.throws(() => parseBoard(JSON.stringify({ version: 1, cards: [{ id: "a", title: "x", column: "hack" }] })));
  const ok = parseBoard(JSON.stringify({ version: 1, cards: [{ id: "a", title: "<img src=x onerror=alert(1)>", column: "todo", extra: 1 }] }));
  assert.deepEqual(ok.cards[0], { id: "a", title: "<img src=x onerror=alert(1)>", column: "todo" }); // kept as text, rendered via textContent
});

test("round-trips through JSON", () => {
  const b = seed();
  assert.deepEqual(parseBoard(JSON.stringify(b)), b);
});
