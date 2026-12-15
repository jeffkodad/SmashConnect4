const STORAGE_KEY = "fighter-select-state-v1";
const DEFAULT_COLORS = ["#e53950", "#3b82f6", "#f5c518", "#22c55e", "#f97316", "#a855f7", "#ec4899", "#14b8a6"];

const $ = (sel) => document.querySelector(sel);
const fighters = ROSTER.map((name) => ({ name, slug: slugify(name) }));
const cells = new Map(); // "row,col" -> fighter
const SVG_NS = "http://www.w3.org/2000/svg";

let state = load();
const history = [];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.players)) {
      const loaded = { showNames: true, grayscale: false, claims: {}, ...saved };
      // Drop claims on fighters no longer on the board.
      const known = new Set(fighters.map((f) => f.slug));
      for (const slug in loaded.claims) if (!known.has(slug)) delete loaded.claims[slug];
      return loaded;
    }
  } catch { /* fall through to defaults */ }
  return { players: [], activeId: null, claims: {}, showNames: true, grayscale: false };
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Snapshot before any change so Undo can restore it.
function commit(mutate) {
  history.push(JSON.stringify(state));
  if (history.length > 200) history.shift();
  mutate();
  save();
  render();
}

function playerById(id) {
  return state.players.find((p) => p.id === id);
}

function textColorFor(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111" : "#fff";
}

function nextColor() {
  const used = new Set(state.players.map((p) => p.color.toLowerCase()));
  return DEFAULT_COLORS.find((c) => !used.has(c)) || DEFAULT_COLORS[state.players.length % DEFAULT_COLORS.length];
}

// ---- Players ----
function addPlayer(name, color) {
  commit(() => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    state.players.push({ id, name, color });
    state.activeId = id;
  });
}

function removePlayer(id) {
  const p = playerById(id);
  if (!confirm(`Remove ${p.name}? Their fighters will be cleared.`)) return;
  commit(() => {
    state.players = state.players.filter((x) => x.id !== id);
    for (const slug in state.claims) if (state.claims[slug] === id) delete state.claims[slug];
    if (state.activeId === id) state.activeId = state.players[0]?.id ?? null;
  });
}

function renderPlayers() {
  const list = $("#players");
  list.innerHTML = "";
  state.players.forEach((p, i) => {
    const count = Object.values(state.claims).filter((id) => id === p.id).length;
    const li = document.createElement("li");
    li.className = "player" + (p.id === state.activeId ? " active" : "");
    li.style.setProperty("--pc", p.color);
    li.innerHTML = `
      <span class="key">${i < 9 ? i + 1 : ""}</span>
      <input class="swatch" type="color" value="${p.color}" title="Change color">
      <span class="name"></span>
      <span class="count">${count}</span>
      <button class="remove" type="button" title="Remove player">✕</button>`;
    li.querySelector(".name").textContent = p.name;

    li.addEventListener("click", () => {
      state.activeId = p.id;
      save();
      render();
    });
    const swatch = li.querySelector(".swatch");
    swatch.addEventListener("click", (e) => e.stopPropagation());
    swatch.addEventListener("change", (e) => commit(() => { p.color = e.target.value; }));
    li.querySelector(".remove").addEventListener("click", (e) => {
      e.stopPropagation();
      removePlayer(p.id);
    });
    list.appendChild(li);
  });
  $("#player-color").value = nextColor();
}

// ---- Board: clickable regions laid over the select screen image ----
function buildGrid() {
  const grid = $("#grid");
  grid.style.aspectRatio = `${BOARD.width} / ${BOARD.height}`;
  grid.style.setProperty("--board-image", `url("${BOARD.image}")`);
  const pct = (px, total) => `${(px / total) * 100}%`;

  fighters.forEach((f, i) => {
    const { row, col } = cellFor(i);
    f.row = row;
    f.col = col;
    cells.set(`${row},${col}`, f);
    const [x0, x1] = BOARD.cols[col];
    const [y0, y1] = BOARD.rows[row];
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.dataset.slug = f.slug;
    tile.title = f.name;
    Object.assign(tile.style, {
      left: pct(x0, BOARD.width), top: pct(y0, BOARD.height),
      width: pct(x1 - x0 + 1, BOARD.width), height: pct(y1 - y0 + 1, BOARD.height),
    });
    tile.innerHTML = `<span class="owner"></span>`;
    tile.addEventListener("click", () => claim(f.slug));
    tile.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (state.claims[f.slug]) commit(() => { delete state.claims[f.slug]; });
    });
    grid.appendChild(tile);
  });

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.id = "links";
  svg.setAttribute("viewBox", `0 0 ${BOARD.width} ${BOARD.height}`);
  grid.appendChild(svg);
}

