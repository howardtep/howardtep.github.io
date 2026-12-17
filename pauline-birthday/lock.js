// Encrypts / decrypts the prize with a key derived from the correct answers.
// Used by app.js (unlock) and make-prize.html (lock).

const PrizeLock = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const ITERATIONS = 250000;

  const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  // A question's accepted answers: answer can be "text" or ["text", "other text"].
  const accepted = (q) => (Array.isArray(q.answer) ? q.answer : [q.answer]);

  // One entry per question, in questions.js order. Any accepted answer maps
  // to the first one, so every correct combination makes the same key.
  const answerKeyFor = (questions, picks) =>
    JSON.stringify(
      questions.map((q, i) => (accepted(q).includes(picks[i]) ? accepted(q)[0] : picks[i] ?? null))
    );

  async function deriveKey(answerKey, salt) {
    const base = await crypto.subtle.importKey("raw", enc.encode(answerKey), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function lock(answerKey, payload) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(answerKey, salt);
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(payload)));
    return { salt: toB64(salt), iv: toB64(iv), data: toB64(data) };
  }

  // Returns the payload, or null if the answers don't match.
  async function unlock(answerKey, prize) {
    try {
      const key = await deriveKey(answerKey, fromB64(prize.salt));
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(prize.iv) }, key, fromB64(prize.data));
      return JSON.parse(dec.decode(plain));
    } catch {
      return null;
    }
  }

  return { accepted, answerKeyFor, lock, unlock };
})();
