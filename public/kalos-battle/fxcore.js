/* 픽셀 이펙트 엔진 (공용) */
function makeFX(host) {
  const arena = host, cv = document.createElement('canvas');
  cv.id = 'fxc'; arena.appendChild(cv);
  const ctx = cv.getContext('2d'); let W = 0, H = 0;
  function resize() {
    W = arena.clientWidth; H = arena.clientHeight;
    cv.width = W * 2; cv.height = H * 2; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.imageSmoothingEnabled = false;
  }
  resize(); addEventListener('resize', resize);
  const drawers = [], parts = []; let running = false;
  const sp = () => window.SPEED || 1;
  function loop(now) {
    ctx.clearRect(0, 0, W, H);
    for (let i = drawers.length - 1; i >= 0; i--) {
      const d = drawers[i], t = (now - d.t0) / d.dur;
      if (t >= 1) { drawers.splice(i, 1); d.res(); continue; }
      ctx.save(); d.fn(Math.max(0, t), ctx); ctx.restore();
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= sp();
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * sp(); p.y += p.vy * sp(); p.vy += (p.g || 0) * sp(); p.vx *= p.drag; p.vy *= p.drag;
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.6); ctx.fillStyle = p.c;
      const s = Math.max(1, Math.round(p.s * (p.shrink ? p.life / p.max : 1)));
      ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
    ctx.globalAlpha = 1;
    if (drawers.length || parts.length) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, W, H); }
  }
  const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
  const draw = (dur, fn) => new Promise(res => { drawers.push({ t0:performance.now(), dur:dur / sp(), fn, res }); kick(); });
  function spray(x, y, n, c, o = {}) {
    const { speed = 3, size = 4, life = 30, g = 0, spread = Math.PI * 2, dir = 0, drag = .95, shrink = true } = o;
    for (let i = 0; i < n; i++) {
      const a = dir + (Math.random() - .5) * spread, v = speed * (.3 + Math.random());
      const cc = Array.isArray(c) ? c[i % c.length] : c;
      parts.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, s:size * (.5 + Math.random()), c:cc, life, max:life, g, drag, shrink });
    }
    kick();
  }
  const lerp = (a, b, t) => ({ x:a.x + (b.x - a.x) * t, y:a.y + (b.y - a.y) * t });
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* ----- 기본 도형 ----- */
  function bolt(a, b, color, dur = 520, width = 4) {
    return draw(dur, (t, c) => {
      if (Math.floor(t * 14) % 3 === 2) return;
      for (const [w, col] of [[width + 4, color], [width / 2, '#fff']]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a.x, a.y);
        const n = 9;
        for (let i = 1; i < n; i++) { const p = lerp(a, b, i / n); c.lineTo(p.x + (Math.random() - .5) * 36, p.y + (Math.random() - .5) * 36); }
        c.lineTo(b.x, b.y); c.stroke();
      }
      if (Math.random() < .5) spray(b.x, b.y, 3, [color, '#fff'], { speed:4, size:5, life:14 });
    });
  }
  function beam(a, b, color, dur = 650, width = 14, core = '#fff', wave = 0) {
    return draw(dur, (t, c) => {
      const grow = Math.min(1, t / .3), end = lerp(a, b, grow), w = width * (t < .8 ? 1 : (1 - t) / .2) * (1 + Math.sin(t * 40) * .15);
      for (const [ww, col] of [[w, color], [w * .4, core]]) {
        c.strokeStyle = col; c.lineWidth = Math.max(1, ww); c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y);
        if (wave) for (let i = 1; i <= 12; i++) { const p = lerp(a, end, i / 12); c.lineTo(p.x, p.y + Math.sin(i * 1.3 + t * 30) * wave); }
        else c.lineTo(end.x, end.y);
        c.stroke();
      }
      if (grow >= 1) spray(b.x, b.y, 2, [color, core], { speed:5, size:6, life:16 });
    });
  }
  function orb(a, b, color, size = 12, dur = 500, arc = 40, trail = true) {
    return draw(dur, (t, c) => {
      const e = ease(t), p = lerp(a, b, e); p.y -= Math.sin(e * Math.PI) * arc;
      const r = size * (1 + Math.sin(t * 50) * .12);
      c.fillStyle = color; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x - r * .3, p.y - r * .3, r * .4, 0, 7); c.fill();
      if (trail) spray(p.x, p.y, 2, color, { speed:1, size:size * .7, life:14 });
    }).then(() => spray(b.x, b.y, 26, [color, '#fff'], { speed:6, size:7, life:24 }));
  }
  function proj(a, b, drawShape, dur = 450, arc = 0, spin = 0) {
    return draw(dur, (t, c) => {
      const p = lerp(a, b, t); p.y -= Math.sin(t * Math.PI) * arc;
      c.translate(p.x, p.y); c.rotate(Math.atan2(b.y - a.y, b.x - a.x) + t * spin); drawShape(c, t);
    });
  }
  function slash(b, color, n = 3, size = 46, dur = 320, ang = -.8) {
    return draw(dur, (t, c) => {
      c.strokeStyle = color; c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const k = Math.min(1, t * 2.2 - i * .18); if (k <= 0) continue;
        const off = (i - (n - 1) / 2) * 14;
        c.lineWidth = 6 * (1 - t) + 1; c.beginPath();
        const dx = Math.cos(ang) * size, dy = Math.sin(ang) * size;
        c.moveTo(b.x - dx + off, b.y - dy); c.lineTo(b.x - dx + off + dx * 2 * k, b.y - dy + dy * 2 * k); c.stroke();
      }
    }).then(() => spray(b.x, b.y, 14, [color, '#fff'], { speed:5, size:5, life:18 }));
  }
  function rings(p, color, maxR = 90, count = 3, dur = 600, width = 5) {
    return draw(dur, (t, c) => {
      c.strokeStyle = color;
      for (let i = 0; i < count; i++) {
        const k = t * 1.4 - i * .2; if (k <= 0 || k >= 1) continue;
        c.globalAlpha = 1 - k; c.lineWidth = width; c.beginPath(); c.arc(p.x, p.y, maxR * k, 0, 7); c.stroke();
      }
    });
  }
  function travelRings(a, b, color, dur = 550) {
    return draw(dur, (t, c) => {
      c.strokeStyle = color; c.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const k = t * 1.3 - i * .1; if (k <= 0 || k > 1) continue;
        const p = lerp(a, b, k); c.globalAlpha = 1 - k * .5; c.beginPath(); c.ellipse(p.x, p.y, 8 + 22 * k, 14 + 30 * k, 0, 0, 7); c.stroke();
      }
    });
  }
  function spikes(b, color, dur = 520) {
    const xs = [-50, -28, -6, 16, 38, 56].map(x => x + (Math.random() - .5) * 10);
    return draw(dur, (t, c) => {
      c.fillStyle = color; c.strokeStyle = '#3b2a10'; c.lineWidth = 2;
      xs.forEach((x, i) => {
        const k = Math.min(1, t * 3 - i * .25); if (k <= 0) return;
        const h = 60 * ease(k) * (i % 2 ? .8 : 1.1), base = b.y + 24;
        c.beginPath(); c.moveTo(b.x + x - 10, base); c.lineTo(b.x + x, base - h); c.lineTo(b.x + x + 10, base); c.closePath(); c.fill(); c.stroke();
      });
    }).then(() => spray(b.x, b.y + 10, 20, [color, '#8b6b3a'], { speed:5, size:6, life:22, g:.25 }));
  }
  function fall(b, color, n = 5, dur = 650, size = 14, trail = null) {
    const items = Array.from({ length:n }, (_, i) => ({ x:b.x + (Math.random() - .5) * 110, d:i * .12 }));
    return draw(dur, (t, c) => {
      for (const it of items) {
        const k = (t - it.d) / .45; if (k <= 0 || k >= 1) continue;
        const y = -20 + (b.y + 10) * ease(k);
        if (trail) spray(it.x, y, 1, trail, { speed:.5, size:size * .6, life:10 });
        c.fillStyle = color; c.strokeStyle = '#222'; c.lineWidth = 2;
        c.fillRect(it.x - size / 2, y - size / 2, size, size); c.strokeRect(it.x - size / 2, y - size / 2, size, size);
        if (k > .9) spray(it.x, b.y + 10, 3, color, { speed:4, size:5, life:14, g:.2 });
      }
    });
  }
  function aura(p, color, dur = 600, up = true) {
    return draw(dur, () => {
      for (let i = 0; i < 3; i++) {
        const x = p.x + (Math.random() - .5) * 70, y = p.y + 20 - Math.random() * 30;
        spray(x, y, 1, color, { speed:2.5, size:6, life:22, dir:up ? -Math.PI / 2 : Math.PI / 2, spread:.4 });
      }
    });
  }
  function stream(a, b, colors, dur = 700, spread = .25, speed = 9) {
    const dir = Math.atan2(b.y - a.y, b.x - a.x), dist = Math.hypot(b.x - a.x, b.y - a.y);
    return draw(dur, t => {
      if (t > .85) return;
      spray(a.x, a.y, 5, colors, { speed, size:9, life:Math.round(dist / speed / .65), dir, spread, drag:1 });
    }).then(() => spray(b.x, b.y, 24, colors, { speed:5, size:8, life:24 }));
  }
  function eruption(b, colors, dur = 900) {
    return draw(dur, (t, c) => {
      for (let i = 0; i < 5; i++) {
        const k = Math.min(1, t * 2.5 - i * .15); if (k <= 0) continue;
        const x = b.x + (i - 2) * 26, h = 140 * ease(k) * (1 - Math.max(0, t - .7) / .3);
        c.fillStyle = colors[i % colors.length]; c.fillRect(x - 10, b.y + 30 - h, 20, h);
        c.fillStyle = '#fff6b0'; c.fillRect(x - 4, b.y + 30 - h, 8, h);
      }
      spray(b.x + (Math.random() - .5) * 120, b.y + 20, 2, colors, { speed:4, size:8, life:24, dir:-Math.PI / 2, spread:.6 });
    });
  }
  function barrier(p, color, dur = 700) {
    return draw(dur, (t, c) => {
      const r = 60 * ease(Math.min(1, t * 3)); c.globalAlpha = t > .7 ? (1 - t) / .3 : .9;
      c.strokeStyle = color; c.lineWidth = 4; c.fillStyle = color + '33';
      c.beginPath();
      for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; c.lineTo(p.x + Math.cos(a) * r, p.y - 10 + Math.sin(a) * r); }
      c.fill(); c.stroke();
    });
  }
  function cracks(b, dur = 700) {
    const lines = Array.from({ length:7 }, () => { const a = Math.random() * Math.PI * 2; return [a, 60 + Math.random() * 90]; });
    return draw(dur, (t, c) => {
      c.strokeStyle = '#3a2612'; c.lineWidth = 4; c.globalAlpha = t > .7 ? (1 - t) / .3 : 1;
      for (const [a, len] of lines) {
        c.beginPath(); c.moveTo(b.x, b.y + 30);
        let x = b.x, y = b.y + 30; const k = ease(Math.min(1, t * 2));
        for (let i = 1; i <= 4; i++) { x = b.x + Math.cos(a) * len * k * i / 4 + (i % 2 ? 6 : -6); y = b.y + 30 + Math.sin(a) * len * .4 * k * i / 4; c.lineTo(x, y); }
        c.stroke();
      }
    });
  }
  function flash(color = '#fff', a = .6, dur = 250) {
    return draw(dur, (t, c) => { c.globalAlpha = a * (1 - t); c.fillStyle = color; c.fillRect(0, 0, W, H); });
  }
  function jaws(b, color, dur = 420) {
    return draw(dur, (t, c) => {
      const k = Math.min(1, t * 2.2), gap = 50 * (1 - ease(k));
      c.fillStyle = color; c.strokeStyle = '#fff'; c.lineWidth = 2;
      for (const s of [-1, 1]) {
        const y = b.y + s * (gap + 8);
        c.beginPath(); c.moveTo(b.x - 50, y);
        for (let i = 0; i <= 5; i++) c.lineTo(b.x - 50 + i * 20, y + (i % 2 ? -s * 16 : 0));
        c.lineTo(b.x + 50, y + s * 18); c.lineTo(b.x - 50, y + s * 18); c.closePath(); c.fill(); c.stroke();
      }
    });
  }
  const shapes = {
    crescent: col => c => { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 18, -1.2, 1.2); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); },
    shuriken: (col, s = 14) => (c, t) => {
      c.rotate(t * 30); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .35 : s; const a = i / 8 * Math.PI * 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-2, -2, 4, 4);
    },
    shard: col => c => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, 0); c.lineTo(-10, -7); c.lineTo(-6, 0); c.lineTo(-10, 7); c.closePath(); c.fill(); c.stroke(); },
  };
  return { draw, spray, bolt, beam, orb, proj, slash, rings, travelRings, spikes, fall, aura, stream, eruption, barrier, cracks, flash, jaws, shapes, lerp };
}