// Center of a fighter's tile, in image pixels.
function centerOf(f) {
  const [x0, x1] = BOARD.cols[f.col];
  const [y0, y1] = BOARD.rows[f.row];
  return [(x0 + x1) / 2, (y0 + y1) / 2];
}

// Draw a line between every pair of neighboring tiles (sideways, up/down or diagonal)
// claimed by the same player.
function renderLinks() {
  const links = [];
  const linked = new Set();
  // Only look right, down, down-right and down-left so each pair is found once.
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const f of fighters) {
    const owner = state.claims[f.slug];
    if (!owner) continue;
    for (const [dr, dc] of dirs) {
      const g = cells.get(`${f.row + dr},${f.col + dc}`);
      if (g && state.claims[g.slug] === owner) {
        links.push({ a: f, b: g, color: playerById(owner).color });
        linked.add(f).add(g);
      }
    }
  }

  const line = ({ a, b }, cls, color) => {
    const [x1, y1] = centerOf(a);
    const [x2, y2] = centerOf(b);
    return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${color ? ` stroke="${color}"` : ""}/>`;
  };
  const dot = (f, cls, color) => {
    const [cx, cy] = centerOf(f);
    return `<circle class="${cls}" cx="${cx}" cy="${cy}"${color ? ` fill="${color}"` : ""}/>`;
  };
  const colorOf = (f) => playerById(state.claims[f.slug]).color;

  // All outlines first, then all colors on top, so joins between segments look seamless.
  $("#links").innerHTML =
    links.map((l) => line(l, "link-outline")).join("") +
    [...linked].map((f) => dot(f, "node-outline")).join("") +
    links.map((l) => line(l, "link", l.color)).join("") +
    [...linked].map((f) => dot(f, "node", colorOf(f))).join("");
}

function claim(slug) {
  if (!state.activeId) {
    alert("Add or select a player first.");
    return;
  }
  commit(() => {
    if (state.claims[slug] === state.activeId) delete state.claims[slug];
    else state.claims[slug] = state.activeId;
  });
}

function renderGrid() {
  document.querySelectorAll(".tile").forEach((tile) => {
    const owner = playerById(state.claims[tile.dataset.slug]);
    tile.classList.toggle("claimed", !!owner);
    tile.querySelector(".owner").textContent = owner ? owner.name : "";
    tile.querySelector(".owner").hidden = !owner;
    if (owner) {
      tile.style.setProperty("--pc", owner.color);
      tile.style.setProperty("--pc-text", textColorFor(owner.color));
    } else {
      tile.style.removeProperty("--pc");
      tile.style.removeProperty("--pc-text");
    }
  });
}

function render() {
  renderPlayers();
  renderGrid();
  renderLinks();
  $("#show-names").checked = state.showNames;
  document.body.classList.toggle("hide-owner", !state.showNames);
  $("#grayscale").checked = state.grayscale;
  document.body.classList.toggle("grayscale", state.grayscale);
  $("#undo").disabled = history.length === 0;
}

// ---- Controls ----
$("#add-player").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#player-name").value.trim();
  if (!name) return;
  addPlayer(name, $("#player-color").value);
  $("#player-name").value = "";
});

$("#grayscale").addEventListener("change", (e) => {
  state.grayscale = e.target.checked;
  save();
  render();
});

$("#show-names").addEventListener("change", (e) => {
  state.showNames = e.target.checked;
  save();
  render();
});

$("#undo").addEventListener("click", () => {
  const prev = history.pop();
  if (!prev) return;
  state = JSON.parse(prev);
  save();
  render();
});

$("#reset").addEventListener("click", () => {
  if (Object.keys(state.claims).length && confirm("Clear every claimed fighter? Players are kept.")) {
    commit(() => { state.claims = {}; });
  }
});

document.addEventListener("keydown", (e) => {
  if (e.target.matches("input")) return;
  if ((e.metaKey || e.ctrlKey) && e.key === "z") {
    e.preventDefault();
    $("#undo").click();
    return;
  }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 9 && state.players[n - 1]) {
    state.activeId = state.players[n - 1].id;
    save();
    render();
  }
});

buildGrid();
render();
