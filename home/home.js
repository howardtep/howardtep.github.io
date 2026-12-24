(() => {
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // ---------- hero: the real Evening Walk page, minus its sliders ----------
  // The still image behind it stays if motion is reduced or the page can't load.
  if (!calm) {
    const f = document.createElement("iframe");
    f.title = "Animated couple walking through a Japanese street at night";
    f.tabIndex = -1;
    f.onload = () => {
      const d = f.contentDocument, w = f.contentWindow;
      if (!d || !d.getElementById("panel")) return;
      const s = d.createElement("style");
      // The scene stands the couple just above this panel, so shrink it rather than remove it.
      s.textContent = "form{visibility:hidden;bottom:0!important;height:64px;padding:0!important;overflow:hidden}";
      d.head.append(s);
      // Stop drawing while the hero is scrolled out of view.
      const raf = w.requestAnimationFrame.bind(w);
      let on = true, held = null;
      w.requestAnimationFrame = (cb) => on ? raf(cb) : (held = cb, 0);
      new IntersectionObserver(([e]) => {
        on = e.isIntersecting;
        if (on && held) { const cb = held; held = null; raf(cb); }
      }).observe($("scene"));
      f.classList.add("ready");
    };
    f.src = "/walking-couple/";
    $("scene").append(f);
  }

  // ---------- bosses ----------
  const BOSSES = ["Lucid", "Will", "Lotus", "Damien", "Guardian Angel Slime", "Black Mage", "Kaling",
    "Cygnus", "Pink Bean", "Verus Hilla", "Baldrix", "Princess No", "Zakum", "Limbo",
    "Papulatus", "Von Leon", "Jupiter", "Darknell", "Hilla", "Kalos the Guardian", "Magnus"];
  for (const name of BOSSES) {
    const b = document.createElement("button");
    b.type = "button"; b.title = name;
    b.setAttribute("aria-label", name); b.setAttribute("aria-pressed", "false");
    b.innerHTML = `<img src="/boss-tracker/bosses/${name.toLowerCase().replace(/ /g, "-")}.webp" width="66" height="66" alt="">
      <svg viewBox="0 0 24 24" fill="none" stroke="#ffcf8a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>`;
    b.onclick = () => {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
      const all = [...$("bosses").children].filter((x) => x.offsetParent);
      const n = all.filter((x) => x.getAttribute("aria-pressed") === "true").length;
      $("cleared").textContent = n === all.length ? "All cleared. See you Thursday!" : `${n} of ${all.length} cleared`;
    };
    $("bosses").append(b);
  }
  // Weekly reset: Thursday 00:00 UTC
  const tick = () => {
    const now = new Date();
    const days = (4 - now.getUTCDay() + 7) % 7 || 7;
    const m = Math.ceil((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days) - now) / 60000);
    $("reset").textContent = `Weekly reset in ${Math.floor(m / 1440)}d ${Math.floor(m / 60) % 24}h ${m % 60}m`;
  };
  tick(); setInterval(tick, 10000);

  // ---------- who's that Pokémon ----------
  const pool = POKEMON.filter((p) => p[2] <= 3);   // Kanto to Hoenn
  const norm = (s) => s.normalize("NFD").toLowerCase().replace(/♀/g, "f").replace(/♂/g, "m").replace(/[^a-z0-9]/g, "");
  const mon = $("mon"), form = $("guess"), box = $("name");
  let cur, done, streak = 0;
  function next(focus) {
    cur = pick(pool.filter((p) => p !== cur)); done = false;
    form.classList.remove("done"); mon.classList.remove("shown");
    mon.alt = "Silhouette of a mystery Pokémon";
    mon.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${cur[0]}.png`;
    $("go").textContent = "Guess"; box.value = "";
    $("say").textContent = streak ? `Streak: ${streak}` : "";
    if (focus) box.focus({ preventScroll: true });
  }
  function reveal(text) {
    done = true; mon.classList.add("shown"); mon.alt = cur[1]; form.classList.add("done");
    $("go").textContent = "Next Pokémon"; $("say").textContent = text;
    $("go").focus({ preventScroll: true });
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (done) return next(true);
    const g = norm(box.value), a = norm(cur[1]);
    if (!g) return box.focus();
    if (g === a || (g === "nidoran" && a.startsWith("nidoran"))) { streak++; return reveal(`Yes, it's ${cur[1]}!`); }
    $("say").textContent = "Not that one. Try again."; box.select();
    form.classList.remove("no"); void form.offsetWidth; form.classList.add("no");
  };
  $("skip").onclick = () => { streak = 0; reveal(`It was ${cur[1]}.`); };
  mon.onerror = () => { $("say").textContent = "The picture didn't load. Give up to see the name."; };
  next();

  // ---------- guitar ----------
  const OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63];
  const neck = $("neck"), X = (i) => 10 + 36 * i;
  let chord;
  function draw() {
    let s = "";
    for (let i = 0; i < 5; i++) s += `<path d="M10 ${30 + 42 * i}h180" stroke="#6a6ba3" stroke-width="${i ? 3 : 9}" stroke-linecap="round"/>`;
    chord.frets.forEach((f, i) => {
      s += `<path class="string" d="M${X(i)} 30v168" stroke-width="${4.4 - i * .55}"${f < 0 ? ' opacity=".35"' : ""}/>`;
      if (f > 0) s += `<circle cx="${X(i)}" cy="${9 + 42 * f}" r="14" fill="#f0a9c4"/><text x="${X(i)}" y="${14.5 + 42 * f}" text-anchor="middle" font-size="16" font-weight="700" fill="#14153a">${chord.fingers[i]}</text>`;
      else s += f ? `<path d="M${X(i) - 6} 6l12 12m0-12l-12 12" stroke="#fbeec4" stroke-width="3" stroke-linecap="round"/>` : `<circle cx="${X(i)}" cy="12" r="6.5" fill="none" stroke="#fbeec4" stroke-width="3"/>`;
    });
    neck.innerHTML = s;
  }
  function play(i, when = 0) {
    const f = chord.frets[i];
    if (f < 0) return;
    pluck(OPEN[i] * 2 ** (f / 12), when, .25);
    const el = neck.querySelectorAll(".string")[i];
    setTimeout(() => { el.classList.remove("ring"); void el.getBoundingClientRect(); el.classList.add("ring"); }, when * 1000);
  }
  for (const name of ["D", "A", "E", "Em", "Am", "G", "C"]) {
    const c = CHORDS.find((x) => x.name === name), b = document.createElement("button");
    b.type = "button"; b.textContent = name; b.setAttribute("aria-pressed", name === "D");
    if (name === "D") chord = c;
    b.onclick = () => {
      chord = c; draw();
      for (const o of $("chords").children) o.setAttribute("aria-pressed", o === b);
      let n = 0;
      c.frets.forEach((f, i) => { if (f >= 0) play(i, .045 * n++); });
    };
    $("chords").append(b);
  }
  draw();
  // Click a string, or drag across them to strum
  let lastX = null;
  const at = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(neck.getScreenCTM().inverse()).x;
  neck.onpointerdown = (e) => {
    lastX = at(e); neck.setPointerCapture(e.pointerId);
    const i = Math.round((lastX - 10) / 36);
    if (i >= 0 && i < 6 && Math.abs(lastX - X(i)) < 14) play(i);
  };
  neck.onpointermove = (e) => {
    if (lastX === null) return;
    const x = at(e), hit = [0, 1, 2, 3, 4, 5].filter((i) => (X(i) - lastX) * (X(i) - x) < 0);
    if (x < lastX) hit.reverse();
    hit.forEach((i, n) => play(i, n * .02));
    lastX = x;
  };
  neck.onpointerup = neck.onpointercancel = () => { lastX = null; };

  // ---------- live prices ----------
  const COINS = { BTC: "bitcoin", ETH: "ethereum", SOL: "solana" }, cache = {};
  let coin;
  function show(p) {
    const now = p[p.length - 1], pct = (now / p[0] - 1) * 100, lo = Math.min(...p), hi = Math.max(...p);
    $("usd").textContent = now.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: now < 1000 ? 2 : 0, minimumFractionDigits: now < 1000 ? 2 : 0 });
    $("change").textContent = `${pct < 0 ? "Down" : "Up"} ${Math.abs(pct).toFixed(1)}% in 7 days`;
    document.querySelector(".price").classList.toggle("down", pct < 0);
    const d = "M" + p.map((v, i) => `${(i / (p.length - 1) * 640).toFixed(1)} ${(180 - (v - lo) / (hi - lo || 1) * 165).toFixed(1)}`).join("L");
    document.querySelector("#chart .line").setAttribute("d", d);
    document.querySelector("#chart .fill").setAttribute("d", d + "V200H0Z");
  }
  async function load(sym) {
    coin = sym;
    for (const b of $("coins").children) b.setAttribute("aria-pressed", b.textContent === sym);
    if (cache[sym]) return show(cache[sym]);
    $("usd").textContent = "…"; $("change").textContent = "Loading price";
    try {
      const r = await fetch(`https://api.coingecko.com/api/v3/coins/${COINS[sym]}/market_chart?vs_currency=usd&days=7`);
      if (!r.ok) throw new Error(r.status);
      cache[sym] = (await r.json()).prices.map((x) => x[1]);
      if (coin === sym) show(cache[sym]);
    } catch {
      if (coin !== sym) return;
      $("usd").textContent = sym; $("change").textContent = "Price unavailable right now. Try again in a minute.";
      document.querySelectorAll("#chart path").forEach((x) => x.removeAttribute("d"));
    }
  }
  for (const sym in COINS) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = sym; b.onclick = () => load(sym);
    $("coins").append(b);
  }
  load("BTC");
})();
