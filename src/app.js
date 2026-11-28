// UI: renders with DOM APIs only (textContent, never innerHTML), saves to localStorage.
import { COLUMNS, addCard, emptyBoard, inColumn, moveCard, parseBoard, removeCard, renameCard, stepCard } from "./board.js";

const KEY = "paperboard:v1";
const root = document.getElementById("board");
const status = document.getElementById("status");
let board = load();
let dragId = null;

function load() {
  try { return parseBoard(localStorage.getItem(KEY) ?? ""); } catch { return emptyBoard(); }
}
function commit(next, message) {
  board = next;
  try { localStorage.setItem(KEY, JSON.stringify(board)); } catch { say("Could not save: storage is full or disabled."); }
  render();
  if (message) say(message);
}
function say(text) { status.textContent = text; }
function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}

function render() {
  const focusId = document.activeElement?.closest?.("[data-id]")?.dataset.id;
  root.replaceChildren(...COLUMNS.map((col, ci) => {
    const list = el("ol", { className: "cards" });
    list.addEventListener("dragover", (e) => { e.preventDefault(); list.classList.add("over"); });
    list.addEventListener("dragleave", () => list.classList.remove("over"));
    list.addEventListener("drop", (e) => {
      e.preventDefault(); list.classList.remove("over");
      const before = e.target.closest?.("[data-id]")?.dataset.id ?? null;
      if (dragId) commit(moveCard(board, dragId, col.id, before === dragId ? null : before), `Moved to ${col.title}.`);
    });
    for (const card of inColumn(board, col.id)) {
      const title = el("span", { className: "title", textContent: card.title });
      const left = el("button", { type: "button", textContent: "←", disabled: ci === 0, ariaLabel: `Move "${card.title}" left` });
      const right = el("button", { type: "button", textContent: "→", disabled: ci === COLUMNS.length - 1, ariaLabel: `Move "${card.title}" right` });
      const del = el("button", { type: "button", textContent: "×", ariaLabel: `Delete "${card.title}"` });
      left.onclick = () => commit(stepCard(board, card.id, -1), `Moved to ${COLUMNS[ci - 1].title}.`);
      right.onclick = () => commit(stepCard(board, card.id, 1), `Moved to ${COLUMNS[ci + 1].title}.`);
      del.onclick = () => commit(removeCard(board, card.id), `Deleted "${card.title}".`);
      title.ondblclick = () => {
        const input = el("input", { value: card.title, ariaLabel: "Card title", maxLength: 200 });
        input.onkeydown = (e) => { if (e.key === "Enter") input.blur(); if (e.key === "Escape") { input.value = card.title; input.blur(); } };
        input.onblur = () => commit(renameCard(board, card.id, input.value));
        title.replaceWith(input); input.select();
      };
      const li = el("li", { className: "card", draggable: true, tabIndex: 0 }, title, el("span", { className: "tools" }, left, right, del));
      li.dataset.id = card.id;
      li.ondragstart = () => { dragId = card.id; li.classList.add("dragging"); };
      li.ondragend = () => { dragId = null; li.classList.remove("dragging"); };
      li.onkeydown = (e) => {
        if (e.target !== li) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); (e.key === "ArrowLeft" ? left : right).click(); }
        if (e.key === "Delete") del.click();
      };
      list.append(li);
    }
    const form = el("form", { className: "add" });
    const input = el("input", { placeholder: "Add a card", ariaLabel: `New card in ${col.title}`, maxLength: 200 });
    form.append(input);
    form.onsubmit = (e) => { e.preventDefault(); if (input.value.trim()) commit(addCard(board, input.value, col.id), "Card added."); };
    const count = el("span", { className: "count", textContent: String(inColumn(board, col.id).length) });
    return el("section", { className: "col", ariaLabel: col.title }, el("h2", {}, col.title, count), list, form);
  }));
  if (focusId) root.querySelector(`[data-id="${CSS.escape(focusId)}"]`)?.focus();
}

document.getElementById("export").onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(board, null, 2)], { type: "application/json" }));
  el("a", { href: url, download: "paperboard.json" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
document.getElementById("import").onchange = async (e) => {
  const file = e.target.files[0]; e.target.value = "";
  if (!file) return;
  if (file.size > 1_000_000) return say("That file is too large.");
  try { commit(parseBoard(await file.text()), "Board imported."); } catch (err) { say(`Import failed: ${err.message}.`); }
};
render();
