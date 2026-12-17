// ============================================================
//  EDIT THIS FILE to set up the quiz.
// ============================================================
//
// Each question:
//   game      which game it is about (not shown). Games are mixed together, but
//             each game's questions are asked in the order they appear here,
//             so list them from easiest to hardest
//   image     path to a picture in the images/ folder, or "" for none
//   audio     path to a short music clip in the audio/ folder (mp3), e.g.
//             "audio/town.mp3". Shows a play button; it loops until Next.
//   silhouette  true = show the picture as a black shadow until answered
//               (needs a transparent-background PNG)
//   question  the question text
//   choices   2–4 options (they're shuffled every time). A choice can also
//             have a picture: { text: "Iron Pickaxe", image: "images/iron-pickaxe.png" }
//   answer    the correct option's text, spelled exactly like it is in choices.
//             For more than one correct answer use a list: ["Option A", "Option B"]
//   last      true = always asked last instead of shuffled in
//   finale    true = only asked once every other question has been answered right
//   group     questions with the same group name are asked back to back, in the
//             order they appear here
//   series    questions with the same series name are never asked back to back
//   popup     a list of lines that pop up one at a time in place of the question
//             text; the choices appear after the last line. A line written as
//             { text: "...", big: true } shows up big, then shrinks into place
//   correctText  message shown for a right answer instead of "Correct! 🎉". For a
//             different message per answer: { "Option A": "...", "Option B": "..." }
//
// After you finish editing questions, open make-prize.html to lock the
// gift code. If you change any answer later, lock the code again.

