/* Ops Course Game: shared engine.
   Progress lives in localStorage under one key. Every access is wrapped: in a private window
   or a blocked-storage browser the game still runs, it just forgets on reload. */
(function () {
  const KEY = 'opsCourseGame:v1';
  const mem = { data: null };

  function load() {
    if (mem.data) return mem.data;
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    mem.data = d && typeof d === 'object' ? d : { worlds: {}, weak: {} };
    mem.data.worlds = mem.data.worlds || {}; mem.data.weak = mem.data.weak || {};
    return mem.data;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem.data)); } catch (e) {} }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }
  let theme = null;
  try { theme = localStorage.getItem('opsCourseGame:theme'); } catch (e) {}
  applyTheme(theme);
  function themeButton(btn) {
    const label = () => {
      const t = document.documentElement.getAttribute('data-theme');
      btn.textContent = t === 'dark' ? 'Light mode' : t === 'light' ? 'Dark mode'
        : (matchMedia('(prefers-color-scheme: dark)').matches ? 'Light mode' : 'Dark mode');
    };
    label();
    btn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme') ||
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const nx = cur === 'dark' ? 'light' : 'dark';
      applyTheme(nx); try { localStorage.setItem('opsCourseGame:theme', nx); } catch (e) {}
      label();
    });
  }

  /* ---------- helpers ---------- */
  const rnd = (a, b, step = 1) => a + step * Math.floor(Math.random() * (Math.floor((b - a) / step) + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = (n, d = 0) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (n, d = 0) => fmt(n * 100, d) + '%';
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
    return e;
  }
  function parseNum(s) {
    if (s == null) return NaN;
    s = String(s).trim().replace(/[\s\u00a0']/g, '').replace(/%$/, '').replace(/^\u2212/, '-');
    if (!s) return NaN;
    const hasDot = s.includes('.'), hasCom = s.includes(',');
    if (hasDot && hasCom) {            // "1,234.5" or "1.234,5": the last separator is the decimal one
      const dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',';
      s = s.split(dec === '.' ? ',' : '.').join('').replace(',', '.');
    } else if (hasDot || hasCom) {     // one kind only: repeated = thousands, single = decimal ("0,655", "1.425")
      const sep = hasDot ? '.' : ',';
      s = s.split(sep).length > 2 ? s.split(sep).join('') : s.replace(sep, '.');
    }
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }


  /* ---------- progress ---------- */
  function worldState(w) { const d = load(); d.worlds[w] = d.worlds[w] || { levels: {} }; return d.worlds[w]; }
  function saveLevel(w, id, score, max) {
    const ws = worldState(w); const prev = ws.levels[id];
    const stars = max ? (score / max >= .85 ? 3 : score / max >= .6 ? 2 : 1) : 1;
    if (!prev || stars >= prev.stars) ws.levels[id] = { stars, score, max, t: Date.now() };
    save(); return stars;
  }
  function logMiss(w, topic) {
    if (!topic) return; const d = load(); const k = w + '|' + topic;
    d.weak[k] = (d.weak[k] || 0) + 1; save();
  }
  function logHit(w, topic) {
    if (!topic) return; const d = load(); const k = w + '|' + topic;
    if (d.weak[k]) { d.weak[k] = Math.max(0, d.weak[k] - 0.5); if (!d.weak[k]) delete d.weak[k]; save(); }
  }
  function markSeen(w, nodeId) { const ws = worldState(w); ws.seen = ws.seen || {}; ws.seen[nodeId] = 1; save(); }
  function reset() { mem.data = { worlds: {}, weak: {} }; save(); }

  /* ---------- level scorer ----------
     Each question is worth 2: right first try = 2, right after the hint = 1, solution shown = 0. */
  function Level(world, id, onFinish) {
    this.world = world; this.id = id; this.qs = []; this.onFinish = onFinish; qCounter = 0;
  }
  Level.prototype.register = function () { const q = { pts: null }; this.qs.push(q); return q; };
  Level.prototype.resolve = function (q, pts, topic) {
    if (q.pts != null) return; q.pts = pts;
    if (pts < 2) logMiss(this.world, topic); else logHit(this.world, topic);
    if (this.qs.every(x => x.pts != null)) {
      const score = this.qs.reduce((s, x) => s + x.pts, 0), max = this.qs.length * 2;
      const stars = saveLevel(this.world, this.id, score, max);
      this.onFinish && this.onFinish({ score, max, stars });
    }
  };

  let qCounter = 0;
  function qShell(o) {
    qCounter++;
    const box = el('div', { class: 'q' });
    box.append(el('div', { class: 'qn' }, o.label || ('Question ' + qCounter), o.unofficial ? el('span', { class: 'tag unoff', style: 'margin-left:8px' }, 'unofficial') : null));
    box.append(el('div', { class: 'prompt', html: o.prompt }));
    return box;
  }
  function solBox(html) { return el('div', { class: 'sol', html: '<span class="eyebrow">Worked solution</span>' + html }); }

  /* numeric question: o = {prompt, answer, tol (relative, default 1%), abs (absolute tol), unit, hint, solution, topic} */
  function numQ(level, parent, o) {
    const q = level.register(); const box = qShell(o);
    const inp = el('input', { inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Your answer' });
    const btn = el('button', { class: 'btn small' }, 'Check');
    const giveup = el('button', { class: 'btn small ghost hide' }, 'Show solution');
    const fb = el('div'); let tries = 0;
    box.append(el('div', { class: 'ask' }, inp, o.unit ? el('span', { class: 'unit' }, o.unit) : null, btn, giveup), fb);
    const finish = (pts, ok) => {
      btn.disabled = true; inp.disabled = true; giveup.classList.add('hide');
      fb.innerHTML = '';
      fb.append(el('div', { class: 'msg ' + (ok ? 'ok' : 'no'), html: ok ? '<b class="ok">Correct.</b> ' + (o.okNote || '') : '<b class="no">Answer: ' + (o.show || fmt(o.answer, o.dp ?? 2)) + (o.unit ? ' ' + o.unit : '') + '</b>' }));
      if (o.solution) fb.append(solBox(o.solution));
      level.resolve(q, pts, o.topic);
    };
    const check = () => {
      let v = parseNum(inp.value); if (isNaN(v)) { inp.focus(); return; }
      /* "9,072" or "20.928" typed for a money amount: read the separator as thousands */
      const raw = inp.value.trim().replace(/\s/g, '');
      if (Math.abs(o.answer) >= 1000 && /^-?\d{1,3}[.,]\d{3}$/.test(raw)) v = Number(raw.replace(/[.,]/, ''));
      const tol = o.abs != null ? o.abs : Math.abs(o.answer) * (o.tol ?? 0.01) + 1e-9;
      const near = a => Math.abs(v - a) <= (o.abs != null ? o.abs : Math.abs(a) * (o.tol ?? 0.01) + 1e-9);
      const ok = Math.abs(v - o.answer) <= tol || (o.alsoPct && Math.abs(v / 100 - o.answer) <= tol) || (o.alts || []).some(near);
      if (ok) { inp.className = 'ok'; finish(tries === 0 ? 2 : 1, true); return; }
      tries++; inp.className = 'no';
      fb.innerHTML = '';
      if (tries === 1) fb.append(el('div', { class: 'msg info', html: '<b>Not yet.</b> ' + (o.hint || 'Check your steps and try again.') }));
      else fb.append(el('div', { class: 'msg no', html: '<b class="no">Still off.</b> One more try, or open the solution.' }));
      if (tries >= 1) giveup.classList.remove('hide');
      if (tries >= 3) finish(0, false);
    };
    btn.onclick = check; inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    giveup.onclick = () => finish(0, false);
    parent.append(box); return box;
  }

  /* multiple choice: o = {prompt, options:[{t, ok, why}], hint, solution, topic} */
  function mcq(level, parent, o) {
    const q = level.register(); const box = qShell(o);
    const list = el('div', { class: 'mc' }); const fb = el('div'); let tries = 0;
    const opts = o.keepOrder ? o.options : shuffle(o.options);
    const btns = opts.map(op => el('button', { type: 'button' }, op.t));
    const end = (pts) => {
      btns.forEach((b, i) => { b.disabled = true; if (opts[i].ok) b.classList.add('ok'); });
      if (o.solution) fb.append(solBox(o.solution));
      level.resolve(q, pts, o.topic);
    };
    btns.forEach((b, i) => b.onclick = () => {
      const op = opts[i]; fb.innerHTML = '';
      if (op.ok) { b.classList.add('ok'); fb.append(el('div', { class: 'msg ok', html: '<b class="ok">Right.</b> ' + (op.why || '') })); end(tries === 0 ? 2 : 1); return; }
      tries++; b.classList.add('no'); b.disabled = true;
      fb.append(el('div', { class: 'msg ' + (tries >= 2 ? 'no' : 'info'), html: (op.why ? op.why + ' ' : '') + (tries === 1 && o.hint ? '<br><b>Hint:</b> ' + o.hint : '') }));
      if (tries >= 2) end(0);
    });
    list.append(...btns); box.append(list, fb); parent.append(box); return box;
  }

  /* sorter: click a chip, then a bucket. o = {prompt, buckets:[{id,name,desc}], items:[{t,b,why}], topic, solution} */
  function sorter(level, parent, o) {
    const q = level.register(); const box = qShell(o);
    const pool = el('div', { class: 'pool', 'aria-label': 'Items to sort' });
    const bucketEls = {}; let sel = null;
    const bwrap = el('div', { class: 'buckets' });
    const chips = shuffle(o.items).map(it => {
      const c = el('button', { type: 'button', class: 'chip' }, it.t); c._it = it; c._at = null;
      c.onclick = (e) => { e.stopPropagation(); if (done) return; if (sel === c) { c.classList.remove('sel'); sel = null; return; } sel && sel.classList.remove('sel'); sel = c; c.classList.add('sel'); };
      return c;
    });
    let done = false;
    o.buckets.forEach(b => {
      const inn = el('div', { class: 'in' });
      const be = el('div', { class: 'bucket', role: 'button', tabindex: '0', 'data-b': b.id }, el('b', null, b.name), b.desc ? el('span', { class: 'd' }, b.desc) : null, inn);
      const drop = () => { if (!sel || done) return; inn.append(sel); sel._at = b.id; sel.classList.remove('sel'); sel = null; upd(); };
      be.onclick = drop; be.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drop(); } };
      bucketEls[b.id] = inn; bwrap.append(be);
    });
    pool.onclick = () => { if (sel && !done) { pool.append(sel); sel._at = null; sel.classList.remove('sel'); sel = null; upd(); } };
    pool.append(...chips);
    const btn = el('button', { class: 'btn small', disabled: true }, 'Check placement');
    const fb = el('div');
    const upd = () => { btn.disabled = chips.some(c => !c._at); };
    btn.onclick = () => {
      done = true; btn.disabled = true; let right = 0;
      chips.forEach(c => {
        if (c._at === c._it.b) { c.classList.add('ok'); right++; }
        else { c.classList.add('no'); c.append(el('small', null, '→ ' + o.buckets.find(b => b.id === c._it.b).name + (c._it.why ? ': ' + c._it.why : ''))); }
      });
      const r = right / chips.length; const pts = r === 1 ? 2 : r >= .7 ? 1 : 0;
      fb.append(el('div', { class: 'msg ' + (pts === 2 ? 'ok' : pts ? 'info' : 'no'), html: `<b>${right} / ${chips.length} placed correctly.</b> ` + (pts === 2 ? 'Clean sweep.' : 'The red ones show where they belong.') }));
      if (o.solution) fb.append(solBox(o.solution));
      level.resolve(q, pts, o.topic);
    };
    box.append(el('p', { class: 'small muted' }, 'Tap an item, then tap the box it belongs to. Tap the dashed area to take it back.'), pool, bwrap, el('div', null, btn), fb);
    parent.append(box); return box;
  }

  /* reflection (open answer, self-graded): shows a model answer, player rates themself */
  function reflect(level, parent, o) {
    const q = level.register(); const box = qShell(o);
    const ta = el('textarea', { rows: 4, style: 'width:100%;font:inherit;padding:8px 10px;border:1.5px solid var(--ink);border-radius:5px;background:var(--card);color:var(--ink)', placeholder: 'Write your answer as you would say it at the oral…' });
    const btn = el('button', { class: 'btn small' }, 'Compare with model answer');
    const fb = el('div', { class: 'stack' });
    btn.onclick = () => {
      btn.disabled = true; ta.disabled = true;
      fb.append(solBox(o.model));
      const rate = el('div', { class: 'row' }, el('span', { class: 'small muted' }, 'How close were you?'));
      [['Hit all key points', 2], ['Some of them', 1], ['Missed it', 0]].forEach(([t, p]) => rate.append(el('button', { class: 'btn small', onclick: () => { rate.querySelectorAll('button').forEach(b => b.disabled = true); level.resolve(q, p, o.topic); } }, t)));
      fb.append(rate);
    };
    box.append(ta, el('div', null, btn), fb); parent.append(box); return box;
  }

  /* ---------- concept map ----------
     o = {world, nodes:[{id,x,y,w,label,hub,info:{def,formula,when,trap}}], edges:[[a,b]], width, height, infoEl} */
  function conceptMap(container, o) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Concept map');
    const byId = Object.fromEntries(o.nodes.map(n => [n.id, n]));
    o.edges.forEach(([a, b]) => {
      const A = byId[a], B = byId[b]; const p = document.createElementNS(NS, 'path');
      const mx = (A.x + B.x) / 2;
      p.setAttribute('d', `M${A.x},${A.y} C${mx},${A.y} ${mx},${B.y} ${B.x},${B.y}`); p.setAttribute('class', 'edge'); svg.append(p);
    });
    const ws = worldState(o.world); const seen = ws.seen || {};
    const gs = {};
    o.nodes.forEach(n => {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'node' + (n.hub ? ' hub' : '') + (seen[n.id] ? ' seen' : ''));
      g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', n.label.join ? n.label.join(' ') : n.label);
      const lines = Array.isArray(n.label) ? n.label : [n.label];
      const w = n.w || 160, h = 18 * lines.length + 14;
      const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', n.x - w / 2); r.setAttribute('y', n.y - h / 2); r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('rx', 6);
      g.append(r);
      lines.forEach((ln, i) => { const t = document.createElementNS(NS, 'text'); t.setAttribute('x', n.x); t.setAttribute('y', n.y - (lines.length - 1) * 9 + i * 18 + 5); t.setAttribute('text-anchor', 'middle'); t.textContent = ln; if (n.hub) t.setAttribute('font-weight', '700'); g.append(t); });
      const open = () => {
        Object.values(gs).forEach(x => x.classList.remove('sel')); g.classList.add('sel'); g.classList.add('seen'); markSeen(o.world, n.id);
        const i = n.info || {};
        o.infoEl.innerHTML = '';
        o.infoEl.append(el('h3', null, lines.join(' ')));
        const dl = el('dl');
        [['What', i.def], ['Formula', i.formula], ['Use it when', i.when], ['Exam trap', i.trap]].forEach(([k, v]) => { if (v) dl.append(el('dt', null, k), el('dd', { html: v })); });
        o.infoEl.append(dl);
        o.onSeen && o.onSeen(Object.keys(worldState(o.world).seen || {}).length, o.nodes.length);
      };
      g.addEventListener('click', open); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      gs[n.id] = g; svg.append(g);
    });
    container.append(svg);
    o.onSeen && o.onSeen(Object.keys(seen).length, o.nodes.length);
  }

  /* ---------- simple SVG line chart ----------
     series: [{pts:[[x,y]...], color, dash, step, width}] */
  function lineChart(container, o) {
    const W = o.width || 640, H = o.height || 260, L = 46, R = 12, T = 12, B = 28;
    const xs = o.series.flatMap(s => s.pts.map(p => p[0])), ys = o.series.flatMap(s => s.pts.map(p => p[1]));
    const x0 = o.xmin ?? Math.min(...xs), x1 = o.xmax ?? Math.max(...xs), y0 = o.ymin ?? 0, y1 = o.ymax ?? Math.max(...ys) * 1.08;
    const X = x => L + (x - x0) / (x1 - x0 || 1) * (W - L - R), Y = y => H - B - (y - y0) / (y1 - y0 || 1) * (H - T - B);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || 'chart'}">`;
    const ticks = o.yticks || 4;
    for (let i = 0; i <= ticks; i++) { const v = y0 + (y1 - y0) * i / ticks; s += `<line class="ax" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" opacity="${i ? .5 : 1}"/><text class="lbl" x="${L - 6}" y="${Y(v) + 3}" text-anchor="end">${o.ydp != null ? fmt(v, o.ydp) : fmt(v)}</text>`; }
    (o.xlabels || []).forEach(([xv, t]) => { s += `<text class="lbl" x="${X(xv)}" y="${H - 8}" text-anchor="middle">${t}</text>`; });
    (o.bands || []).forEach(b => { s += `<rect x="${X(b.x0)}" y="${T}" width="${X(b.x1) - X(b.x0)}" height="${H - T - B}" fill="${b.color}" opacity="${b.op ?? .12}"/>`; });
    o.series.forEach(se => {
      let d = '';
      se.pts.forEach((p, i) => {
        if (se.step && i) d += `H${X(p[0])}V${Y(p[1])}`; else d += (i ? 'L' : 'M') + X(p[0]) + ',' + Y(p[1]);
      });
      s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="${se.width ?? 2}" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''} stroke-linejoin="round"/>`;
      (se.dots ? se.pts : []).forEach(p => { s += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="${se.color}"/>`; });
    });
    s += '</svg>'; container.innerHTML = s;
  }

  window.OG = { load, save, reset, worldState, saveLevel, logMiss, markSeen, Level, numQ, mcq, sorter, reflect, conceptMap, lineChart, themeButton, el, rnd, pick, shuffle, fmt, pct, parseNum };
})();
