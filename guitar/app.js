// ===== State =====
const STORE_KEY = "guitar-trainer-v1";
const STREAK_SECONDS = 5 * 60;
const DEFAULT_ROUTINE = [
  { name: "Tune up", min: 2 },
  { name: "One-minute changes", min: 5 },
  { name: "Strumming with metronome", min: 5 },
  { name: "Play a song / current lesson", min: 8 },
];
const CHECKLIST = [
  "Put on new strings (or get a shop setup)",
  "Tune the guitar using the Tuner tab",
  "Watch the JustinGuitar lesson on holding the guitar",
  "Learn D, A and E",
  "Do one-minute changes D↔A every day",
  "Strum 4 down-strums per chord with the metronome",
  "Learn Am, Em and Dm",
  "Learn G and C",
  "Play your first full song",
  "Hit 20+ changes on D↔A",
];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function freshState() {
  return {
    changes: {},       // "D|A" -> [{ t: timestamp, n: count }]
    practice: {},      // "YYYY-MM-DD" -> seconds
    routine: DEFAULT_ROUTINE.map((r) => ({ ...r })),
    learned: [],
    checklist: [],
    bpm: 70,
    lastPair: ["D", "A"],
  };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s) return { ...freshState(), ...s };
  } catch (e) {}
  return freshState();
}
let state = load();
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
let _saveTimer = null;
function addPractice(seconds) {
  const k = dayKey();
  state.practice[k] = (state.practice[k] || 0) + seconds;
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => { save(); renderStats(); }, 1000);
}
function fmt(sec) {
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
function chordByName(n) { return CHORDS.find((c) => c.name === n); }

// ===== Tabs =====
$$("#tabs button").forEach((b) =>
  b.addEventListener("click", () => {
    $$("#tabs button").forEach((x) => x.classList.toggle("active", x === b));
    $$(".tab").forEach((t) => t.classList.toggle("active", t.id === b.dataset.tab));
    if (b.dataset.tab === "practice") renderCalendar();
    location.hash = b.dataset.tab;
  })
);
if (location.hash) $(`#tabs button[data-tab="${location.hash.slice(1)}"]`)?.click();

// ===== Chord diagram =====
function chordSVG(chord) {
  const W = 130, H = 160, L = 20, T = 30, SG = (W - 2 * L) / 5, FG = 24, FRETS = 5;
  const played = chord.frets.filter((f) => f > 0);
  const maxF = Math.max(0, ...played);
  const base = maxF > FRETS ? Math.min(...played) : 1;
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,sans-serif">`;
  // frets
  for (let f = 0; f <= FRETS; f++) {
    const y = T + f * FG;
    const thick = f === 0 && base === 1;
    s += `<line x1="${L}" y1="${y}" x2="${W - L}" y2="${y}" stroke="${thick ? "#f1e9e1" : "#6b5d51"}" stroke-width="${thick ? 5 : 1.5}"/>`;
  }
  if (base > 1) s += `<text x="${W - L + 4}" y="${T + FG * 0.65}" font-size="11" fill="#a8998b">${base}fr</text>`;
  // strings
  for (let i = 0; i < 6; i++) {
    const x = L + i * SG;
    s += `<line x1="${x}" y1="${T}" x2="${x}" y2="${T + FRETS * FG}" stroke="#a8998b" stroke-width="${1 + (5 - i) * 0.25}"/>`;
  }
  // barre
  if (chord.barre) {
    const y = T + (chord.barre.fret - base + 0.5) * FG;
    const x1 = L + chord.barre.from * SG, x2 = L + chord.barre.to * SG;
    s += `<rect x="${x1 - 8}" y="${y - 8}" width="${x2 - x1 + 16}" height="16" rx="8" fill="#f0a640"/>`;
  }
  // markers and dots
  chord.frets.forEach((f, i) => {
    const x = L + i * SG;
    if (f < 0) s += `<text x="${x}" y="${T - 10}" font-size="14" text-anchor="middle" fill="#e66b5b">✕</text>`;
    else if (f === 0) s += `<circle cx="${x}" cy="${T - 14}" r="5" fill="none" stroke="#f1e9e1" stroke-width="1.6"/>`;
    else {
      const y = T + (f - base + 0.5) * FG;
      const onBarre = chord.barre && f === chord.barre.fret && chord.fingers[i] === 1;
      if (!onBarre) s += `<circle cx="${x}" cy="${y}" r="9" fill="#f0a640"/>`;
      const fg = chord.fingers[i];
      if (fg && (!onBarre || i === chord.barre.from))
        s += `<text x="${x}" y="${y + 4.5}" font-size="12" font-weight="700" text-anchor="middle" fill="#1b1714">${fg}</text>`;
    }
  });
  // string names
  ["E", "A", "D", "G", "B", "e"].forEach((n, i) => {
    s += `<text x="${L + i * SG}" y="${H - 4}" font-size="10" text-anchor="middle" fill="#7d6f63">${n}</text>`;
  });
  return s + "</svg>";
}

function chordCard(chord, { learnToggle = false } = {}) {
  const learned = state.learned.includes(chord.name);
  const tip = CHORD_TIPS[chord.name] || "";
  return `<div class="chord ${learned ? "learned" : ""}" data-chord="${esc(chord.name)}" title="Tap to hear it">
    <h4>${esc(chord.name)}</h4>${chordSVG(chord)}
    ${learnToggle ? `<div class="tip">${esc(tip)}</div><label onclick="event.stopPropagation()"><input type="checkbox" data-learn="${esc(chord.name)}" ${learned ? "checked" : ""}/> learned</label>` : ""}
  </div>`;
}
document.addEventListener("click", (e) => {
  const card = e.target.closest(".chord");
  if (card && !e.target.closest("label")) strumChord(chordByName(card.dataset.chord));
});

// ===== Home =====
function renderStats() {
  let streak = 0;
  const d = new Date();
  if ((state.practice[dayKey(d)] || 0) < STREAK_SECONDS) d.setDate(d.getDate() - 1);
  while ((state.practice[dayKey(d)] || 0) >= STREAK_SECONDS) { streak++; d.setDate(d.getDate() - 1); }
  let week = 0;
  const w = new Date();
  for (let i = 0; i < 7; i++) { week += state.practice[dayKey(w)] || 0; w.setDate(w.getDate() - 1); }
  $("#stat-streak").textContent = streak;
  $("#stat-today").textContent = Math.floor((state.practice[dayKey()] || 0) / 60);
  $("#stat-week").textContent = Math.floor(week / 60);
}
function renderChecklist() {
  $("#checklist").innerHTML = CHECKLIST.map((item, i) => {
    const done = state.checklist.includes(i);
    return `<li class="${done ? "done" : ""}"><input type="checkbox" id="ck${i}" data-ck="${i}" ${done ? "checked" : ""}/><label for="ck${i}"><span>${esc(item)}</span></label></li>`;
  }).join("");
}
$("#checklist").addEventListener("change", (e) => {
  const i = +e.target.dataset.ck;
  state.checklist = e.target.checked ? [...new Set([...state.checklist, i])] : state.checklist.filter((x) => x !== i);
  save(); renderChecklist();
});
$("#export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `guitar-progress-${dayKey()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});
$("#import-file").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (typeof data !== "object" || !data.practice) throw new Error("not a backup");
    state = { ...freshState(), ...data };
    save(); renderAll();
    $("#import-file").parentElement.firstChild.textContent = "Imported ✓ ";
  } catch (err) {
    $("#import-file").parentElement.firstChild.textContent = "Not a valid backup ";
  }
  e.target.value = "";
});

