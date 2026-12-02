/* System physics, the course's way.
   Capacity: C = Ta·A / (C/T). Coupled line: C/T = largest, A = product of availabilities.
   Feasibility: EPE·Tp + Tsu ≤ EPE·Ta with Tp = p·(C/T)/A and Tsu = setups·C/O.
   Minimum batch size: max setups X = (Ta − Tp)/C/O, MBS = p / X (X whole setups).
   Little's law curves (Factory Physics): best case, worst case, practical worst case. */
(function () {
  const capacity = (Ta, A, ct) => Ta * A / ct;
  const prod = arr => arr.reduce((s, x) => s * x, 1);
  const Tp = (p, ct, A) => p * ct / A;
  function feas(p, ct, A, setups, co, Ta) { const tp = Tp(p, ct, A), tsu = setups * co; return { tp, tsu, need: tp + tsu, Ta, ok: tp + tsu <= Ta + 1e-9, over: tp + tsu - Ta }; }
  function maxSetups(p, ct, A, co, Ta) { const X = (Ta - Tp(p, ct, A)) / co; return { X, floor: Math.floor(X + 1e-9), round: Math.round(X) }; }
  function mbs(p, ct, A, co, Ta) { const m = maxSetups(p, ct, A, co, Ta); return Object.assign(m, { mbs: p / m.floor, mbsRound: p / m.round, mbsExact: p / m.X }); }
  const maxCO = (p, ct, A, setups, Ta) => (Ta - Tp(p, ct, A)) / setups;

  /* Little's law: WIP = TH × CT. Line with bottleneck rate rb and raw process time T0. */
  const W0 = (rb, T0) => rb * T0;
  const best = (w, T0, rb) => ({ TH: Math.min(w / T0, rb), CT: Math.max(T0, w / rb) });
  const worst = (w, T0) => ({ TH: 1 / T0, CT: w * T0 });
  const pwc = (w, T0, rb) => { const w0 = W0(rb, T0); return { TH: w / (w0 + w - 1) * rb, CT: T0 + (w - 1) / rb }; };
  /* Kingman (G/G/1): queue time = ((ca² + ce²)/2)·(u/(1−u))·te */
  const kingman = (ca, ce, u, te) => ({ V: (ca * ca + ce * ce) / 2, U: u / (1 - u), CTq: (ca * ca + ce * ce) / 2 * (u / (1 - u)) * te });

  /* closed serial line (CONWIP) with w jobs: returns throughput and cycle time.
     times: process time per station; mode 'det' or 'exp'. Single server per station, FIFO. */
  function closedLine(times, w, mode, jobs, seed) {
    let a = (seed || 7) >>> 0; const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const n = times.length, draw = i => mode === 'exp' ? -Math.log(1 - r()) * times[i] : times[i];
    const q = Array.from({ length: n }, () => []), busyUntil = new Array(n).fill(Infinity), cur = new Array(n).fill(null);
    for (let j = 0; j < w; j++) q[0].push({ start: 0 });
    let t = 0, done = 0, warm = Math.max(50, Math.round(jobs * 0.2)), t0 = null, ctSum = 0, ctN = 0;
    const startNext = i => { if (cur[i] === null && q[i].length) { cur[i] = q[i].shift(); busyUntil[i] = t + draw(i); } };
    startNext(0);
    while (done < jobs + warm) {
      let k = 0; for (let i = 1; i < n; i++) if (busyUntil[i] < busyUntil[k]) k = i;
      t = busyUntil[k]; const job = cur[k]; cur[k] = null; busyUntil[k] = Infinity;
      if (k === n - 1) { done++; if (done === warm) t0 = t; if (done > warm) { ctSum += t - job.start; ctN++; } job.start = t; q[0].push(job); startNext(0); }
      else { q[k + 1].push(job); startNext(k + 1); }
      startNext(k);
    }
    const TH = ctN / (t - t0); return { TH, CT: ctSum / ctN };
  }

  const api = { capacity, prod, Tp, feas, maxSetups, mbs, maxCO, W0, best, worst, pwc, kingman, closedLine };
  if (typeof window !== 'undefined') window.SP = api; else module.exports = api;
})();