/* 트레이너 픽셀 초상화 (공용) */
const PORTRAIT = {
  ash: { pal:{ r:'#d8322a', w:'#ffffff', g:'#2a9a48', k:'#1a1a1a', s:'#f4c49a', e:'#2a1a10', m:'#b05040', b:'#2a5ad8', W:'#f0f0f0' },
    px:['................','....rrrrrrrr....','...rrrwwwwrrr...','..rrrrwggwrrrr..','..rrrrrrrrrrrr..','.kkrrrrrrrrrrkk.','kkkrrrrrrrrrrrkk',
        '.kkkkkkkkkkkkkk.','.kkssssssssssk..','..kseessseesssk.','..kssssssssssk..','...sssssmmsss...','....ssssssss....','...bbbWWWWbbb...','..bbbbWbbWbbbb..','.bbbbbbbbbbbbbb.'] },
  alain: { pal:{ n:'#22304a', s:'#f0c8a0', e:'#20304a', m:'#a05040', c:'#5ac8e8', d:'#1a1a22' },
    px:['....nn..nn......','...nnnnnnnn.n...','..nnnnnnnnnnn...','.nnnnnnnnnnnnn..','.nnnnnnnnnnnnnn.','.nnnsssnnsssnn..','..nsssssssssn...',
        '..nseessseesn...','..nssssssssss...','...sssssmssss...','....ssssssss....','..ccccccccccc...','.cccccccccccccc.','.dddccdddddcddd.','.ddddddcddddddd.','dddddddddddddddd'] }
};
function portrait(key) {
  const p = PORTRAIT[key], c = document.createElement('canvas'); c.width = c.height = 16;
  const x = c.getContext('2d');
  p.px.forEach((row, y) => [...row].forEach((ch, i) => { if (p.pal[ch]) { x.fillStyle = p.pal[ch]; x.fillRect(i, y, 1, 1); } }));
  return c;
}
