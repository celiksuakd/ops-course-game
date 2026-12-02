/* Lean / Value Stream Mapping, the course's way (Lean Template Q1–Q6, LM-EX 1–3 solutions).
   Times: Ta in min/day, C/T in sec/pc, C/O in min/setup.
   Takt TT = Ta·dedication / D.  Inventory days = stock / daily usage.
   EPE ≥ Ts / (Ta − Tp) with Tp = (C/T / A)·D, Ts = n·C/O, Ta = available time × dedication.
   Max C/O for a target EPE: x ≤ EPE·(Ta − Tp) / n.
   Supermarkets: internal 1.5·EPE·D, external (finished goods) 2·EPE·D, raw material 2·D·supplier interval,
   FIFO 1.5·Δshifts·(demand per shift). EPE used = the one of the stage upstream of the supermarket. */
(function () {
  const Ta = (shifts, hours, breakMin) => shifts * (hours * 60 - (breakMin || 0));
  const takt = (TaMin, ded, D) => TaMin * 60 * (ded == null ? 1 : ded) / D;          // sec/pc
  const days = (stock, use) => stock / use;
  const Tp = (ct, A, D) => ct / A * D / 60;                                             // min/day
  /* s = {ct, A, D, n, co, Ta, ded} */
  function epe(s) {
    const ta = s.Ta * (s.ded == null ? 1 : s.ded), tp = Tp(s.ct, s.A, s.D), ts = s.n * s.co;
    return { ta, tp, ts, free: ta - tp, epe: ts / (ta - tp), feasibleDaily: tp + ts <= ta + 1e-9, needDaily: tp + ts };
  }
  const maxCO = (s, target) => { const e = epe(s); return target * e.free / s.n; };
  /* mixed MTS/MTO stage (LM-EX-2 ex 2): specials in unit batches use their time first.
     o = {Ta (already × shifts, × dedication), A, std:{ct,D,n,co}, spe:{ct,D,setups,co}} (C/T in min here) */
  function epeMixed(o) {
    const tpS = o.spe.ct / o.A * o.spe.D, tsS = o.spe.setups * o.spe.co, taStd = o.Ta - tpS - tsS;
    const tpStd = o.std.ct / o.A * o.std.D, tsStd = o.std.n * o.std.co;
    return { tpS, tsS, taStd, tpStd, tsStd, epe: tsStd / (taStd - tpStd) };
  }
  const smInt = (e, D) => 1.5 * e * D, smExt = (e, D) => 2 * e * D, rawSM = (D, interval) => 2 * D * interval;
  const fifo = (dShifts, perShift) => 1.5 * dShifts * perShift;
  const operators = (wct, tt) => Math.ceil(wct / tt - 1e-9);
  /* control charts (lesson 08) */
  const CC = { 2: [1.880, 3.268, 0], 3: [1.023, 2.574, 0], 4: [0.729, 2.282, 0], 5: [0.577, 2.114, 0], 6: [0.483, 2.004, 0], 7: [0.419, 1.924, 0.076], 8: [0.373, 1.864, 0.136], 9: [0.337, 1.816, 0.184], 10: [0.308, 1.777, 0.223] };
  function limits(xbar, rbar, n) { const [A2, D4, D3] = CC[n]; return { UCLx: xbar + A2 * rbar, LCLx: xbar - A2 * rbar, UCLr: D4 * rbar, LCLr: D3 * rbar, A2, D4, D3 }; }
  const api = { Ta, takt, days, Tp, epe, maxCO, epeMixed, smInt, smExt, rawSM, fifo, operators, CC, limits };
  if (typeof window !== 'undefined') window.LN = api; else module.exports = api;
})();
