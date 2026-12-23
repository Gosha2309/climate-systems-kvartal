// White Lines in section: light running along every duct and pipe over the render, fans turning.
// wlFlows(canvas, img, data) returns draw(t, level): level[sys] 0..1 fades each system in or out.
// data: { w, runs: [[type, sys, [x, y, x, y, ...]]], fans: [{c, a, b, n, g, s}] } in render pixels (w wide).
(function () {
  const STYLE = {
    sup:   { c: "92,200,255",  w: 2.6, dash: [16, 22], v: 34 },
    exh:   { c: "255,162,77",  w: 2.6, dash: [16, 22], v: 34 },
    ref:   { c: "127,233,255", w: 2.0, dash: [10, 16], v: 26 },
    heat:  { c: "255,75,54",   w: 2.8, dash: [16, 20], v: 30 },
    ret:   { c: "63,134,255",  w: 2.8, dash: [16, 20], v: 30 },
    floor: { c: "255,138,58",  w: 1.5, dash: [8, 14],  v: 16 },
    air:   { c: "168,230,255", w: 1.6, dash: [6, 10],  v: 22, fade: true },
    cold:  { c: "196,243,255", w: 1.3, dash: [5, 9],   v: 18, fade: true },
    jet:   { c: "190,225,255", w: 1.8, dash: [10, 12], v: 40, fade: true },
    rise:  { c: "255,128,74",  w: 1.6, dash: [7, 9],   v: 14, fade: true, wave: 2.2 },
    floorX:{ c: "255,120,60",  w: 1.1, dash: [6, 10],  v: 10, a: .41 },
    steam: { c: "235,235,240", w: 1.4, dash: [4, 6],   v: 10, fade: true, wave: 1.2 },
    fresh: { c: "120,240,170", w: 2.0, dash: [10, 12], v: 26, fade: true },
    curtain:{ c: "200,236,255", w: 1.4, dash: [8, 8],  v: 34, fade: true },
    supR:  { c: "92,200,255",  w: 4.2, dash: [18, 14], v: 30 },
    exhR:  { c: "255,150,60",  w: 4.2, dash: [18, 14], v: 30 },
    freshR:{ c: "120,245,170", w: 4.2, dash: [18, 14], v: 30 },
    exhUp: { c: "255,170,90",  w: 1.6, dash: [6, 8],   v: 18, fade: true },
    geo:   { c: "80,225,150",  w: 2.0, dash: [12, 14], v: 16, a: .8 },
    plume: { c: "255,220,190", w: 2.2, dash: [8, 12],  v: 24, fade: true },
  };

  window.wlFlows = function (canvas, img, data) {
    const ctx = canvas.getContext("2d");
    const k = canvas.width / data.w;
    const runs = [];
    for (const [type, sys, flat] of data.runs) {
      const st = STYLE[type]; if (!st) continue;
      const pts = [];
      for (let i = 0; i < flat.length; i += 2) pts.push([flat[i] * k, flat[i + 1] * k]);
      runs.push({ st: (sys === 'heat' || sys === 'cool') ? Object.assign({}, st, { w: st.w * 1.35 }) : st, sys, pts, ph: (runs.length * 1.7) % 6.28 });
    }
    runs.sort((a, b) => b.st.w - a.st.w);
    let T = 0, L = 1;
    // weather behind the building: frost blue with snow, night navy, a hot dusky orange with a low sun
    const W = canvas.width, H = canvas.height;
    const flakes = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: .4 + Math.random(), p: Math.random() * 6 }));
    const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
    const SKY = { cold: [[20, 33, 49], [34, 49, 63]], mild: [[13, 20, 36], [24, 32, 48]], hot: [[42, 29, 24], [58, 42, 34]] };
    function sky(t, temp) {
      const f = Math.max(-1, Math.min(1, (temp - 10) / 24)), side = f < 0 ? SKY.cold : SKY.hot, k = Math.abs(f);
      const top = mix(SKY.mild[0], side[0], k), bot = mix(SKY.mild[1], side[1], k);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, `rgb(${top})`); g.addColorStop(.85, `rgb(${bot})`); g.addColorStop(1, `rgb(${top})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (temp > 20) { // a soft sun in the corner, as on the old drawing
        const a = Math.min(1, (temp - 20) / 12), cx = W * .88, cy = H * .11, R = W * .16;
        const s = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        s.addColorStop(0, `rgba(243,199,155,${.9 * a})`); s.addColorStop(1, "rgba(243,199,155,0)");
        ctx.fillStyle = s; ctx.fillRect(0, 0, W, H);
      }
      if (temp < 3) { // snow falling behind the tower
        const a = Math.min(1, (3 - temp) / 10 + .3);
        ctx.fillStyle = `rgba(255,255,255,${.7 * a})`;
        for (const fl of flakes) {
          const y = ((fl.y + t * .045 * fl.s) % 1) * H, x = (fl.x + Math.sin(t * .7 + fl.p) * .01) * W;
          ctx.beginPath(); ctx.arc(x, y, (.6 + 1.6 * fl.s) * W / 1000, 0, 6.283); ctx.fill();
        }
      }
    }

    function path(r) {
      const w = r.st.wave, n = r.pts.length;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        let x = r.pts[i][0]; const y = r.pts[i][1];
        if (w) x += Math.sin(i * .9 - T * 3 + r.ph) * w * k * (i / n);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
    }
    function grad(r, a0, a1) {
      const m = (r.st.a || 1) * L; a0 *= m; a1 *= m;
      if (!r.st.fade) return `rgba(${r.st.c},${a0})`;
      const p = r.pts[0], q = r.pts[r.pts.length - 1], g = ctx.createLinearGradient(p[0], p[1], q[0], q[1]);
      g.addColorStop(0, `rgba(${r.st.c},${a0})`); g.addColorStop(1, `rgba(${r.st.c},${a1})`); return g;
    }

    return function draw(t, level, temp = 10) {
      T = t;
      const live = runs.filter((r) => (level[r.sys] || 0) > .01);
      ctx.globalCompositeOperation = "source-over";
      sky(t, temp);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.globalCompositeOperation = "lighter";
      for (const f of data.fans) if (f.g && level[f.s] > .01) {
        const cx = f.c[0] * k, cy = f.c[1] * k, R = Math.hypot(f.b[0], f.b[1]) * k * 3.2, b = (.55 + .25 * Math.sin(t * 2.2)) * level[f.s];
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, `rgba(255,236,214,${.55 * b})`); g.addColorStop(.35, `rgba(255,190,120,${.22 * b})`); g.addColorStop(1, "rgba(120,200,255,0)");
        ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      }
      ctx.setLineDash([]);
      for (const r of live) { L = level[r.sys]; path(r); ctx.strokeStyle = grad(r, .11, 0); ctx.lineWidth = r.st.w * 4 * k; ctx.stroke(); }
      ctx.globalCompositeOperation = "source-over";
      for (const r of live) { L = level[r.sys]; path(r); ctx.strokeStyle = grad(r, .55, .05); ctx.lineWidth = r.st.w * k; ctx.stroke(); }
      ctx.globalCompositeOperation = "lighter";
      for (const r of live) {
        L = level[r.sys];
        path(r); ctx.setLineDash(r.st.dash.map((v) => v * k)); ctx.lineDashOffset = -t * r.st.v * k;
        ctx.strokeStyle = grad(r, .95, .1); ctx.lineWidth = r.st.w * 1.1 * k; ctx.stroke();
        ctx.strokeStyle = grad(r, .2, 0); ctx.lineWidth = r.st.w * 2.6 * k; ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalCompositeOperation = "source-over";
      for (const f of data.fans) {
        if (f.g || !f.n) continue;
        const lv = level[f.s] || 0;
        const cx = f.c[0] * k, cy = f.c[1] * k, P = (u, v) => [cx + (f.a[0] * u + f.b[0] * v) * k, cy + (f.a[1] * u + f.b[1] * v) * k];
        const rot = t * 9 * lv;
        ctx.fillStyle = `rgba(225,232,240,${.5 + .42 * lv})`;
        for (let i = 0; i < f.n; i++) {
          const a = rot + i * 2 * Math.PI / f.n, steps = 6;
          ctx.beginPath(); let p = P(0, 0); ctx.moveTo(p[0], p[1]);
          for (let s = 0; s <= steps; s++) { const aa = a + s * .55 / steps, rr = .25 + .7 * s / steps; p = P(Math.cos(aa) * rr, Math.sin(aa) * rr); ctx.lineTo(p[0], p[1]); }
          for (let s = steps; s >= 0; s--) { const aa = a + .67 + s * .1 / steps, rr = .25 + .7 * s / steps; p = P(Math.cos(aa) * rr * .98, Math.sin(aa) * rr * .98); ctx.lineTo(p[0], p[1]); }
          ctx.closePath(); ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";
    };
  };
})();
