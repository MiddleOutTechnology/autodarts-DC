// Floating panel on the DartConnect page. It enters each 501
// or Cricket turn when the darts are pulled, unless paused.
(() => {
  const { TurnTracker, total, x01, cricket } = globalThis.AD2DC;
  const GAMES = { x01, cricket };
  const readPage = () => x01.read() ?? cricket.read();
  const planTurn = (turn, page) => GAMES[page.game].plan(turn, page);
  const POLL_MS = 400;
  const tracker = new TurnTracker();
  const history = [];
  let startedOn = null; // the DartConnect turn showing when the first dart landed
  let pending = null;   // finished turn waiting to be entered
  let live = null;      // a bust spotted while the darts are still in the board
  let busy = false;
  let auto = true;
  let seen = false;     // false until the first reading of the board

  const host = document.createElement("div");
  host.id = "ad2dc-panel";
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = `
    <style>
      :host { all: initial; position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; }
      .box { width: 236px; background: #14181d; color: #f2f4f6; border: 1px solid #39414b; border-radius: 10px;
             font: 14px/1.4 system-ui, sans-serif; box-shadow: 0 6px 24px #0008; user-select: none; }
      .bar { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: move; border-bottom: 1px solid #39414b; }
      .bar b { flex: 1; font-weight: 600; }
      .dot { width: 10px; height: 10px; border-radius: 50%; background: #e5a53b; }
      .dot.on { background: #45c46b; } .dot.off { background: #ee5d5d; }
      .body { padding: 10px; } .min .body { display: none; }
      .status { color: #b4bcc6; font-size: 12px; margin-bottom: 8px; }
      .darts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
      .darts span { background: #232a32; border-radius: 6px; padding: 8px 0; text-align: center; font-weight: 600; }
      .total { font-size: 30px; font-weight: 700; text-align: center; margin: 6px 0; font-variant-numeric: tabular-nums; }
      ol { list-style: none; margin: 0 0 10px; padding: 0; font-size: 12px; }
      li { display: flex; justify-content: space-between; gap: 8px; padding: 3px 0; border-top: 1px solid #2b323a; }
      .warn { color: #f0b858; display: block; }
      button { font: inherit; font-size: 12px; color: inherit; background: #2b343e; border: 1px solid #47515d; border-radius: 6px;
               padding: 5px 8px; cursor: pointer; }
      button.wide { width: 100%; margin-top: 6px; }
      .auto.paused { background: #8a5a12; border-color: #b97a1c; }
      .next { margin: 0 0 10px; padding: 8px; background: #232a32; border-radius: 8px; }
      .next[hidden] { display: none; } .next p { margin: 0 0 8px; }
      .next .go { width: 100%; font-size: 16px; font-weight: 700; padding: 9px; background: #2f9e54; border-color: #2f9e54; color: #fff; }
      .next .go[hidden] { display: none; }
      .next .skip { width: 100%; margin-top: 6px; }
      textarea { width: 100%; box-sizing: border-box; height: 80px; margin-top: 8px; }
    </style>
    <div class="box">
      <div class="bar"><i class="dot"></i><b>Autodarts</b><button class="fold" aria-label="Minimize">–</button></div>
      <div class="body">
        <div class="status">Connecting…</div>
        <div class="darts"><span></span><span></span><span></span></div>
        <div class="total">0</div>
        <div class="next" hidden><p role="status"></p><button class="go"></button><button class="skip">Dismiss</button></div>
        <ol></ol>
        <button class="wide auto"></button>
        <button class="wide copy">Copy page layout</button>
      </div>
    </div>`;
  document.documentElement.append(host);
  const $ = (q) => shadow.querySelector(q);

  // Keep the panel's own clicks and keys away from DartConnect's handlers.
  for (const t of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchend", "keydown", "keyup", "keypress"])
    host.addEventListener(t, (e) => e.stopPropagation());

  $(".fold").addEventListener("click", () => $(".box").classList.toggle("min"));
  const bar = $(".bar");
  bar.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    const r = host.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    bar.setPointerCapture(e.pointerId);
    const move = (m) => {
      host.style.right = host.style.bottom = "auto";
      host.style.left = Math.max(0, Math.min(innerWidth - r.width, m.clientX - dx)) + "px";
      host.style.top = Math.max(0, Math.min(innerHeight - 40, m.clientY - dy)) + "px";
    };
    bar.addEventListener("pointermove", move);
    bar.addEventListener("lostpointercapture", () => bar.removeEventListener("pointermove", move), { once: true });
  });

  // Points in 501, marks in Cricket.
  function tally(darts) {
    const points = total(darts);
    if (points === null) return "?";
    if (readPage()?.game !== "cricket") return String(points);
    const m = cricket.marks(darts);
    return m === 1 ? "1 mark" : m + " marks";
  }

  function render() {
    const cells = shadow.querySelectorAll(".darts span");
    cells.forEach((c, i) => { c.textContent = tracker.darts[i]?.label ?? "–"; });
    $(".total").textContent = tally(tracker.darts);
    $("ol").replaceChildren(...history.map((t) => {
      const li = document.createElement("li"), left = document.createElement("span"), right = document.createElement("strong");
      left.textContent = t.darts.map((d) => d.label).join("  ");
      if (t.notes.length) {
        const w = document.createElement("span");
        w.className = "warn";
        w.textContent = "Check: " + t.notes.join(", ");
        left.append(w);
      }
      right.textContent = t.shown;
      li.append(left, right);
      return li;
    }));
  }

  function renderAuto() {
    $(".auto").textContent = auto ? "Auto scoring is on. Pause" : "Auto scoring is paused. Resume";
    $(".auto").classList.toggle("paused", !auto);
  }
  $(".auto").addEventListener("click", (e) => { if (!e.isTrusted || busy) return; auto = !auto; if (auto && pending?.keep) pending = null; renderAuto(); renderPending(); });

  function renderPending() {
    const box = $(".next"), go = $(".go");
    const page = readPage();
    // Entered, or DartConnect moved to another player, round or leg.
    if (pending && !busy && !pending.keep && page && page.turn !== pending.turn) pending = null;

    // A bust can be entered straight away, before the darts are pulled.
    live = null;
    if (!pending && !busy && page && tracker.darts.length && page.turn === startedOn) {
      const t = { darts: tracker.darts, total: total(tracker.darts), notes: tracker.gap ? ["connection dropped"] : [], turn: page.turn };
      if (planTurn(t, page).act === "bust") live = t;
    }

    const t = pending ?? live;
    box.hidden = !t;
    $(".skip").hidden = !pending;
    if (!t) return;
    go.disabled = busy;
    if (busy) {
      go.hidden = false;
      go.textContent = "Entering…";
    } else if (t.message) {
      go.hidden = true;
      $(".next p").textContent = t.message;
    } else {
      const p = page ? planTurn(t, page) : { act: null, why: "Open the 501 or Cricket scoring screen to enter this turn." };
      go.hidden = !p.act;
      if (p.act) go.textContent = p.label;
      $(".next p").textContent = p.act ? p.detail : p.why;
    }
  }

  async function enter(job) {
    if (busy) return;
    const page = readPage();
    const p = page && page.turn === job.turn ? planTurn(job, page) : null;
    if (!p?.act) return renderPending();
    busy = true;
    pending = job;
    renderPending();
    let r;
    try {
      r = await GAMES[page.game].enter(job, p);
    } catch {
      r = { ok: false, entered: true, why: "something went wrong" };
    }
    if (r.ok) pending = null;
    else {
      const what = p.act !== "score" ? "the " + p.act : p.darts ? p.darts.map((d) => d.label).join(", ") : job.total;
      auto = false; // never keep scoring on top of a result that wasn't confirmed
      renderAuto();
      job.keep = true;
      job.message = r.entered
        ? `Check DartConnect: ${r.why} after entering ${what}. Auto scoring is paused.`
        : `Not entered: ${r.why}. ` + (r.typed ? "Clear what's typed with UNDO, then enter " : "Enter ") + `${what} by hand. Auto scoring is paused.`;
    }
    busy = false;
    renderPending();
  }

  $(".skip").addEventListener("click", () => { if (!busy) { pending = null; renderPending(); } });
  $(".go").addEventListener("click", (e) => { if (e.isTrusted && (pending ?? live)) enter(pending ?? live); });

  const setStatus = (cls, text) => { $(".dot").className = "dot " + cls; $(".status").textContent = text; };

  async function poll() {
    let r;
    try {
      r = await chrome.runtime.sendMessage({ type: "read-board" });
    } catch {
      if (!chrome.runtime?.id) return setStatus("off", "Extension was updated. Reload this page.");
    }
    if (r?.ok) {
      const wasEmpty = tracker.darts.length === 0;
      const done = tracker.update(r.state);
      if (wasEmpty && tracker.darts.length) startedOn = seen ? readPage()?.turn ?? null : null;
      seen = true;
      if (done) {
        done.shown = tally(done.darts);
        history.unshift(done);
        history.length = Math.min(history.length, 5);
        // If DartConnect moved on since the first dart, this turn was already
        // entered by hand. Offering it again would score the next player.
        const now = readPage()?.turn ?? null;
        if (!busy && !pending?.keep) pending = now && now === startedOn ? { ...done, turn: now } : null;
        if (auto && !busy && pending && !pending.keep) enter(pending);
      }
      const s = r.state;
      if (s.connected === false) setStatus("off", "Board Manager is up, but the board isn't connected");
      else if (s.running === false) setStatus("", "Board detection is stopped");
      else setStatus("on", String(s.status || "Connected"));
    } else {
      tracker.lost();
      setStatus("off", r?.error ?? "Can't reach Board Manager");
    }
    render();
    renderPending();
    setTimeout(poll, POLL_MS);
  }

  // Describes the controls on screen so the score entry step can be built.
  // Typed values are left out; visible labels (including names) are included.
  function layout() {
    const items = [];
    for (const el of document.querySelectorAll("*")) {
      if (el === host || items.length >= 400) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const control = el.matches("button,input,select,textarea,a,canvas,iframe,[role=button],[onclick],[tabindex]");
      const leaf = el.childElementCount === 0 && el.textContent.trim();
      if (!control && !leaf) continue;
      items.push({
        tag: el.tagName.toLowerCase(),
        id: el.id || undefined,
        cls: el.getAttribute("class")?.slice(0, 120) || undefined,
        type: el.getAttribute("type") || undefined,
        role: el.getAttribute("role") || undefined,
        aria: el.getAttribute("aria-label") || undefined,
        text: el.matches("input,textarea,select") ? undefined : el.textContent.trim().slice(0, 40) || undefined,
        disabled: el.disabled || undefined,
        click: cs.cursor === "pointer" || undefined,
        parent: el.parentElement ? (el.parentElement.id ? "#" + el.parentElement.id : el.parentElement.getAttribute("class")?.slice(0, 60)) || undefined : undefined,
        box: [r.left, r.top, r.width, r.height].map(Math.round),
      });
    }
    return JSON.stringify({ path: location.pathname, window: [innerWidth, innerHeight], items });
  }

  $(".copy").addEventListener("click", async () => {
    const text = layout(), b = $(".copy");
    try {
      await navigator.clipboard.writeText(text);
      b.textContent = "Copied. Paste it to Claude";
      setTimeout(() => { b.textContent = "Copy page layout"; }, 4000);
    } catch {
      $("textarea")?.remove();
      const t = document.createElement("textarea");
      t.readOnly = true; t.value = text;
      $(".body").append(t); t.select();
      b.textContent = "Press Cmd+C to copy the text below";
    }
  });

  renderAuto();
  render();
  poll();
})();
