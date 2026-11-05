const STORE_KEY = "pokemon-quiz-v1";
const ART = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const SPRITE = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
const GEN_NAMES = { 1: "Kanto", 2: "Johto", 3: "Hoenn", 4: "Sinnoh", 5: "Unova", 6: "Kalos", 7: "Alola", 8: "Galar", 9: "Paldea" };

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const BY_ID = new Map(POKEMON.map(([id, name, gen]) => [id, { id, name, gen }]));
const TOTAL = POKEMON.length;

// ---------- state ----------
function fresh() { return { named: [], gens: [], silhouette: false, lenient: false, dexOrder: false, bestStreak: 0 }; }
let state;
try { state = { ...fresh(), ...JSON.parse(localStorage.getItem(STORE_KEY)) }; } catch { state = fresh(); }
let named = new Set(state.named);
function save() { state.named = [...named]; localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

const session = { named: 0, skipped: 0, revealed: 0, streak: 0 };

// ---------- answer matching ----------
function norm(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/♀/g, "f").replace(/♂/g, "m").replace(/[^a-z0-9]/g, "");
}
function answersFor(p) {
  const a = [norm(p.name)];
  if (p.id === 29) a.push("nidoranfemale", "nidoran");
  if (p.id === 32) a.push("nidoranmale", "nidoran");
  return a;
}
function lev1(a, b) {
  // true if edit distance <= 1
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
function isCorrect(guess, p) {
  const g = norm(guess);
  if (!g) return false;
  return answersFor(p).some((ans) => g === ans || (state.lenient && ans.length >= 5 && g.length >= 4 && lev1(g, ans)));
}

// ---------- queue + history ----------
let queue = [];      // unnamed ids still to do; queue[0] is the one being quizzed
let current = null;  // Pokémon on screen
let hintLevel = 0;
let locked = false;  // input disabled: during the "correct!" / "it was..." pause, or reviewing
let reviewing = false; // looking back at one already named
let hist = [];       // every Pokémon shown, in order (like browser history)
let pos = -1;        // index in hist of the one on screen
let pendingTimer = null;

function inFilter(p) { return !state.gens.length || state.gens.includes(p.gen); }
function buildQueue() {
  queue = POKEMON.map(([id]) => BY_ID.get(id)).filter((p) => !named.has(p.id) && inFilter(p)).map((p) => p.id);
  if (!state.dexOrder) {
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
  }
}
function preload() { queue.slice(1, 4).forEach((id) => { new Image().src = ART(id); }); }

// Show a brand-new Pokémon from the front of the queue.
function showNext() {
  clearTimeout(pendingTimer);
  queue = queue.filter((id) => !named.has(id));
  if (!queue.length) {
    current = null;
    $("#quiz-card").classList.add("hidden");
    $("#done-card").classList.remove("hidden");
    const scope = state.gens.length ? state.gens.map((g) => `Gen ${g}`).join(", ") : "every generation";
    $("#done-text").textContent = `Every Pokémon in ${scope} is named. Pick other generations above, or reset in Settings to go again.`;
    return;
  }
  hist = hist.slice(0, pos + 1);
  hist.push(queue[0]);
  if (hist.length > 300) hist.shift();
  pos = hist.length - 1;
  display(queue[0]);
}

// Forward: walk forward through history first, then new Pokémon.
function advance() {
  clearTimeout(pendingTimer);
  if (pos < hist.length - 1) { pos++; display(hist[pos]); }
  else showNext();
}

function goBack() {
  clearTimeout(pendingTimer);
  if (pos <= 0) return;
  pos--;
  display(hist[pos]);
}

function display(id) {
  hintLevel = 0;
  current = BY_ID.get(id);
  reviewing = named.has(id);
  locked = reviewing;
  if (!reviewing) queue = [id, ...queue.filter((x) => x !== id)];
  $("#quiz-card").classList.remove("hidden");
  $("#done-card").classList.add("hidden");

  const guess = $("#guess");
  guess.value = "";
  guess.classList.remove("good");
  guess.disabled = reviewing;
  guess.placeholder = reviewing ? "Already named ✓" : "Type the name…";
  $("#hint").innerHTML = "&nbsp;";
  $("#hint-btn").disabled = reviewing;
  $("#reveal-btn").disabled = reviewing;
  $("#skip-btn").textContent = reviewing ? "Next →" : "Skip";
  $("#back-btn").disabled = pos <= 0;
  const ans = $("#answer");
  if (reviewing) { ans.className = "answer good"; ans.textContent = `✓ ${current.name}  #${current.id}`; }
  else { ans.className = "answer"; ans.innerHTML = "&nbsp;"; }

  const pic = $("#pic");
  pic.classList.toggle("sil", state.silhouette && !reviewing);
  pic.classList.add("loading-img");
  $("#loading").classList.remove("hidden");
  $("#loading").textContent = "Loading…";
  pic.onload = () => { pic.classList.remove("loading-img"); $("#loading").classList.add("hidden"); };
  pic.onerror = () => { $("#loading").textContent = "Image failed to load — try Skip."; };
  pic.src = ART(current.id);
  preload();
  if (reviewing) $("#skip-btn").focus();
  else if (matchMedia("(pointer: fine)").matches) guess.focus();
}

function reveal(good) {
  locked = true;
  const p = current;
  $("#pic").classList.remove("sil");
  const ans = $("#answer");
  ans.className = "answer " + (good ? "good pop" : "missed");
  ans.textContent = `${good ? "✓ " : "It's "}${p.name}  #${p.id}`;
  $("#hint").innerHTML = "&nbsp;";
}

function onCorrect() {
  named.add(current.id);
  save();
  session.named++;
  session.streak++;
  if (session.streak > state.bestStreak) { state.bestStreak = session.streak; save(); }
  $("#guess").classList.add("good");
  reveal(true);
  renderProgress();
  pendingTimer = setTimeout(advance, 1000);
}

function moveCurrentToBack() {
  queue = queue.filter((x) => x !== current.id);
  queue.push(current.id);
}

$("#guess").addEventListener("input", () => {
  if (!locked && current && isCorrect($("#guess").value, current)) onCorrect();
});
$("#guess").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || locked || !current) return;
  if (!$("#guess").value.trim()) return skip();
  if (isCorrect($("#guess").value, current)) return onCorrect();
  const g = $("#guess");
  g.classList.remove("shake");
  void g.offsetWidth;
  g.classList.add("shake");
});