const QUIZ = {
  friendName: "Pauline",
  intro:
    "25 questions for your 25th birthday. Answer all questions correctly to unlock your present.",
  successMessage: "You did it, Happy birthday!",

  // Paste the output of make-prize.html here. Leave null until then.
  //prize: null,
  prize: {
    salt: "f4xJZZ6vi8SYoVofrkK4mA==",
    iv: "Jgi6BZrWdZPJAxUz",
    data: "QnesrZ7mWszO4vmwSp1Z0MUA31x+v3V9ksqjo2bAkfn+F8NtcFAxmOVcnw1pjUoaLqdCcH7h08cuhAFuyr843ULqHKEZWOBsWKgzAwEUURyV+kpmBw4YuguExDwJbfA=",
  },
  // Locked with the answers too, so it also needs redoing if they change.
  notify: {
    salt: "dqniN11uuArXpXWhRSNzDw==",
    iv: "Pte1/b0cH/9jcGqS",
    data: "o2Mtq47HJoN1TkH8031bCSLD4pdGRuzB3mGgWDygeO6JQxBPFG8Qpr3EQMi9LpKvLsC4bh6Z/DU5Myxu7e0txGk6ofC7TOyxK/30IJhoRsrWpgzwdm2ayBtf9EQOuXZ3UDau9hoA2upWh4a5X1CLDnmjoU4c6l5jF/jvXE/NPOcWFQVrtSynUIoaix5QaaiKyEca",
  },
  questions: [
    // ---------- Minecraft (easiest to hardest) ----------
    {
      game: "Minecraft",
      image: "images/diamond-ore.png",
      question: "What's the weakest pickaxe that can mine diamonds?",
      choices: [
        { text: "Wooden Pickaxe", image: "images/wooden-pickaxe.png" },
        { text: "Stone Pickaxe", image: "images/stone-pickaxe.png" },
        { text: "Iron Pickaxe", image: "images/iron-pickaxe.png" },
        { text: "Golden Pickaxe", image: "images/golden-pickaxe.png" },
      ],
      answer: "Iron Pickaxe",
    },
    {
      game: "Minecraft",
      image: "images/Obsidian.webp",
      question:
        "What's the minimum number of obsidian blocks needed to build a Nether portal?",
      choices: ["10", "12", "14", "8"],
      answer: "10",
    },
    {
      game: "Minecraft",
      image: "images/wither-skull.png",
      question:
        "How many Wither Skeleton skulls do you need to summon the Wither?",
      choices: ["1", "2", "3", "4"],
      answer: "3",
    },
    {
      game: "Minecraft",
      image: "images/minecraft-cake.png",
      question: "How many slices can you eat from a Minecraft cake?",
      choices: ["4", "6", "7", "9"],
      answer: "7",
    },
    // ---------- Pokemon (easiest to hardest) ----------
    {
      game: "Pokemon",
      image: "images/132.png",
      series: "whos-that",
      silhouette: true,
      question: "Who's that Pokemon?",
      choices: ["Ditto", "Jigglypuff", "Gulpin", "Grimer"],
      answer: "Ditto",
    },
    {
      game: "Pokemon",
      image: "images/82.png",
      series: "whos-that",
      question: "Who's that Pokemon?",
      choices: ["Magnemite", "Magneton", "Magnezone", "Klang"],
      answer: "Magneton",
    },
    {
      game: "Pokemon",
      image: "images/36.png",
      series: "whos-that",
      silhouette: true,
      question: "Who's that Pokemon?",
      choices: ["Clefable", "Clefairy", "Chansey", "Wigglytuff"],
      answer: "Clefable",
    },
    {
      game: "Pokemon",
      image: "images/94.png",
      question: "What is Gengar's typing?",
      choices: ["Ghost/Dark", "Ghost/Poison", "Poison/Dark", "Ghost/Psychic"],
      answer: "Ghost/Poison",
    },
    {
      game: "Pokemon",
      image: "images/133.png",
      question: "How many different Pokemon can Eevee evolve into?",
      choices: ["6", "7", "8", "9"],
      answer: "8",
    },
    // ---------- League of Legends (easiest to hardest) ----------
    {
      group: "lux",
      game: "League of Legends",
      image: "images/final-spark.png?v=2",
      question: "Which Lux ability is this?",
      choices: [
        "Final Spark",
        "Light Binding",
        "Prismatic Barrier",
        "Lucent Singularity",
      ],
      answer: "Final Spark",
    },
    {
      group: "lux",
      game: "League of Legends",
      image: "images/elementalist-lux.jpg",
      question: "How many forms does Elementalist Lux have?",
      choices: ["5", "8", "10", "12"],
      answer: "10",
    },
    {
      game: "League of Legends",
      image: "images/stormsurge.png?v=2",
      question: "Which League item is this?",
      choices: ["Stormsurge", "Luden's Echo", "Horizon Focus", "Shadowflame"],
      answer: "Stormsurge",
    },
    // ---------- Hunter x Hunter (easiest to hardest) ----------
    {
      game: "Hunter x Hunter",
      image: "images/Hunter-X-Hunter-Gon.avif",
      question: "What was Gon's Hunter Exam number?",
      choices: ["405", "99", "44", "404"],
      answer: "405",
    },
    {
      game: "Hunter x Hunter",
      image: "images/killua-fork.jpg",
      question: "What is Killua's favorite snack?",
      choices: ["Chocorobot", "Pocky", "Choco Pie", "Hi-Chew"],
      answer: "Chocorobot",
    },
    // ---------- Maplestory (easiest to hardest) ----------
    {
      game: "Maplestory",
      image: "images/holy-symbol.png",
      question: "Which skill is this?",
      choices: ["Holy Symbol", "Sharp Eyes", "Speed Infusion", "Combat Orders"],
      answer: "Holy Symbol",
    },
    {
      game: "Maplestory",
      image: "",
      audio: "audio/Ereve-Queens-Garden.mp3",
      series: "music",
      question: "Which town is this music from?",
      choices: ["Ereve", "Evre", "Mu Lung", "Edelstein"],
      answer: "Ereve",
    },
    {
      game: "Maplestory",
      image: "images/will-stomp.gif",
      question: "What do you do in this pattern in Will Phase 3?",
      choices: ["Move", "Stand Still", "Jump", "Duck"],
      answer: "Stand Still",
    },
    {
      game: "Maplestory",
      image: "",
      audio: "audio/El-Nath-Snowy-Village.mp3",
      series: "music",
      question: "Which town is this music from?",
      choices: ["El Nath", "Rien", "Orbis", "Herb Town"],
      answer: "El Nath",
    },
    {
      game: "Maplestory",
      image: "images/sol-hecate.png",
      question: "What skill is this?",
      choices: ["Sol Hecate", "Sol Janus", "Sol Erda", "Erda Shower"],
      answer: "Sol Hecate",
    },
    {
      game: "Maplestory",
      image: "",
      audio: "audio/Temple-of-Time.mp3",
      series: "music",
      question: "Which area is this music from?",
      choices: ["Temple of Time", "Leafre", "Pantheon", "Arcana"],
      answer: "Temple of Time",
    },
    {
      game: "Maplestory",
      image: "images/summon-dragon.gif",
      question: "What happens when Lucid blows her flute?",
      choices: [
        "She summons a dragon",
        "She summons golems",
        "She heals herself",
        "She stuns everyone",
      ],
      answer: "She summons a dragon",
    },
    {
      game: "Maplestory",
      image: "images/kaling.png",
      series: "monsters",
      question: "Who's that boss?",
      choices: ["Kaling", "Princess No", "Seren", "Lucid"],
      answer: "Kaling",
    },
    {
      game: "Maplestory",
      image: "",
      audio: "audio/Gold-Beach.mp3",
      series: "music",
      question: "Which area is this music from?",
      choices: [
        "Gold Beach",
        "Florina Beach",
        "Riena Strait",
        "Ellinel Fairy Academy",
      ],
      answer: "Gold Beach",
    },
    // ---------- Ending ----------
    {
      // Asked right before the final question. Both answers count as right.
      // "Me" = Pauline (the one answering), "You" = Howard.
      last: true,
      game: "Bonus Round",
      image: "",
      question: "Who's the better gamer?",
      choices: ["Me", "You"],
      answer: ["Me", "You"],
      correctText: {
        You: "Correct! 🎉",
        Me: "Correct, but only today 😌",
      },
      tell: { Me: "Pauline", You: "Howard" },
    },
    {
      // Inside joke: always the final question, and either real answer counts.
      last: true,
      correctText: "You finished!!",
      game: "Final Round",
      image: "",
      finale: true,
      popup: [
        { text: "Final question", big: true },
        { text: "Would you rather have...", big: true },
        { text: "a million dollars", big: true },
        { text: "OR", big: true },
        { text: "a thousand dollars a week?", big: true },
      ],
      question:
        "Would you rather have a million dollars or a thousand dollars a week?",
      choices: ["A million dollars", "A thousand dollars a week"],
      answer: ["A million dollars", "A thousand dollars a week"],
    },
  ],
};
