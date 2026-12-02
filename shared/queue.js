/* Queueing formulas, written exactly as on the course formula sheet.
   ρ = λ/µ in every model (so for M/M/c the condition is ρ < c). Rates must share a time unit. */
(function () {
  const fact = n => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };

  function mm1(lam, mu) {
    const r = lam / mu;
    return { rho: r, P0: 1 - r, Pn: n => (1 - r) * Math.pow(r, n), Pge: k => Math.pow(r, k),
      Ls: lam / (mu - lam), Lq: r * lam / (mu - lam), Ws: 1 / (mu - lam), Wq: r / (mu - lam), Lb: lam / (mu - lam), Wb: 1 / (mu - lam) };
  }

  function mmcP0(r, c) { let s = 0; for (let i = 0; i < c; i++) s += Math.pow(r, i) / fact(i); return 1 / (s + Math.pow(r, c) / (fact(c) * (1 - r / c))); }
  function lqExact(r, c) { const P0 = mmcP0(r, c); return Math.pow(r, c + 1) / (fact(c - 1) * Math.pow(c - r, 2)) * P0; }

  /* The course table: rows 0.15–0.95 by 0.05, then 1.0–4.9 by 0.1; c = 1..8; 3 decimals. */
  const ROWS = []; for (let x = 15; x <= 95; x += 5) ROWS.push(x / 100); for (let x = 10; x <= 49; x++) ROWS.push(x / 10);
  const tab = (r, c) => (r < c ? Math.round(lqExact(r, c) * 1000) / 1000 : null);
  function lqNearestRow(r, c) {
    let best = ROWS[0]; ROWS.forEach(x => { if (Math.abs(x - r) < Math.abs(best - r) - 1e-9) best = x; });
    return { row: best, lq: tab(best, c) };
  }
  function lqInterp(r, c) {
    let lo = ROWS[0], hi = ROWS[ROWS.length - 1];
    for (const x of ROWS) { if (x <= r + 1e-9) lo = x; if (x >= r - 1e-9) { hi = x; break; } }
    const a = tab(lo, c), b = tab(hi, c);
    if (a == null || b == null) return { lo, hi, lq: null };
    return { lo, hi, a, b, lq: hi === lo ? a : a + (b - a) * (r - lo) / (hi - lo) };
  }

  function mmc(lam, mu, c, mode) {
    const r = lam / mu; const P0 = mmcP0(r, c);
    const exact = lqExact(r, c);
    const Lq = mode === 'exact' ? exact : mode === 'interp' ? lqInterp(r, c).lq : lqNearestRow(r, c).lq;
    const Pwait = Math.pow(r, c) * mu * c / (fact(c) * (mu * c - lam)) * P0;
    return { rho: r, util: r / c, P0, Lq, LqExact: exact, Ls: Lq + r, Wq: Lq / lam, Ws: Lq / lam + 1 / mu, Pwait, Lb: Lq / Pwait, Wb: Lq / lam / Pwait };
  }

  /* priority, M/M/1, two classes (class 1 = high) */
  function preemptive(l1, l2, mu) { const r1 = l1 / mu, r2 = l2 / mu; return { S1: (1 / mu) / (1 - r1), S2: (1 / mu) / ((1 - r1) * (1 - r1 - r2)), r1, r2 }; }
  function nonPreemptive(l1, l2, mu) { const r1 = l1 / mu, r2 = l2 / mu; return { S1: ((1 + r2) / mu) / (1 - r1), S2: ((1 - r1 * (1 - r1 - r2)) / mu) / ((1 - r1) * (1 - r1 - r2)), r1, r2 }; }

  /* M/M/1 limited queue (N = max customers in the system) */
  function mm1N(lam, mu, N) {
    const r = lam / mu; const eq = Math.abs(lam - mu) < 1e-12;
    const P0 = eq ? 1 / (N + 1) : (1 - r) / (1 - Math.pow(r, N + 1));
    const PN = P0 * Math.pow(r, N);
    const Ls = eq ? N / 2 : r / (1 - r) - (N + 1) * Math.pow(r, N + 1) / (1 - Math.pow(r, N + 1));
    const Lq = Ls - (1 - P0); const Ws = Lq / (lam * (1 - PN)) + 1 / mu;
    return { rho: r, P0, PN, Ls, Lq, Ws, Wq: Ws - 1 / mu };
  }

  const poisson = (lam, t, n) => Math.pow(lam * t, n) * Math.exp(-lam * t) / fact(n);
  const expCdf = (lam, t) => 1 - Math.exp(-lam * t);

  window.Q = { fact, mm1, mmc, mmcP0, lqExact, lqNearestRow, lqInterp, ROWS, tab, preemptive, nonPreemptive, mm1N, poisson, expCdf };
})();
