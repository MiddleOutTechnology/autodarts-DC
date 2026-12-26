// Knows DartConnect's Cricket screen with a D / number / T button per target.
// Presses one button per counting dart, checks DartConnect lists that dart, and
// presses ENTER only when the whole list matches. Never presses UNDO or BACK.
(function (root) {
  const { $, text, wait, visible, press, covered } = root.AD2DC.page;
  const ROW = { 20: 1, 19: 2, 18: 3, 17: 4, 16: 5, 15: 6, 25: 7 };
  const buttonId = (d) => `sb-c-b${ROW[d.number]}${"SDT"[d.multiplier - 1]}`;

  const counts = (d) => d.ok && ROW[d.number] !== undefined;
  const marks = (darts) => darts.filter(counts).reduce((n, d) => n + d.multiplier, 0);
  const list = (darts) => darts.map((d) => d.label).join(", ");

  // How DartConnect writes a dart: "19", "T20". The bull spellings are not all
  // confirmed; an unknown one stops the entry instead of being submitted.
  function matches(token, d) {
    const t = token.toUpperCase().replace(/\s+/g, "");
    if (d.number === 25) return (d.multiplier === 2 ? ["DB", "D25", "DBULL"] : ["B", "SB", "25", "BULL"]).includes(t);
    return t === ["", "D", "T"][d.multiplier - 1] + d.number || (d.multiplier === 1 && t === "S" + d.number);
  }
  const listed = () => text($("mb-ig-message")).split(",").map((s) => s.trim()).filter(Boolean);

  function read() {
    const cur = [0, 1].filter((i) => $("hdr-score-" + i)?.classList.contains("header-score-current"));
    const first = $("sb-c-b1S");
    if (cur.length !== 1 || !visible(first) || text(first) !== "20" || !visible($("mb-ig-funcr"))) return null;
    return {
      game: "cricket",
      name: text($("hdr-name-" + cur[0])),
      typing: $("mb-ig-funcr").classList.contains("message-bar-enter"),
      turn: ["cricket", cur[0], text($("hdr-round"))].join("|"),
    };
  }

  // Closed by both players: the dart can't score, so it is left out.
  const dead = (d) => [0, 1].every((i) => /close/.test($(`sb-c-r${ROW[d.number]}-t${i}`)?.className ?? ""));

  function plan(turn, page) {
    const hand = (why) => ({ act: null, why });
    if (turn.total === null) return hand("A dart couldn't be read. Enter this turn by hand.");
    if (turn.notes.length) return hand("Check this turn (" + turn.notes.join(", ") + "), then enter it by hand.");
    if (page.typing) return hand("Darts are already entered in DartConnect. Clear them with UNDO.");
    const darts = turn.darts.filter((d) => counts(d) && !dead(d));
    return darts.length
      ? { act: "score", darts, label: "Submit " + list(darts), detail: `${page.name}: ${list(darts)}` }
      : { act: "miss", darts, label: "Miss", detail: `${page.name}: no marks` };
  }

  async function enter(job, p) {
    const fail = (why, typed) => ({ ok: false, typed, why });
    const start = read();
    if (!start || start.typing || start.turn !== job.turn) return fail("DartConnect changed", "");
    let typed = "";
    for (let i = 0; i < p.darts.length; i++) {
      const d = p.darts[i], key = $(buttonId(d));
      if (read()?.turn !== job.turn) return fail("DartConnect moved on", typed);
      if (!visible(key) || key.classList.contains("button-disabled")) return fail(`the ${d.label} button isn't available`, typed);
      if (covered(key)) return fail(`something is covering the ${d.label} button`, typed);
      press(key);
      typed = list(p.darts.slice(0, i + 1));
      const good = () => { const l = listed(); return l.length === i + 1 && p.darts.slice(0, i + 1).every((x, n) => matches(l[n], x)); };
      for (let n = 0; n < 20 && !good(); n++) await wait(50);
      if (!good()) return fail(`DartConnect shows "${text($("mb-ig-message"))}" instead of "${typed}"`, typed);
      await wait(100);
    }
    const key = $("mb-ig-funcr"), want = p.act === "miss" ? "MISS" : "ENTER";
    for (let n = 0; n < 20 && text(key).toUpperCase() !== want; n++) await wait(50);
    if (read()?.turn !== job.turn || text(key).toUpperCase() !== want) return fail(`the ${want} key isn't showing`, typed);
    if (covered(key)) return fail(`something is covering ${want}`, typed);
    press(key);
    for (let n = 0; n < 40; n++) {
      await wait(50);
      const now = read();
      // The Cricket screen closing means the game ended or a dialog opened.
      if (!now || now.turn !== job.turn) return { ok: true };
    }
    return { ok: false, entered: true, why: "DartConnect didn't move on" };
  }

  root.AD2DC.cricket = { read, plan, enter, marks };
})(globalThis);