// ===== Tuner =====
const tuner = { running: false, stream: null, analyser: null, buf: null, timer: null, lock: null, recent: [], lastHeard: 0 };
function renderStringBtns() {
  $("#string-btns").innerHTML =
    `<button class="btn ${tuner.lock === null ? "locked" : ""}" data-str="auto"><b>Auto</b><small>any string</small></button>` +
    STRINGS.map((s, i) => `<button class="btn ${tuner.lock === i ? "locked" : ""}" data-str="${i}"><b>${s.name}</b><small>${s.label}</small></button>`).join("");
}
$("#string-btns").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.str === "auto") tuner.lock = null;
  else {
    tuner.lock = +b.dataset.str;
    pluck(STRINGS[tuner.lock].freq, 0, 0.45);
  }
  renderStringBtns();
});

$("#mic-btn").addEventListener("click", async () => {
  if (tuner.running) return stopTuner();
  try {
    const c = audioCtx();
    tuner.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const src = c.createMediaStreamSource(tuner.stream);
    tuner.analyser = c.createAnalyser();
    tuner.analyser.fftSize = 4096;
    src.connect(tuner.analyser);
    tuner.buf = new Float32Array(tuner.analyser.fftSize);
    tuner.running = true;
    tuner.timer = setInterval(tunerTick, 60);
    $("#mic-btn").textContent = "Stop tuner";
    $("#mic-btn").classList.remove("primary");
    $("#mic-status").textContent = "Listening…";
    $("#tuner-display").classList.add("live");
  } catch (err) {
    $("#mic-status").textContent = "Couldn't access the microphone. Allow mic access for this site and try again.";
  }
});
function stopTuner() {
  clearInterval(tuner.timer);
  tuner.stream?.getTracks().forEach((t) => t.stop());
  tuner.running = false;
  $("#mic-btn").textContent = "Start tuner (uses mic)";
  $("#mic-btn").classList.add("primary");
  $("#mic-status").textContent = "";
  $("#tuner-display").classList.remove("live", "in-tune");
}
function tunerTick() {
  tuner.analyser.getFloatTimeDomainData(tuner.buf);
  const f = detectPitch(tuner.buf, audioCtx().sampleRate);
  const now = performance.now();
  if (f > 0) {
    tuner.recent.push(f);
    if (tuner.recent.length > 5) tuner.recent.shift();
    tuner.lastHeard = now;
  } else if (now - tuner.lastHeard > 600) {
    tuner.recent = [];
    $("#tuner-display").classList.remove("in-tune");
    $("#t-hint").textContent = "Pluck one string";
    $$("#string-btns button").forEach((b) => b.classList.remove("target"));
    return;
  }
  if (!tuner.recent.length) return;
  const sorted = [...tuner.recent].sort((a, b) => a - b);
  const freq = sorted[Math.floor(sorted.length / 2)];

  let target = tuner.lock;
  if (target === null) {
    let best = Infinity;
    STRINGS.forEach((s, i) => {
      const d = Math.abs(centsBetween(freq, s.freq));
      if (d < best) { best = d; target = i; }
    });
  }
  const cents = centsBetween(freq, STRINGS[target].freq);
  const n = noteInfo(freq);
  $("#t-note").textContent = n.name;
  $("#t-oct").textContent = n.octave;
  $("#t-freq").textContent = `${freq.toFixed(1)} Hz · target ${STRINGS[target].label} (${STRINGS[target].freq} Hz)`;
  const clamped = Math.max(-50, Math.min(50, cents));
  $("#t-needle").style.left = `${50 + clamped}%`;
  const inTune = Math.abs(cents) <= 5;
  $("#tuner-display").classList.toggle("in-tune", inTune);
  let hint;
  if (inTune) hint = `✓ ${STRINGS[target].name} is in tune`;
  else if (cents < -100) hint = `Way too low — tighten ${STRINGS[target].name}`;
  else if (cents > 100) hint = `Way too high — loosen ${STRINGS[target].name}`;
  else if (cents < 0) hint = `Flat ${Math.round(cents)}¢ — tighten a little`;
  else hint = `Sharp +${Math.round(cents)}¢ — loosen a little`;
  $("#t-hint").textContent = hint;
  $$("#string-btns button").forEach((b) => b.classList.toggle("target", b.dataset.str === String(target)));
}

