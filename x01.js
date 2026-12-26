// Knows DartConnect's X01 keypad screen. ENTER is pressed only after DartConnect
// itself shows the right total and remaining score, and the result is checked
// again afterwards. Never presses BACK or UNDO.
(function (root) {
  const $ = (id) => document.getElementById(id);
  const text = (el) => (el ? el.textContent.trim() : "");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function visible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== "hidden";
  }

  // null when the X01 keypad isn't on screen (cricket, menus, dialogs).
  function read() {
    const cur = [0, 1].filter((i) => $("hdr-score-" + i)?.classList.contains("header-score-current"));
    if (cur.length !== 1 || !visible($("kp-p-01"))) return null;
    const left = text($("hdr-score-" + cur[0]));
    if (!/^\d+$/.test(left)) return null;
    return {
      game: "x01",
      player: cur[0],
      name: text($("hdr-name-" + cur[0])),
      left: Number(left), // already reduced by the typed score while typing
      typing: $("hdr-score-" + cur[0]).classList.contains("header-score-pending") ||
        !!$("mb-ig-funcr")?.classList.contains("message-bar-enter"),
      // "SI" for straight in. Double in needs to know which dart got you in.
      straightIn: /^$|\bSI/i.test(text($("sb-p-s-g"))),
      // Changes when a turn is entered, but not while digits are being typed.
      turn: [cur[0], text($("hdr-round")), text($("score1")), text($("score2"))].join("|"),
    };
  }

  // What to do with a turn: score it, bust it, miss it, or (act: null) leave it
  // to the player. Assumes double out, so leaving 1 is a bust.
  function plan(turn, page) {
    const { left } = page;
    const hand = (why) => ({ act: null, why });
    if (turn.total === null) return hand("A dart couldn't be read. Enter this turn by hand.");
    if (turn.notes.length) return hand("Check this turn (" + turn.notes.join(", ") + "), then enter it by hand.");
    if (!page.straightIn) return hand("Only straight-in games are supported. Enter this turn by hand.");
    if (page.typing) return hand("A score is already typed in DartConnect. Clear it with UNDO.");
    // Reaching exactly 0 at any dart may be a finish, even if more were thrown.
    let run = left;
    for (const d of turn.darts) {
      run -= d.score;
      if (run === 0) return hand("Possible checkout. Enter it in DartConnect.");
      if (run < 2) return { act: "bust", after: left };
    }
    return turn.total === 0 ? { act: "miss", after: left } : { act: "score", after: run };
  }

  function press(el) {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, button: 0 };
    const p = { ...o, pointerId: 1, pointerType: "mouse", isPrimary: true };
    el.dispatchEvent(new PointerEvent("pointerdown", { ...p, buttons: 1 }));
    el.dispatchEvent(new MouseEvent("mousedown", { ...o, buttons: 1 }));
    el.dispatchEvent(new PointerEvent("pointerup", p));
    el.dispatchEvent(new MouseEvent("mouseup", o));
    el.dispatchEvent(new MouseEvent("click", o));
  }

  // The 0 key shows "180" until a digit has been typed, so the label is checked
  // right before each press. A key that says anything else is not pressed.
  function covered(el) {
    const r = el.getBoundingClientRect();
    // Our own panel in front of a key doesn't matter; a DartConnect dialog does.
    const top = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((e) => e.id !== "ad2dc-panel");
    return !top || !(el === top || el.contains(top));
  }

  // Waits for DartConnect to move on, then checks the score it kept.
  async function settle(start, expected) {
    for (let i = 0; i < 40; i++) {
      await wait(50);
      const now = read();
      if (!now || now.turn === start.turn) continue;
      await wait(100);
      const kept = Number(text($("hdr-score-" + start.player)));
      return kept === expected ? { ok: true } : { ok: false, entered: true, why: `DartConnect shows ${kept} left, expected ${expected}` };
    }
    return { ok: false, entered: true, why: "DartConnect didn't move on" };
  }

  // BUST and MISS end the turn with the score unchanged.
  async function noScore(kind, turn) {
    const start = read();
    const fail = (why) => ({ ok: false, typed: "", why });
    if (!start || start.typing || start.turn !== turn) return fail("DartConnect changed");
    const key = $(kind === "bust" ? "kp-p-00" : "mb-ig-funcr");
    if (!visible(key) || text(key).toUpperCase() !== kind.toUpperCase()) return fail(`the ${kind.toUpperCase()} key isn't showing`);
    if (covered(key)) return fail(`something is covering ${kind.toUpperCase()}`);
    press(key);
    // If DartConnect wants ENTER as well, press it only for an unchanged score.
    for (let i = 0; i < 12; i++) {
      await wait(50);
      const now = read();
      if (now && now.turn !== turn) break;
      const enter = $("mb-ig-funcr");
      if (now?.typing && now.left === start.left && text(enter).toUpperCase() === "ENTER" && !covered(enter)) { press(enter); break; }
    }
    return settle(start, start.left);
  }

  async function submit(total, turn) {
    const start = read();
    if (!start || start.typing || start.turn !== turn) return { ok: false, typed: "", why: "DartConnect changed" };
    let typed = "";
    const fail = (why) => ({ ok: false, typed, why });
    for (const d of String(total)) {
      if (read()?.turn !== turn) return fail("DartConnect moved on");
      const key = $("kp-p-0" + d);
      for (let i = 0; i < 10 && text(key) !== d; i++) await wait(50);
      if (!visible(key) || text(key) !== d) return fail(`the ${d} key isn't available`);
      if (covered(key)) return fail(`something is covering the ${d} key`);
      press(key);
      typed += d;
      await wait(150);
    }

    const enter = $("mb-ig-funcr");
    const ready = () => {
      const now = read();
      return !!now && now.turn === turn && now.typing && now.left === start.left - total &&
        text($("mb-ig-message")) === String(total) &&
        visible(enter) && enter.classList.contains("message-bar-enter") && text(enter).toUpperCase() === "ENTER";
    };
    for (let i = 0; i < 20 && !ready(); i++) await wait(50);
    if (covered(enter)) return fail("something is covering ENTER");
    if (!ready()) return fail(`DartConnect isn't showing ${total}`);
    press(enter);
    return settle(start, start.left - total);
  }

  // Same shape as the Cricket module, so the panel can treat them alike.
  function planFor(turn, page) {
    const p = plan(turn, page);
    if (p.act === "score") return { ...p, label: "Submit " + turn.total, detail: `${page.name}: ${page.left} to ${p.after}` };
    if (p.act === "bust") return { ...p, label: "Bust", detail: `${page.name}: bust, stays on ${page.left}` };
    if (p.act === "miss") return { ...p, label: "Miss", detail: `${page.name}: no score, stays on ${page.left}` };
    return p;
  }
  const enter = (job, p) => (p.act === "score" ? submit(job.total, job.turn) : noScore(p.act, job.turn));

  root.AD2DC = Object.assign(root.AD2DC || {}, {
    page: { $, text, wait, visible, press, covered },
    x01: { read, plan: planFor, enter },
  });
})(globalThis);
