// Reads the Autodarts Board Manager on the local network. GET only: it never
// starts, stops or resets the board. The DartConnect page is https and cannot
// read an http address itself, so the request has to be made here.
const DEFAULT_BOARD = "http://127.0.0.1:3180";

async function readBoard() {
  const { board } = await chrome.storage.local.get({ board: DEFAULT_BOARD });
  try {
    const res = await fetch(board + "/api/state", {
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return { ok: false, board, error: "Board Manager answered " + res.status };
    const state = await res.json();
    if (!state || typeof state !== "object") return { ok: false, board, error: "Unexpected answer" };
    return { ok: true, board, state };
  } catch (e) {
    return { ok: false, board, error: e.name === "TimeoutError" ? "Board Manager timed out" : "Can't reach Board Manager. Click the extension's icon to set its address." };
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type !== "read-board") return false;
  readBoard().then(reply);
  return true;
});