// ===== Chords tab =====
function renderChords() {
  const groups = [...new Set(CHORDS.map((c) => c.group))];
  $("#chord-groups").innerHTML = groups.map((g) => `
    <div class="card"><h2>${esc(g)}</h2>
      <div class="chord-grid">${CHORDS.filter((c) => c.group === g).map((c) => chordCard(c, { learnToggle: true })).join("")}</div>
    </div>`).join("");
}
$("#chord-groups").addEventListener("change", (e) => {
  const n = e.target.dataset.learn;
  if (!n) return;
  state.learned = e.target.checked ? [...new Set([...state.learned, n])] : state.learned.filter((x) => x !== n);
  save(); renderChords();
});

// ===== One-minute changes =====
const pairKey = (a, b) => `${a}|${b}`;
function currentPair() { return [$("#pair-a").value, $("#pair-b").value]; }
function renderPairSelects() {
  const opts = CHORDS.map((c) => `<option>${esc(c.name)}</option>`).join("");
  $("#pair-a").innerHTML = opts;
  $("#pair-b").innerHTML = opts;
  $("#pair-a").value = state.lastPair[0];
  $("#pair-b").value = state.lastPair[1];
}
function onPairChange() {
  const [a, b] = currentPair();
  state.lastPair = [a, b];
  save();
  $("#pair-diagrams").innerHTML = chordCard(chordByName(a)) + chordCard(chordByName(b));
  $("#pair-suggest").innerHTML = SUGGESTED_PAIRS.map(([x, y]) => {
    const best = bestFor(x, y);
    const on = (x === a && y === b) || (x === b && y === a);
    return `<button class="${on ? "active" : ""}" data-pair="${x}|${y}">${x}↔${y}${best ? ` · ${best}` : ""}</button>`;
  }).join("");
  renderHistory();
}
// treat A↔B and B↔A as the same pair
function attemptsFor(a, b) { return [...(state.changes[pairKey(a, b)] || []), ...(a !== b ? state.changes[pairKey(b, a)] || [] : [])].sort((x, y) => x.t - y.t); }
function bestFor(a, b) { const at = attemptsFor(a, b); return at.length ? Math.max(...at.map((x) => x.n)) : 0; }

