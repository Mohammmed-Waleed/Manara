/* Small chart helpers shared by the demos. */
const CH = (() => {
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function setup(cv){
    const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * r; cv.height = h * r;
    const c = cv.getContext('2d'); c.setTransform(r,0,0,r,0,0); c.clearRect(0,0,w,h);
    c.font = '12px Inter, system-ui, sans-serif';
    return {c, w, h, ink: css('--muted') || '#5a6662', line: css('--line') || '#dde3e0'};
  }
  const nice = v => { if(!isFinite(v) || v === 0) return 1; const e = Math.pow(10, Math.floor(Math.log10(Math.abs(v)))); const f = Math.abs(v)/e; return (f<=1?1:f<=2?2:f<=5?5:10)*e*Math.sign(v) };
  const fmt = v => Math.abs(v) >= 1e7 ? (v/1e7).toFixed(1)+'Cr' : Math.abs(v) >= 1e5 ? (v/1e5).toFixed(1)+'L' : Math.abs(v) >= 1e3 ? (v/1e3).toFixed(1)+'k' : +v.toFixed(2)+'';
  /* series: [{data:[y...] or [[x,y]...], color, width, dash}], opts: {labels, xfmt, ymin, ymax, marks:[{x,color,label}], pad} */
  function line(cv, series, o = {}){
    const {c, w, h, ink, line: ln} = setup(cv);
    const L = 46, R = 12, T = 12, B = 26;
    const pts = series.map(s => s.data.map((d,i) => Array.isArray(d) ? d : [i, d]));
    const xs = pts.flat().map(p => p[0]), ys = pts.flat().map(p => p[1]).filter(v => v != null);
    const x0 = o.xmin ?? Math.min(...xs), x1 = o.xmax ?? Math.max(...xs);
    let y0 = o.ymin ?? Math.min(0, ...ys), y1 = o.ymax ?? Math.max(...ys);
    if(y1 === y0) y1 = y0 + 1;
    const step = nice((y1 - y0) / 4); y0 = Math.floor(y0/step)*step; y1 = Math.ceil(y1/step)*step;
    const X = x => L + (x - x0) / ((x1 - x0) || 1) * (w - L - R), Y = y => T + (1 - (y - y0) / (y1 - y0)) * (h - T - B);
    c.strokeStyle = ln; c.fillStyle = ink; c.lineWidth = 1; c.textAlign = 'right'; c.textBaseline = 'middle';
    for(let v = y0; v <= y1 + step/2; v += step){ c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(w - R, Y(v)); c.stroke(); c.fillText(fmt(v), L - 6, Y(v)) }
    c.textAlign = 'center'; c.textBaseline = 'top';
    if(o.labels){ const n = o.labels.length, every = Math.ceil(n / Math.max(1, Math.floor((w - L) / 52))); o.labels.forEach((t,i) => { if(i % every === 0) c.fillText(t, X(i), h - B + 8) }) }
    else { for(let k = 0; k <= 5; k++){ const v = x0 + (x1 - x0) * k / 5; c.fillText(o.xfmt ? o.xfmt(v) : fmt(v), X(v), h - B + 8) } }
    (o.marks || []).forEach(m => { c.strokeStyle = m.color; c.setLineDash([4,4]); c.beginPath(); c.moveTo(X(m.x), T); c.lineTo(X(m.x), h - B); c.stroke(); c.setLineDash([]); if(m.label){ c.fillStyle = m.color; c.textAlign = X(m.x) > w - 80 ? 'right' : 'left'; c.textBaseline = 'top'; c.fillText(m.label, X(m.x) + (c.textAlign === 'left' ? 4 : -4), T + (m.row||0)*14) } });
    series.forEach((s,k) => { const p = pts[k]; c.strokeStyle = s.color; c.lineWidth = s.width || 2; c.setLineDash(s.dash || []); c.beginPath(); let on = false; p.forEach(([x,y]) => { if(y == null){ on = false; return } on ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)); on = true }); c.stroke(); c.setLineDash([]);
      if(s.fill){ c.globalAlpha = .12; c.fillStyle = s.color; c.lineTo(X(p[p.length-1][0]), Y(Math.max(y0,0))); c.lineTo(X(p[0][0]), Y(Math.max(y0,0))); c.fill(); c.globalAlpha = 1 } });
    return {X, Y};
  }
  function bars(cv, labels, sets, o = {}){
    const {c, w, h, ink, line: ln} = setup(cv);
    const L = 46, R = 10, T = 12, B = 28;
    const all = sets.flatMap(s => s.data); let y1 = Math.max(0, ...all), y0 = Math.min(0, ...all); if(y1 === y0) y1 = 1;
    const step = nice((y1 - y0) / 4); y1 = Math.ceil(y1/step)*step; y0 = Math.floor(y0/step)*step;
    const Y = y => T + (1 - (y - y0) / (y1 - y0)) * (h - T - B);
    c.strokeStyle = ln; c.fillStyle = ink; c.textAlign = 'right'; c.textBaseline = 'middle';
    for(let v = y0; v <= y1 + step/2; v += step){ c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(w - R, Y(v)); c.stroke(); c.fillText(fmt(v), L - 6, Y(v)) }
    const gw = (w - L - R) / labels.length, bw = Math.min(34, gw * .7 / sets.length);
    labels.forEach((t,i) => { const cx = L + gw*i + gw/2; sets.forEach((s,k) => { const v = s.data[i]; const x = cx - bw*sets.length/2 + k*bw; c.fillStyle = typeof s.color === 'function' ? s.color(i) : s.color; const ya = Y(Math.max(v,0)), yb = Y(Math.min(v,0)); c.beginPath(); c.roundRect ? c.roundRect(x+1, ya, bw-2, Math.max(1, yb-ya), 4) : c.rect(x+1, ya, bw-2, Math.max(1, yb-ya)); c.fill() });
      c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'top'; const every = Math.ceil(labels.length / Math.max(1, Math.floor((w-L)/46))); if(i % every === 0) c.fillText(t, cx, h - B + 8) });
  }
  function fft(re){ /* radix-2, returns magnitude of first N/2 bins */
    const n = re.length, im = new Float64Array(n), r = Float64Array.from(re);
    for(let i = 1, j = 0; i < n; i++){ let b = n >> 1; for(; j & b; b >>= 1) j ^= b; j ^= b; if(i < j){ [r[i], r[j]] = [r[j], r[i]] } }
    for(let len = 2; len <= n; len <<= 1){ const a = -2*Math.PI/len, wr = Math.cos(a), wi = Math.sin(a);
      for(let i = 0; i < n; i += len){ let cr = 1, ci = 0; for(let k = 0; k < len/2; k++){ const u = i+k, v = u+len/2, tr = r[v]*cr - im[v]*ci, ti = r[v]*ci + im[v]*cr; r[v] = r[u]-tr; im[v] = im[u]-ti; r[u] += tr; im[u] += ti; const t = cr*wr - ci*wi; ci = cr*wi + ci*wr; cr = t } } }
    const m = new Float64Array(n/2); for(let i = 0; i < n/2; i++) m[i] = Math.hypot(r[i], im[i]) * 2 / n; return m;
  }
  const watch = (els, fn) => { const ro = new ResizeObserver(() => fn()); els.forEach(e => ro.observe(e)); return ro };
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 };
  const gauss = r => () => Math.sqrt(-2*Math.log(r() || 1e-9)) * Math.cos(2*Math.PI*r());
  return {line, bars, fft, watch, rng, gauss, fmt};
})();
const inr = v => (v < 0 ? '−₹' : '₹') + Math.abs(Math.round(v)).toLocaleString('en-IN');