function skip() {
  if (!current) return;
  if (reviewing) return advance();
  if (locked) return;
  session.skipped++;
  session.streak = 0;
  moveCurrentToBack();
  renderSession();
  advance();
}
$("#skip-btn").addEventListener("click", skip);
$("#back-btn").addEventListener("click", goBack);

$("#reveal-btn").addEventListener("click", () => {
  if (locked || !current) return;
  session.revealed++;
  session.streak = 0;
  reveal(false);
  moveCurrentToBack();
  renderSession();
  pendingTimer = setTimeout(advance, 2200);
});

$("#hint-btn").addEventListener("click", () => {
  if (locked || !current) return;
  const name = current.name;
  const letters = [...name].filter((c) => /\p{L}|\d/u.test(c)).length;
  hintLevel = Math.min(hintLevel + 1, Math.max(1, letters - 1));
  let shown = 0;
  const out = [...name].map((c) => {
    if (c === " ") return "&nbsp;&nbsp;";
    if (!/\p{L}|\d/u.test(c)) return c;
    return shown++ < hintLevel ? c : "_";
  });
  $("#hint").innerHTML = out.join(" ") + ` <span class="muted small">(${letters} letters, Gen ${current.gen})</span>`;
  session.streak = 0;
  renderSession();
  $("#guess").focus();
});

// ---------- generation filter ----------
function genCounts(g) {
  const all = POKEMON.filter((p) => p[2] === g);
  return [all.filter((p) => named.has(p[0])).length, all.length];
}
function renderChips() {
  let html = `<button data-gen="all" class="${state.gens.length ? "" : "active"}">All</button>`;
  for (let g = 1; g <= 9; g++) {
    const [n, t] = genCounts(g);
    html += `<button data-gen="${g}" class="${state.gens.includes(g) ? "active" : ""}" title="${GEN_NAMES[g]}">Gen ${g} <small>${n}/${t}</small></button>`;
  }
  $("#gen-chips").innerHTML = html;
}
$("#gen-chips").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.gen === "all") state.gens = [];
  else {
    const g = +b.dataset.gen;
    state.gens = state.gens.includes(g) ? state.gens.filter((x) => x !== g) : [...state.gens, g].sort();
  }
  save();
  renderChips();
  buildQueue();
  showNext();
});