$("#pair-a").addEventListener("change", onPairChange);
$("#pair-b").addEventListener("change", onPairChange);
$("#pair-suggest").addEventListener("click", (e) => {
  const p = e.target.closest("button")?.dataset.pair;
  if (!p) return;
  const [a, b] = p.split("|");
  $("#pair-a").value = a;
  $("#pair-b").value = b;
  onPairChange();
});

const ch = { phase: "idle", timer: null, end: 0 };
$("#ch-start").addEventListener("click", () => {
  if (ch.phase !== "idle") return cancelChanges();
  audioCtx();
  ch.phase = "countdown";
  $("#ch-start").textContent = "Cancel";
  $("#ch-start").classList.remove("primary");
  $("#ch-result").classList.add("hidden");
  let n = 3;
  $("#ch-clock").textContent = n;
  $("#ch-msg").textContent = "Get ready…";
  beep(660);
  ch.timer = setInterval(() => {
    n--;
    if (n > 0) { $("#ch-clock").textContent = n; beep(660); return; }
    clearInterval(ch.timer);
    beep(1320, 0.3);
    ch.phase = "running";
    ch.end = performance.now() + 60000;
    $("#ch-clock").classList.add("go");
    $("#ch-msg").textContent = "Go! Count every clean change.";
    let shown = 60;
    ch.timer = setInterval(() => {
      const left = (ch.end - performance.now()) / 1000;
      const sec = Math.ceil(Math.max(0, left));
      if (sec !== shown) {
        shown = sec;
        $("#ch-clock").textContent = sec;
        if (sec > 0 && sec <= 3) beep(880, 0.06);
      }
      if (left <= 0) finishChanges();
    }, 100);
  }, 1000);
});
function cancelChanges() {
  clearInterval(ch.timer);
  ch.phase = "idle";
  $("#ch-clock").textContent = "60";
  $("#ch-clock").classList.remove("go");
  $("#ch-msg").textContent = "Get your fingers on the first chord, then press Start.";
  $("#ch-start").textContent = "Start";
  $("#ch-start").classList.add("primary");
  $("#ch-start").classList.remove("hidden");
  $("#ch-result").classList.add("hidden");
}
function finishChanges() {
  clearInterval(ch.timer);
  ch.phase = "result";
  chime();
  $("#ch-clock").textContent = "0";
  $("#ch-clock").classList.remove("go");
  $("#ch-msg").textContent = "Time!";
  $("#ch-start").classList.add("hidden");
  const at = attemptsFor(...currentPair());
  $("#ch-count").value = at.length ? at[at.length - 1].n : 0;
  $("#ch-result").classList.remove("hidden");
  $("#ch-count").focus();
  $("#ch-count").select();
}
$$(".stepper [data-step]").forEach((b) =>
  b.addEventListener("click", () => {
    $("#ch-count").value = Math.max(0, (+$("#ch-count").value || 0) + +b.dataset.step);
  })
);
$("#ch-save").addEventListener("click", () => {
  const [a, b] = currentPair();
  const n = Math.max(0, Math.round(+$("#ch-count").value || 0));
  const prevBest = bestFor(a, b);
  const k = pairKey(a, b);
  (state.changes[k] = state.changes[k] || []).push({ t: Date.now(), n });
  if (!practiceTimerRunning()) addPractice(60);
  save();
  cancelChanges();
  $("#ch-msg").textContent = n > prevBest && prevBest > 0 ? `🎉 New best: ${n} (was ${prevBest})` : `Saved ${n} changes for ${a}↔${b}.`;
  onPairChange();
});
$("#ch-discard").addEventListener("click", cancelChanges);
$("#ch-count").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#ch-save").click(); });

