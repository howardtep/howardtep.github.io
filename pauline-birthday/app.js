(() => {
  const $ = (id) => document.getElementById(id);
  const questions = QUIZ.questions;

  let order = [];   // shuffled question indexes for this round
  let pos = 0;      // position in order
  let picks = {};   // question index -> chosen text (kept across rounds)
  let round = 1;    // 1 = full quiz, 2+ = retrying missed questions

  // A choice is either "text" or { text: "...", image: "images/..." }.
  const choiceText = (c) => (typeof c === "string" ? c : c.text);

  const isCorrect = (q, text) => PrizeLock.accepted(q).includes(text);
  // The question marked `finale: true` is only asked once all others are right.
  const finale = questions.findIndex((q) => q.finale);
  // Questions still to get right, not counting the finale.
  const missed = () => questions.map((_, i) => i).filter((i) => i !== finale && !isCorrect(questions[i], picks[i]));
  const finaleIsNext = () => finale >= 0 && !(finale in picks) && missed().length === 0;

  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const show = (id) => {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    window.scrollTo(0, 0);
  };

  // ---- Setup checks ------------------------------------------------------
  function setupProblems() {
    const problems = [];
    if (!questions.length) problems.push("questions.js has no questions.");
    questions.forEach((q, i) => {
      const texts = q.choices.map(choiceText);
      PrizeLock.accepted(q).forEach((a) => {
        if (!texts.includes(a)) problems.push(`Question ${i + 1}: answer "${a}" isn't one of its choices.`);
      });
    });
    if (!QUIZ.prize) problems.push("No prize locked yet. Open make-prize.html to add the gift code.");
    return problems;
  }

  // ---- Start -------------------------------------------------------------
  $("friend-name").textContent = QUIZ.friendName;
  $("intro").textContent = QUIZ.intro;

  const problems = setupProblems();
  if (problems.length) {
    const el = $("setup-error");
    el.hidden = false;
    el.textContent = "Setup: " + problems.join(" ");
  }

  // TESTING ONLY: true = Start shows just the questions listed in TEST_SHOW (any
  // part of the question's text), with the others counted as correct.
  // TEST_MODE must be false before publishing.
  const TEST_MODE = false;
  const TEST_SHOW = ["League item", "Minecraft cake", "million dollars"];

  function startQuiz() {
    picks = {};
    round = 1;
    if (TEST_MODE) {
      const shown = questions.map((_, i) => i).filter((i) => TEST_SHOW.some((t) => questions[i].question.includes(t)));
      questions.forEach((q, i) => { if (!shown.includes(i)) picks[i] = PrizeLock.accepted(q)[0]; });
      startRound(shown);
      return;
    }
    startRound(questions.map((_, i) => i));
  }

  // Ask only the questions that are still wrong, in a new random order.
  function retryMissed() {
    const todo = missed();
    todo.forEach((i) => delete picks[i]);
    round++;
    startRound(todo);
  }

  function startRound(indexes) {
    indexes = indexes.filter((i) => i !== finale); // added by next() when earned
    // Shuffle, but keep questions marked `last: true` at the end.
    const pinned = indexes.filter((i) => questions[i].last);
    // Questions sharing a `group` move as one block, in questions.js order.
    const blocks = new Map();
    indexes.filter((i) => !questions[i].last).forEach((i) => {
      const key = questions[i].group || i;
      blocks.set(key, [...(blocks.get(key) || []), i]);
    });
    // Mix the games, but keep each game's own questions in questions.js order
    // (easiest to hardest): a game's blocks fill its shuffled slots in order.
    const game = (block) => questions[block[0]].game;
    const mixGames = (list) => {
      const queues = {};
      list.forEach((b) => (queues[game(b)] ||= []).push(b));
      return shuffle(list).map((b) => queues[game(b)].shift());
    };
    // Questions sharing a `series` must not land back to back. Reshuffle until
    // they don't. (Not always possible, e.g. a retry round with only the songs
    // left, so give up after a few tries.)
    const series = (qi) => questions[qi].series;
    const seriesTouch = (list) => list.some((qi, k) => k > 0 && series(qi) && series(qi) === series(list[k - 1]));
    let tries = 0;
    do {
      order = [...mixGames([...blocks.values()]).flat(), ...pinned];
    } while (seriesTouch(order) && ++tries < 200);
    pos = 0;
    stopConfetti();
    show("question");
    renderQuestion();
  }

  // ---- Question ----------------------------------------------------------
  // Question text can include small pictures: "mine diamonds {images/diamond.png}?"
  // Each picture is kept on the same line as the word before it and the
  // punctuation after it, so a "?" never wraps onto a line by itself.
  function renderQuestionText(el, text) {
    el.textContent = "";
    let last = 0;
    for (const m of text.matchAll(/(\S*)\{([^}]+)\}(\S*)/g)) {
      el.append(document.createTextNode(text.slice(last, m.index)));
      const group = document.createElement("span");
      group.className = "nowrap";
      const icon = document.createElement("img");
      icon.className = "inline-icon";
      icon.src = m[2];
      icon.alt = "";
      group.append(document.createTextNode(m[1]), icon, document.createTextNode(m[3]));
      el.append(group);
      last = m.index + m[0].length;
    }
    el.append(document.createTextNode(text.slice(last)));
  }

  // Lines that appear one after another (see .pop-line in style.css). A line is
  // "text", or { text, big: true } to show up big and then shrink into place.
  // Returns how many seconds until every line is in.
  const POPUP_STEP = 1;   // seconds a normal line gets
  const POPUP_BIG = 2;    // seconds a big line gets
  const POPUP_MAX = 6;    // how many times bigger a big line can get
  function renderPopup(el, lines) {
    el.textContent = "";
    const room = document.documentElement.clientWidth - 24;
    let time = 0.2;
    lines.forEach((line) => {
      // Compare with true: plain strings have an old built-in .big() method.
      const big = line.big === true;
      const row = document.createElement("span");
      row.className = "pop-line";
      row.textContent = line.text || line;
      row.style.animationDelay = `${time}s`;
      el.append(row);
      if (big) {
        // As big as fits across the window (it can spill out of the card), and
        // in the middle of the screen, but always below the earlier lines.
        const box = row.getBoundingClientRect();
        const toMiddle = innerHeight / 2 - (box.top + box.height / 2);
        row.style.setProperty("--big", Math.min(POPUP_MAX, room / row.offsetWidth).toFixed(2));
        row.style.setProperty("--shift", `${Math.max(130, Math.round(toMiddle))}px`);
        row.classList.add("big");
      }
      time += big ? POPUP_BIG : POPUP_STEP;
    });
    return time;
  }

  function renderQuestion() {
    const qi = order[pos];
    const q = questions[qi];

    // The first round and the finale count out of all questions; a retry round
    // counts only the ones being retried.
    const retrying = round > 1 && qi !== finale;
    const num = qi === finale ? questions.length : pos + 1;
    const total = retrying ? order.length : questions.length;
    $("round-label").textContent = retrying ? "Retry round · " : "";
    $("q-num").textContent = num;
    $("q-total").textContent = total;
    $("progress-bar").style.width = `${((num - 1) / total) * 100}%`;
    let popupTime = 0;
    if (q.popup) popupTime = renderPopup($("q-text"), q.popup);
    else renderQuestionText($("q-text"), q.question);
    // With popup text, the choices stay hidden until the last line is in.
    $("choices").classList.toggle("pop-line", !!q.popup);
    $("choices").style.animationDelay = q.popup ? `${popupTime}s` : "";

    const img = $("q-image");
    img.hidden = !q.image;
    img.classList.remove("pixel");
    img.classList.toggle("silhouette", !!q.silhouette);
    img.onload = () => img.classList.toggle("pixel", img.naturalWidth <= 128);
    if (q.image) {
      img.src = q.image;
      img.alt = q.game ? `${q.game} picture` : "Question picture";
    } else {
      img.removeAttribute("src");
    }

    setupAudio(q.audio);

    const box = $("choices");
    box.innerHTML = "";
    shuffle(q.choices).forEach((choice) => {
      const text = choiceText(choice);
      const b = document.createElement("button");
      b.className = "choice";
      if (choice.image) {
        const icon = document.createElement("img");
        icon.className = "choice-icon";
        icon.src = choice.image;
        icon.alt = "";
        b.classList.add("has-icon");
        b.append(icon, document.createTextNode(text));
      } else {
        b.textContent = text;
      }
      b.addEventListener("click", () => choose(qi, text, b));
      box.appendChild(b);
    });

    $("feedback").innerHTML = "&nbsp;";
    $("feedback").className = "feedback";
    $("next-btn").hidden = true;
  }

  function choose(qi, choice, button) {
    if (qi in picks) return;
    picks[qi] = choice;
    const q = questions[qi];
    const right = isCorrect(q, choice);

    // A wrong pick doesn't reveal the right answer (or the silhouette),
    // so the retry round is a real second guess.
    document.querySelectorAll(".choice").forEach((b) => (b.disabled = true));
    if (right) {
      button.classList.add("correct");
      $("q-image").classList.remove("silhouette"); // reveal in full colour
    } else {
      button.classList.add("wrong");
    }

    // correctText is one message, or { "answer": "message" }.
    const custom = typeof q.correctText === "object" ? q.correctText[choice] : q.correctText;
    const fb = $("feedback");
    fb.textContent = right ? custom || "Correct! 🎉" : "Wrong! Try again later";
    fb.className = "feedback " + (right ? "good" : "bad");

    const last = pos === order.length - 1 && !finaleIsNext();
    $("next-btn").textContent = last ? "See results" : "Next →";
    $("next-btn").hidden = false;
    $("next-btn").focus();
  }

  function next() {
    if (pos === order.length - 1 && finaleIsNext()) order.push(finale);
    if (pos < order.length - 1) {
      pos++;
      renderQuestion();
    } else {
      showResult();
    }
  }

  // ---- Audio (e.g. "guess the town from its music") -----------------------
  const audio = $("audio-el");

  function setAudioState(playing) {
    $("q-audio").classList.toggle("playing", playing);
    $("audio-label").textContent = playing ? "Playing… ⏸" : "▶ Play music";
  }

  function stopAudio() {
    audio.pause();
    setAudioState(false);
  }

  function setupAudio(src) {
    stopAudio();
    $("q-audio").hidden = !src;
    if (!src) {
      audio.removeAttribute("src");
      return;
    }
    audio.src = src;
    audio.volume = 0.7;
    // Waits for her to press "Play music".
  }

  $("audio-btn").addEventListener("click", () => {
    if (audio.paused) audio.play().then(() => setAudioState(true)).catch(() => {});
    else stopAudio();
  });

  // ---- Result ------------------------------------------------------------
  async function showResult() {
    stopAudio();
    $("progress-bar").style.width = "100%";
    const correct = questions.filter((q, i) => isCorrect(q, picks[i])).length;
    const total = questions.length;
    const perfect = correct === total;

    $("result-score").textContent = `${correct} / ${total}`;
    $("gift-area").hidden = true;
    $("prize").hidden = true;
    $("gift-btn").disabled = false;
    $("gift-btn").classList.remove("opened");
    $("gift-hint").hidden = false;
    $("retry-btn").hidden = perfect;
    show("result");

    if (!perfect) {
      const left = missed().length;
      $("result-title").textContent = left === 1 ? "So close!" : "Nice try!";
      $("result-text").textContent = `Get the last ${left === 1 ? "one" : left} correct to unlock ${finale >= 0 ? "the final question" : "your present"}`;
      $("retry-btn").textContent = `Retry missed (${left})`;
      return;
    }

    $("result-title").textContent = "PERFECT! 🏆";
    $("result-text").textContent = QUIZ.successMessage;
    startConfetti();
    $("gift-area").hidden = false;
    sendFinalAnswer();
  }

  // Posts the answers to the `last: true` questions to Howard's Discord, once per
  // visit. A question's `tell` can reword an answer for that message. The address
  // is locked with the answers, like the prize (see `notify`).
  let sent = false;
  async function sendFinalAnswer() {
    if (sent || TEST_MODE || !QUIZ.notify || finale < 0) return;
    sent = true;
    try {
      const target = await PrizeLock.unlock(PrizeLock.answerKeyFor(questions, picks), QUIZ.notify);
      if (!target) return;
      const lines = questions.flatMap((q, i) => (q.last ? [`${q.question}\n**${q.tell?.[picks[i]] || picks[i]}**`] : []));
      await fetch(target.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: `🎂 ${QUIZ.friendName} finished the quiz!\n\n${lines.join("\n\n")}`,
          allowed_mentions: { parse: [] },
        }),
        keepalive: true, // still sends if the page is closed right away
      });
    } catch {} // the quiz carries on either way
  }

  // Plays when the gift opens.
  const partySound = new Audio("audio/Party-Horn-Sound-Effect.mp3");
  partySound.preload = "auto";
  partySound.volume = 0.5; // 1 = full volume

  async function openGift() {
    const btn = $("gift-btn");
    btn.disabled = true;
    btn.classList.add("opened");
    $("gift-hint").textContent = "Unwrapping…";

    const payload = QUIZ.prize
      ? await PrizeLock.unlock(PrizeLock.answerKeyFor(questions, picks), QUIZ.prize)
      : null;

    $("gift-hint").hidden = true;
    $("prize").hidden = false;
    if (payload) {
      $("prize-code").textContent = payload.code;
      $("prize-message").textContent = payload.message || "";
      $("copy-btn").hidden = false;
      $("redeem-btn").hidden = false;
    } else {
      $("prize-code").textContent = "🔒 locked";
      $("prize-message").textContent =
        "The gift code wasn't set up for these answers. Ask the quiz maker to re-run make-prize.html.";
      $("copy-btn").hidden = true;
      $("redeem-btn").hidden = true;
    }
    burst();
    if (payload) partySound.play().catch(() => {}); // no sound is fine
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText($("prize-code").textContent);
      $("copy-btn").textContent = "Copied!";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("prize-code"));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      $("copy-btn").textContent = "Selected – press copy";
    }
    setTimeout(() => ($("copy-btn").textContent = "Copy code"), 2000);
  }

  // ---- Confetti ----------------------------------------------------------
  const canvas = $("confetti");
  const ctx = canvas.getContext("2d");
  const colors = ["#ff4d8d", "#ffd23f", "#3ee6c1", "#7c5cff", "#ff8a3d", "#ffffff"];
  let pieces = [];
  let running = false;
  let spawning = false;

  const resize = () => {
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
  };
  addEventListener("resize", resize);
  resize();

  const piece = (x, y, burstMode) => ({
    x, y,
    vx: (Math.random() - 0.5) * (burstMode ? 14 : 2),
    vy: burstMode ? -Math.random() * 14 - 4 : Math.random() * 2 + 1,
    s: (Math.random() * 6 + 5) * devicePixelRatio,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    c: colors[(Math.random() * colors.length) | 0],
  });

  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (spawning && pieces.length < 250) {
      for (let i = 0; i < 3; i++) pieces.push(piece(Math.random() * canvas.width, -20, false));
    }
    pieces.forEach((p) => {
      p.vy += 0.15 * devicePixelRatio;
      p.vy = Math.min(p.vy, 5 * devicePixelRatio);
      p.vx *= 0.99;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    });
    pieces = pieces.filter((p) => p.y < canvas.height + 40);
    if (spawning || pieces.length) requestAnimationFrame(frame);
    else running = false;
  }

  function run() { if (!running) { running = true; requestAnimationFrame(frame); } }
  function startConfetti() { spawning = true; run(); setTimeout(() => (spawning = false), 6000); }
  function stopConfetti() { spawning = false; pieces = []; }
  function burst() {
    const r = $("gift-btn").getBoundingClientRect();
    const x = (r.left + r.width / 2) * devicePixelRatio;
    const y = (r.top + r.height / 2) * devicePixelRatio;
    for (let i = 0; i < 160; i++) pieces.push(piece(x, y, true));
    run();
  }

  // ---- Floating balloons --------------------------------------------------
  // When one leaves the top, send it up again somewhere else. They stay near
  // the sides, so they don't drift behind the text on wide screens.
  document.querySelectorAll(".decor .balloon").forEach((b) => {
    b.addEventListener("animationiteration", () => {
      const x = Math.random() * 34 + 2;
      b.style.left = `${Math.random() < 0.5 ? x : 100 - x}%`;
      b.style.color = colors[(Math.random() * (colors.length - 1)) | 0]; // not white
    });
  });

  // ---- Light background confetti -----------------------------------------
  // A few slow, faint pieces behind the quiz (the big burst is for winning).
  const CONFETTI_BITS = 16;
  for (let i = 0; i < CONFETTI_BITS; i++) {
    const bit = document.createElement("i");
    const seconds = 14 + Math.random() * 12;
    bit.className = "bit";
    bit.style.left = `${((i + Math.random()) / CONFETTI_BITS) * 100}%`;
    bit.style.background = colors[i % colors.length];
    bit.style.animationDuration = `${seconds}s`;
    bit.style.animationDelay = `${-Math.random() * seconds}s`; // already mid-fall
    $("decor").append(bit);
  }

  // ---- Wire up -----------------------------------------------------------
  $("start-btn").addEventListener("click", startQuiz);
  $("next-btn").addEventListener("click", next);
  $("retry-btn").addEventListener("click", retryMissed);
  $("gift-btn").addEventListener("click", openGift);
  $("copy-btn").addEventListener("click", copyCode);
})();