// ---------- rendering ----------
function renderProgress() {
  $("#progress-bar").style.width = `${(named.size / TOTAL) * 100}%`;
  $("#progress-text").textContent = `${named.size} / ${TOTAL}`;
  renderChips();
  renderSession();
}
function renderSession() {
  $("#s-named").textContent = session.named;
  $("#s-skipped").textContent = session.skipped;
  $("#s-revealed").textContent = session.revealed;
  $("#s-streak").textContent = `${session.streak} (best ${state.bestStreak})`;
}

function renderDex() {
  const onlyMissing = $("#dex-missing").checked;
  let html = "";
  for (let g = 1; g <= 9; g++) {
    const [n, t] = genCounts(g);
    const mons = POKEMON.filter((p) => p[2] === g && (!onlyMissing || !named.has(p[0])));
    if (!mons.length) continue;
    html += `<div class="card dex-gen"><h2>Gen ${g} · ${GEN_NAMES[g]} <small>${n}/${t}</small></h2><div class="dex-grid">`;
    html += mons.map(([id, name]) => named.has(id)
      ? `<div class="mon"><img loading="lazy" src="${SPRITE(id)}" alt="" /><div>${name}</div><div class="num">#${id}</div></div>`
      : `<div class="mon missing" data-id="${id}" title="Quiz me on this one"><div class="q">?</div><div class="num">#${id}</div></div>`
    ).join("");
    html += `</div></div>`;
  }
  $("#dex-list").innerHTML = html || `<div class="card center">Nothing missing — you've named them all! 🎉</div>`;
}
$("#dex-missing").addEventListener("change", renderDex);
$("#dex-list").addEventListener("click", (e) => {
  const m = e.target.closest(".mon.missing");
  if (!m) return;
  const id = +m.dataset.id;
  queue = [id, ...queue.filter((x) => x !== id)];
  switchTab("quiz");
  showNext();
});

function renderGenProgress() {
  let html = "";
  for (let g = 1; g <= 9; g++) {
    const [n, t] = genCounts(g);
    html += `<div class="gen-row"><span>Gen ${g}</span><div class="progress"><div style="height:100%;width:${(n / t) * 100}%;background:var(--accent)"></div></div><span>${n}/${t}</span></div>`;
  }
  $("#gen-progress").innerHTML = html;
}

// ---------- tabs ----------
function switchTab(name) {
  $$("#tabs button").forEach((x) => x.classList.toggle("active", x.dataset.tab === name));
  $$(".tab").forEach((t) => t.classList.toggle("active", t.id === name));
  if (name === "dex") renderDex();
  if (name === "settings") renderGenProgress();
  if (name === "quiz" && current && !locked) $("#guess").focus();
}
$$("#tabs button").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

// ---------- settings ----------
const opts = { "#opt-silhouette": "silhouette", "#opt-lenient": "lenient", "#opt-order": "dexOrder" };
Object.entries(opts).forEach(([sel, key]) => {
  $(sel).checked = !!state[key];
  $(sel).addEventListener("change", () => {
    state[key] = $(sel).checked;
    save();
    if (key === "dexOrder") { buildQueue(); showNext(); }
    if (key === "silhouette" && current && !locked) $("#pic").classList.toggle("sil", state.silhouette);
  });
});

$("#export-btn").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: "application/json" }));
  a.download = `pokemon-quiz-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
});
$("#import-file").addEventListener("change", async (e) => {
  try {
    const d = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(d.named)) throw 0;
    state = { ...fresh(), ...d };
    named = new Set(state.named.filter((id) => BY_ID.has(id)));
    save();
    $("#data-msg").textContent = `Imported — ${named.size} named.`;
    renderProgress(); renderGenProgress(); buildQueue(); showNext();
  } catch { $("#data-msg").textContent = "That file isn't a valid backup."; }
  e.target.value = "";
});
let resetArmed = false;
$("#reset-btn").addEventListener("click", () => {
  if (!resetArmed) {
    resetArmed = true;
    $("#reset-btn").textContent = "Click again to erase everything";
    setTimeout(() => { resetArmed = false; $("#reset-btn").textContent = "Reset all progress"; }, 4000);
    return;
  }
  resetArmed = false;
  named = new Set();
  state.bestStreak = 0;
  save();
  $("#reset-btn").textContent = "Reset all progress";
  $("#data-msg").textContent = "Progress reset.";
  renderProgress(); renderGenProgress(); buildQueue(); showNext();
});

// ---------- init ----------
renderProgress();
buildQueue();
showNext();
