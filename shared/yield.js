/* Yield management maths, written the way the course solves it.
   z values come from the course's standard normal table (z = 0.00 … 2.99, two decimals):
   the course reads the entry whose Φ is closest to the probability, and for p < 0.5 it
   looks up 1 − p and puts a minus sign in front. Protection levels are rounded to the
   nearest whole seat. Because some solutions pick the next entry instead of the closest
   one, every z-based answer also accepts the floor / ceiling entry and the exact z. */
(function () {
  /* exact normal CDF (Abramowitz–Stegun 7.1.26 is too coarse; use a series/continued-fraction erf) */
  function erf(x) {
    const s = Math.sign(x); x = Math.abs(x);
    if (x < 3) { // Taylor series, converges fast enough here
      let sum = x, term = x, n = 0;
      while (Math.abs(term) > 1e-15) { n++; term *= -x * x / n; sum += term / (2 * n + 1); }
      return s * 2 / Math.sqrt(Math.PI) * sum;
    }
    // continued fraction for erfc
    let f = 0; for (let k = 60; k >= 1; k--) f = k / 2 / (x + f);
    return s * (1 - Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f));
  }
  const cdf = z => 0.5 * (1 + erf(z / Math.SQRT2));

  /* the course table */
  const TABLE = []; for (let i = 0; i < 300; i++) TABLE.push({ z: i / 100, p: Math.round(cdf(i / 100) * 1e5) / 1e5 });
  const phiTab = z => { const i = Math.round(Math.abs(z) * 100); const v = i < 300 ? TABLE[i].p : cdf(Math.abs(z)); return z < 0 ? 1 - v : v; };

  /* inverse normal (Acklam, ~1e-9) */
  function inv(p) {
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549671010115819e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const pl = 0.02425; let q, r;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  /* table lookups for p ≥ 0.5 (mirror for p < 0.5) */
  function lookup(p) {
    const neg = p < 0.5, q = neg ? 1 - p : p;
    let best = TABLE[0], fl = TABLE[0], ce = TABLE[TABLE.length - 1];
    TABLE.forEach(t => { if (Math.abs(t.p - q) < Math.abs(best.p - q) - 1e-12) best = t; if (t.p <= q + 1e-12) fl = t; });
    for (const t of TABLE) if (t.p >= q - 1e-12) { ce = t; break; }
    let ip = fl.z; if (ce.z !== fl.z) ip = fl.z + (ce.z - fl.z) * (q - fl.p) / (ce.p - fl.p);
    const sg = neg ? -1 : 1;
    return { z: sg * best.z, floor: sg * fl.z, ceil: sg * ce.z, interp: sg * ip, exact: inv(p), q, neg, row: best };
  }
  const zTable = p => lookup(p).z;

  /* marginal analysis: P(X1 ≤ S1) ≥ Cu / (Cu + Co); S1 = µ + zσ, rounded */
  function protection(mu, sigma, Cu, Co) {
    const ratio = Cu / (Cu + Co), L = lookup(ratio);
    const raw = mu + L.z * sigma, S1 = Math.round(raw);
    const alts = [...new Set([L.floor, L.ceil, L.interp, L.exact].map(z => mu + z * sigma))];
    return { ratio, z: L.z, L, raw, S1, alts, altInts: [...new Set(alts.map(Math.round))] };
  }
  /* σ from "P(X ≤ k) = p" */
  function sigmaFromPct(mu, k, p) { const L = lookup(p); return { z: L.z, sigma: (k - mu) / L.z, alts: [L.exact, L.interp, L.floor, L.ceil].filter(z => z).map(z => (k - mu) / z) }; }
  /* σ from "P(lo ≤ X ≤ hi) = p" with a symmetric interval */
  function sigmaFromInterval(mu, hi, p) { const pp = (1 - p) / 2 + p; return Object.assign({ pHi: pp }, sigmaFromPct(mu, hi, pp)); }

  /* binomial */
  function lnFact(n) { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; }
  function binomPmf(n, p, k) { if (k < 0 || k > n) return 0; return Math.exp(lnFact(n) - lnFact(k) - lnFact(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p)); }
  function binomCdf(n, p, k) { let s = 0; for (let i = 0; i <= Math.min(k, n); i++) s += binomPmf(n, p, i); return Math.min(1, s); }
  /* overbooking with a binomial number of shows: accept the largest n with P(shows ≤ C) ≥ Co/(Cu+Co).
     The course reads the probabilities rounded to two decimals, so we compare on that basis too. */
  function overbookBinom(C, pShow, Cu, Co) {
    const ratio = Co / (Cu + Co); const rows = [];
    for (let n = C; n <= Math.ceil(C / pShow * 1.35) + 5; n++) { const P = binomCdf(n, pShow, C); rows.push({ n, P, P2: Math.round(P * 100) / 100 }); if (P < 0.004) break; }
    const r2 = Math.round(ratio * 100) / 100;
    const byRounded = rows.filter(r => r.P2 >= r2).pop(), byExact = rows.filter(r => r.P >= ratio).pop();
    return { ratio, rows, n: byRounded.n, nExact: byExact.n };
  }
  /* overbooking with normal no-shows: P(NS ≤ OB) = Cu / (Cu + Co) (Cu = empty room, Co = walking a guest) */
  function overbookNormal(muNS, sdNS, Cu, Co) { const ratio = Cu / (Cu + Co), L = lookup(ratio); return { ratio, z: L.z, raw: muNS + L.z * sdNS, OB: Math.round(muNS + L.z * sdNS), alts: [L.floor, L.ceil, L.exact].map(z => muNS + z * sdNS) }; }

  /* EMSR heuristic. classes sorted from the most expensive: [{price, mean, var}] */
  function emsr(classes) {
    const out = []; let m = 0, v = 0, rev = 0;
    for (let i = 0; i < classes.length - 1; i++) {
      const c = classes[i]; m += c.mean; v += c.var; rev += c.price * c.mean;
      const f = rev / m, next = classes[i + 1].price, P = 1 - next / f, L = lookup(P);
      const raw = m + L.z * Math.sqrt(v);
      out.push({ i: i + 1, mean: m, var: v, sd: Math.sqrt(v), f, next, P, z: L.z, L, raw, theta: Math.round(raw), alts: [L.floor, L.ceil, L.exact].map(z => m + z * Math.sqrt(v)) });
    }
    return out;
  }

  /* deterministic allocation: fill the classes by decreasing margin */
  function allocate(groups, C) { // groups: [{m, n}]
    const idx = groups.map((g, i) => i).sort((a, b) => groups[b].m - groups[a].m); const X = groups.map(() => 0); let left = C;
    idx.forEach(i => { X[i] = Math.min(groups[i].n, left); left -= X[i]; });
    return { X, revenue: X.reduce((s, x, i) => s + x * groups[i].m, 0) };
  }

  /* seeded RNG (mulberry32) and a normal draw, for the lab */
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function normal(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

  const api = { erf, cdf, inv, TABLE, phiTab, lookup, zTable, protection, sigmaFromPct, sigmaFromInterval, binomPmf, binomCdf, overbookBinom, overbookNormal, emsr, allocate, rng, normal };
  if (typeof window !== 'undefined') window.Y = api; else module.exports = api;
})();