function renderHistory() {
  const [a, b] = currentPair();
  const at = attemptsFor(a, b);
  $("#ch-hist-title").textContent = `History · ${a}↔${b}`;
  $("#ch-chart").className = "chart";
  if (!at.length) {
    $("#ch-chart").innerHTML = `<p class="muted">No attempts yet for this pair.</p>`;
  } else {
    const W = 600, H = 180, P = 28;
    const pts = at.slice(-40);
    const max = Math.max(10, ...pts.map((p) => p.n));
    const x = (i) => P + (pts.length === 1 ? (W - 2 * P) / 2 : (i * (W - 2 * P)) / (pts.length - 1));
    const y = (v) => H - P - (v / max) * (H - 2 * P);
    const best = Math.max(...pts.map((p) => p.n));
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui" font-size="11">`;
    for (let g = 0; g <= max; g += Math.ceil(max / 4)) s += `<line x1="${P}" x2="${W - P}" y1="${y(g)}" y2="${y(g)}" stroke="#3a312a"/><text x="${P - 6}" y="${y(g) + 4}" text-anchor="end" fill="#7d6f63">${g}</text>`;
    s += `<line x1="${P}" x2="${W - P}" y1="${y(best)}" y2="${y(best)}" stroke="#5fcf80" stroke-dasharray="4 4"/><text x="${W - P}" y="${y(best) - 5}" text-anchor="end" fill="#5fcf80">best ${best}</text>`;
    s += `<polyline fill="none" stroke="#f0a640" stroke-width="2.5" points="${pts.map((p, i) => `${x(i)},${y(p.n)}`).join(" ")}"/>`;
    pts.forEach((p, i) => (s += `<circle cx="${x(i)}" cy="${y(p.n)}" r="4" fill="#f0a640"><title>${new Date(p.t).toLocaleDateString()} — ${p.n}</title></circle>`));
    $("#ch-chart").innerHTML = s + "</svg>";
  }
  // table of all pairs
  const seen = new Map();
  Object.keys(state.changes).forEach((k) => {
    const [p, q] = k.split("|");
    const norm = [p, q].sort().join("|");
    if (!seen.has(norm)) seen.set(norm, [p, q]);
  });
  const rows = [...seen.values()].map(([p, q]) => {
    const at2 = attemptsFor(p, q);
    return { p, q, best: bestFor(p, q), last: at2[at2.length - 1], count: at2.length };
  }).sort((r1, r2) => r2.last.t - r1.last.t);
  $("#ch-table").innerHTML = rows.length
    ? `<tr><th>Pair</th><th>Best</th><th>Last</th><th>Sessions</th></tr>` +
      rows.map((r) => `<tr class="clickable" data-pair="${esc(r.p)}|${esc(r.q)}"><td>${esc(r.p)}↔${esc(r.q)}</td><td>${r.best}</td><td>${r.last.n} <span class="muted small">${new Date(r.last.t).toLocaleDateString()}</span></td><td>${r.count}</td></tr>`).join("")
    : `<tr><td class="muted">Nothing yet — do your first minute!</td></tr>`;
}
$("#ch-table").addEventListener("click", (e) => {
  const p = e.target.closest("tr")?.dataset.pair;
  if (!p) return;
  const [a, b] = p.split("|");
  $("#pair-a").value = a;
  $("#pair-b").value = b;
  onPairChange();
});

