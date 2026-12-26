// Turns Board Manager snapshots into darts and completed turns. No page access.
(function (root) {
  const BED_MULT = { single: 1, singleinner: 1, singleouter: 1, double: 2, triple: 3 };

  // Board Manager 1.x/2.0 nests the dart under `segment`; 2.1 sends it flat.
  function parseDart(raw) {
    const s = raw?.segment ?? raw ?? {};
    const name = String(s.name ?? s.segmentName ?? "").toUpperCase();
    const bed = String(s.bed ?? "").toLowerCase();
    const unknown = { label: "?", number: null, multiplier: null, score: null, ok: false };

    if (bed === "outside" || /^(M\d*|MISS|OUT|OUTSIDE)$/.test(name))
      return { label: "Miss", number: 0, multiplier: 0, score: 0, ok: true };

    let fromName = null;
    if (/^(BULL|DB|DBULL|50)$/.test(name)) fromName = [25, 2];
    else if (/^(SB|25)$/.test(name)) fromName = [25, 1];
    else {
      const m = /^([SDT])(\d{1,2})$/.exec(name);
      if (m) fromName = [Number(m[2]), { S: 1, D: 2, T: 3 }[m[1]]];
    }
    const num = s.number ?? s.segmentNumber ?? fromName?.[0];
    const mult = s.multiplier ?? BED_MULT[bed] ?? fromName?.[1];
    const valid = Number.isInteger(num) && Number.isInteger(mult) && mult >= 1 &&
      ((num >= 1 && num <= 20 && mult <= 3) || (num === 25 && mult <= 2));
    if (!valid) return unknown;
    // Two descriptions of the same dart that disagree are not safe to score.
    if (fromName && (fromName[0] !== num || fromName[1] !== mult)) return unknown;
    if (BED_MULT[bed] && BED_MULT[bed] !== mult) return unknown;

    const label = num === 25 ? (mult === 2 ? "Bull" : "25") : "SDT"[mult - 1] + num;
    return { label, number: num, multiplier: mult, score: num * mult, ok: true };
  }

  const total = (darts) => darts.some((d) => !d.ok) ? null : darts.reduce((n, d) => n + d.score, 0);

  class TurnTracker {
    constructor() { this.darts = []; this.gap = false; this.id = 0; }

    // Call when a reading failed: a dart or a whole turn may have been missed.
    lost() { this.gap = true; }

    // Returns the finished turn when the darts have been pulled, otherwise null.
    update(state) {
      const next = (Array.isArray(state?.throws) ? state.throws : []).map(parseDart);
      if (next.length === 0) {
        if (this.darts.length === 0) return null;
        const darts = this.darts;
        this.darts = [];
        const notes = [];
        if (this.gap) notes.push("connection dropped");
        if (darts.some((d) => !d.ok)) notes.push("unreadable dart");
        if (darts.length > 3) notes.push("more than 3 darts");
        if (/manual\s*reset/i.test(String(state?.event ?? ""))) notes.push("board was reset");
        this.gap = false;
        return { id: ++this.id, darts, total: total(darts), notes };
      }
      // While darts are being pulled the list can shrink; keep the full turn.
      const pulling = /takeout/i.test(String(state?.status ?? ""));
      if (!(pulling && next.length < this.darts.length)) this.darts = next;
      return null;
    }
  }

  root.AD2DC = { parseDart, total, TurnTracker };
  if (typeof module !== "undefined") module.exports = root.AD2DC;
})(globalThis);
