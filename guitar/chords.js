// Chord shapes. Arrays go low E (6th string) -> high e (1st string).
// frets: -1 = don't play (X), 0 = open, n = fret number.
// fingers: 0 = none, 1 index, 2 middle, 3 ring, 4 pinky.
// Fingerings follow the common beginner (JustinGuitar-style) versions.
const CHORDS = [
  // Grade 1 — the first eight
  { name: "D",  group: "Grade 1", frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
  { name: "A",  group: "Grade 1", frets: [-1, 0, 2, 2, 2, 0],  fingers: [0, 0, 1, 2, 3, 0] },
  { name: "E",  group: "Grade 1", frets: [0, 2, 2, 1, 0, 0],   fingers: [0, 2, 3, 1, 0, 0] },
  { name: "Am", group: "Grade 1", frets: [-1, 0, 2, 2, 1, 0],  fingers: [0, 0, 2, 3, 1, 0] },
  { name: "Em", group: "Grade 1", frets: [0, 2, 2, 0, 0, 0],   fingers: [0, 2, 3, 0, 0, 0] },
  { name: "Dm", group: "Grade 1", frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
  { name: "G",  group: "Grade 1", frets: [3, 2, 0, 0, 0, 3],   fingers: [2, 1, 0, 0, 0, 3] },
  { name: "C",  group: "Grade 1", frets: [-1, 3, 2, 0, 1, 0],  fingers: [0, 3, 2, 0, 1, 0] },
  // Grade 2 — sevenths and Fmaj7
  { name: "E7",    group: "Grade 2", frets: [0, 2, 0, 1, 0, 0],   fingers: [0, 2, 0, 1, 0, 0] },
  { name: "A7",    group: "Grade 2", frets: [-1, 0, 2, 0, 2, 0],  fingers: [0, 0, 2, 0, 3, 0] },
  { name: "D7",    group: "Grade 2", frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3] },
  { name: "G7",    group: "Grade 2", frets: [3, 2, 0, 0, 0, 1],   fingers: [3, 2, 0, 0, 0, 1] },
  { name: "C7",    group: "Grade 2", frets: [-1, 3, 2, 3, 1, 0],  fingers: [0, 3, 2, 4, 1, 0] },
  { name: "B7",    group: "Grade 2", frets: [-1, 2, 1, 2, 0, 2],  fingers: [0, 2, 1, 3, 0, 4] },
  { name: "Fmaj7", group: "Grade 2", frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0] },
  // Later
  { name: "G (4-finger)", group: "Later", frets: [3, 2, 0, 0, 3, 3], fingers: [2, 1, 0, 0, 3, 4] },
  { name: "Cadd9", group: "Later", frets: [-1, 3, 2, 0, 3, 3], fingers: [0, 2, 1, 0, 3, 4] },
  { name: "F (barre)", group: "Later", frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], barre: { fret: 1, from: 0, to: 5 } },
];

const CHORD_TIPS = {
  D: "Only strum the top 4 strings (start from the open D string).",
  A: "Three fingers squeezed into fret 2. Skip the thick low E string.",
  E: "Strum all six strings. A good 'home base' chord.",
  Am: "Same shape as E, moved over one string. Skip the low E.",
  Em: "Easiest chord there is: two fingers, strum all six.",
  Dm: "Like D but the high e string is on fret 1.",
  G: "Stretch the middle finger to the low E string, pinky-free version.",
  C: "Arch your fingers so the open G and high e strings ring.",
  Fmaj7: "The friendly stepping stone toward the full F barre chord.",
};

// Standard tuning, low to high.
const STRINGS = [
  { name: "E", label: "6 · Low E", note: "E2", freq: 82.41 },
  { name: "A", label: "5 · A", note: "A2", freq: 110.0 },
  { name: "D", label: "4 · D", note: "D3", freq: 146.83 },
  { name: "G", label: "3 · G", note: "G3", freq: 196.0 },
  { name: "B", label: "2 · B", note: "B3", freq: 246.94 },
  { name: "e", label: "1 · High e", note: "E4", freq: 329.63 },
];

const SUGGESTED_PAIRS = [
  ["D", "A"], ["D", "E"], ["A", "E"], ["Am", "E"], ["Am", "Dm"],
  ["Em", "D"], ["G", "C"], ["C", "Am"], ["G", "D"], ["G", "Em"],
];