// ===== Practice: routine =====
const rt = { running: false, idx: 0, segEnd: 0, last: 0, timer: null, wake: null };
const freeT = { running: false, start: 0, last: 0, timer: null };
function practiceTimerRunning() { return rt.running || freeT.running; }

function renderRoutineList() {
  $("#routine-list").innerHTML = state.routine.map((r, i) => `
    <li class="${rt.running && rt.idx === i ? "current" : ""}">
      <input type="text" value="${esc(r.name)}" data-ri="${i}" data-f="name"/>
      <input type="number" min="1" max="60" value="${r.min}" data-ri="${i}" data-f="min"/> min
      <button class="btn" data-up="${i}" title="Move up">↑</button>
      <button class="btn" data-del="${i}" title="Remove">✕</button>
    </li>`).join("");
  const total = state.routine.reduce((s, r) => s + r.min, 0);
  if (!rt.running) {
    $("#r-current").textContent = "Ready";
    $("#r-clock").textContent = fmt(total * 60);
    $("#r-next").textContent = `${state.routine.length} steps · ${total} min · first: ${state.routine[0]?.name || "—"}`;
  }
}
$("#routine-list").addEventListener("change", (e) => {
  const i = e.target.dataset.ri;
  if (i === undefined) return;
  if (e.target.dataset.f === "name") state.routine[i].name = e.target.value.trim() || "Step";
  else state.routine[i].min = Math.max(1, Math.min(60, Math.round(+e.target.value || 1)));
  save(); renderRoutineList();
});
$("#routine-list").addEventListener("click", (e) => {
  const up = e.target.dataset.up, del = e.target.dataset.del;
  if (up !== undefined && +up > 0) {
    const r = state.routine;
    [r[up - 1], r[up]] = [r[up], r[up - 1]];
  } else if (del !== undefined && state.routine.length > 1) {
    state.routine.splice(+del, 1);
  } else return;
  save(); renderRoutineList();
});
$("#r-add").addEventListener("click", () => { state.routine.push({ name: "New step", min: 5 }); save(); renderRoutineList(); });
$("#r-reset").addEventListener("click", () => { state.routine = DEFAULT_ROUTINE.map((r) => ({ ...r })); save(); renderRoutineList(); });

async function keepAwake(on) {
  try {
    if (on && "wakeLock" in navigator) rt.wake = await navigator.wakeLock.request("screen");
    else if (!on && rt.wake) { await rt.wake.release(); rt.wake = null; }
  } catch (e) {}
}
function startSegment(i) {
  rt.idx = i;
  rt.segEnd = performance.now() + state.routine[i].min * 60000;
  $("#r-current").textContent = `${i + 1}/${state.routine.length} · ${state.routine[i].name}`;
  const nxt = state.routine[i + 1];
  $("#r-next").textContent = nxt ? `Next: ${nxt.name} (${nxt.min} min)` : "Last step!";
  renderRoutineList();
}
$("#r-start").addEventListener("click", () => {
  if (rt.running) return;
  if (freeT.running) $("#free-btn").click();
  audioCtx();
  rt.running = true;
  rt.last = performance.now();
  startSegment(0);
  chime();
  keepAwake(true);
  $("#r-start").classList.add("hidden");
  $("#r-skip").classList.remove("hidden");
  $("#r-stop").classList.remove("hidden");
  rt.timer = setInterval(routineTick, 250);
});
function routineTick() {
  const now = performance.now();
  addPractice((now - rt.last) / 1000);
  rt.last = now;
  const left = (rt.segEnd - now) / 1000;
  $("#r-clock").textContent = fmt(Math.ceil(left));
  if (left <= 0) nextSegment();
}
function nextSegment() {
  if (rt.idx + 1 < state.routine.length) { chime(); startSegment(rt.idx + 1); }
  else { chime(); setTimeout(chime, 700); stopRoutine(true); }
}
function stopRoutine(done = false) {
  clearInterval(rt.timer);
  rt.running = false;
  keepAwake(false);
  save();
  renderStats();
  $("#r-start").classList.remove("hidden");
  $("#r-skip").classList.add("hidden");
  $("#r-stop").classList.add("hidden");
  renderRoutineList();
  if (done) { $("#r-current").textContent = "🎉 Routine done!"; $("#r-next").textContent = "Nice work. See you tomorrow."; }
  renderCalendar();
}
$("#r-skip").addEventListener("click", nextSegment);
$("#r-stop").addEventListener("click", () => stopRoutine(false));

// ===== Practice: free stopwatch =====
$("#free-btn").addEventListener("click", () => {
  if (freeT.running) {
    clearInterval(freeT.timer);
    freeT.running = false;
    keepAwake(false);
    save(); renderStats(); renderCalendar();
    $("#free-btn").textContent = "Start";
    $("#free-btn").classList.add("primary");
    return;
  }
  if (rt.running) return;
  freeT.running = true;
  freeT.start = freeT.last = performance.now();
  keepAwake(true);
  $("#free-btn").textContent = "Stop";
  $("#free-btn").classList.remove("primary");
  freeT.timer = setInterval(() => {
    const now = performance.now();
    addPractice((now - freeT.last) / 1000);
    freeT.last = now;
    $("#free-clock").textContent = fmt((now - freeT.start) / 1000);
  }, 250);
});

// ===== Metronome =====
function setBpm(v) {
  v = Math.max(40, Math.min(200, Math.round(v)));
  Metronome.bpm = state.bpm = v;
  $("#bpm").value = v;
  $("#bpm-val").textContent = v;
  save();
}
$("#bpm").addEventListener("input", (e) => setBpm(+e.target.value));
$$("[data-bpm]").forEach((b) => b.addEventListener("click", () => setBpm(Metronome.bpm + +b.dataset.bpm)));
$("#metro-btn").addEventListener("click", () => {
  if (Metronome.running) {
    Metronome.stop();
    $("#metro-btn").textContent = "Start";
    $("#metro-btn").classList.add("primary");
    $$("#metro-dots i").forEach((d) => d.classList.remove("on"));
  } else {
    Metronome.start();
    $("#metro-btn").textContent = "Stop";
    $("#metro-btn").classList.remove("primary");
  }
});
Metronome.onBeat = (beat) => $$("#metro-dots i").forEach((d, i) => d.classList.toggle("on", i === beat));

// ===== Calendar =====
function renderCalendar() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - 28 - ((start.getDay() + 6) % 7)); // Monday, 4 weeks back
  let html = ["M", "T", "W", "T", "F", "S", "S"].map((d) => `<div class="dow">${d}</div>`).join("");
  for (let i = 0; i < 35; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const k = dayKey(d);
    const mins = (state.practice[k] || 0) / 60;
    const a = mins ? Math.min(1, 0.2 + mins / 30) : 0;
    const bg = a ? `background: rgba(240,166,64,${a.toFixed(2)}); color:#1b1714;` : "";
    const cls = d.getTime() === today.getTime() ? "today" : d > today ? "future" : "";
    html += `<div class="day ${cls}" style="${bg}" title="${k}: ${Math.round(mins)} min">${d.getDate()}</div>`;
  }
  $("#calendar").innerHTML = html;
}

// ===== Init =====
function renderAll() {
  renderStats();
  renderChecklist();
  renderStringBtns();
  renderChords();
  renderPairSelects();
  onPairChange();
  renderRoutineList();
  renderCalendar();
  setBpm(state.bpm || 70);
}
renderAll();
window.addEventListener("beforeunload", save);
