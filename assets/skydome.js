/* skydome.js — 오늘 밤 하늘 레이더 (Canvas)
 * 왼쪽: 방위각·고도 원형 돔 (복사점·달·은하수 중심)
 * 아래: 시간대별 관측 적합도와 구름량
 * radar.js 가 계산을 끝낼 때마다 'msr:sky' 이벤트로 값을 받아 그린다.
 */
(function () {
  'use strict';

  var A = window.Astro;
  var D = window.SR_DATA;
  var cvs = document.getElementById('dome-canvas');
  var chart = document.getElementById('dome-chart');
  if (!A || !D || !cvs) return;

  var LANG = (document.documentElement.getAttribute('lang') || 'ko').slice(0, 2) === 'en' ? 'en' : 'ko';
  var T = {
    ko: {
      zenith: '천정 · ALT 90', horizon: '지평선 · ALT 0',
      below: '지평선 아래', radiant: '복사점', moon: '달', core: '은하수 중심',
      placeholder: '기상 데이터를 기다리는 중',
      noData: '예보 없음', best: '최적 시간대', hourShort: '시',
      dirs: ['북', '북동', '동', '남동', '남', '남서', '서', '북서']
    },
    en: {
      zenith: 'ZENITH · ALT 90', horizon: 'HORIZON · ALT 0',
      below: 'below horizon', radiant: 'Radiant', moon: 'Moon', core: 'Galactic core',
      placeholder: 'Waiting for weather data',
      noData: 'no forecast', best: 'Best window', hourShort: '',
      dirs: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    }
  }[LANG];

  var sky = null;              // 최신 판독값
  var theme = {};              // CSS 변수에서 읽은 색
  var sweep = -Math.PI / 2;    // 레이더 스윕 각도
  var pointer = null;          // 돔 위 포인터 좌표
  var pointerAt = 0;
  var raf = null;
  var lastFrame = 0;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function css(name) {
    return getComputedStyle(document.body).getPropertyValue(name).trim() || '#888';
  }
  function readTheme() {
    theme = {
      bg: css('--bg'), panel: css('--bg-1'), panel2: css('--bg-2'),
      ink: css('--ink'), ink2: css('--ink-2'), ink3: css('--ink-3'), ink4: css('--ink-4'),
      line: css('--line'), line2: css('--line-2'), gold: css('--gold'), blue: css('--blue'),
      mw: css('--mw'), moon: css('--moon'), bad: css('--bad')
    };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function round(v) { return Math.round(v); }

  /* 적도좌표 → 돔 좌표 */
  function pos(cx, cy, R, az, alt) {
    var a = (az - 90) * Math.PI / 180;
    var r = R * (1 - clamp(alt, 0, 90) / 90);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), r: r };
  }
  function dirLabel(az) {
    return T.dirs[Math.round(A.norm360(az) / 45) % 8];
  }

  /* 별밭 — 매번 같은 자리에 찍히도록 고정 난수 */
  var STARS = (function () {
    var out = [];
    var seed = 20261214;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var i = 0; i < 130; i++) {
      out.push({ r: Math.sqrt(rnd()) * 0.975, a: rnd() * Math.PI * 2, s: 0.4 + rnd() * 0.9, o: 0.08 + rnd() * 0.34 });
    }
    return out;
  }());

  function label(ctx, text, x, y, color, align) {
    ctx.fillStyle = color;
    ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  function tag(ctx, text, x, y, color, prefer) {
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    var w = ctx.measureText(text).width + 12;
    var h = 17;
    var bx = x, by = y - h / 2;
    if (prefer === 'left') bx = x - w;
    var box = { x: bx, y: by, w: w, h: h };
    ctx.fillStyle = theme.panel2;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.strokeStyle = theme.line2;
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);
    label(ctx, text, box.x + 6, box.y + h / 2 + 0.5, color);
    return box;
  }

  function drawDome() {
    var w = cvs.clientWidth;
    var h = cvs.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
      cvs.width = Math.round(w * dpr);
      cvs.height = Math.round(h * dpr);
    }
    var ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var cx = w / 2, cy = h / 2;
    var R = Math.min(w, h) / 2 - 26;

    /* 별밭 */
    for (var i = 0; i < STARS.length; i++) {
      var s = STARS[i];
      ctx.globalAlpha = s.o;
      ctx.fillStyle = theme.ink2;
      ctx.fillRect(cx + Math.cos(s.a) * s.r * R, cy + Math.sin(s.a) * s.r * R, s.s, s.s);
    }
    ctx.globalAlpha = 1;

    /* 고도 원 30° · 60° */
    ctx.lineWidth = 1;
    [30, 60].forEach(function (alt) {
      var r = R * (1 - alt / 90);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = theme.line;
      ctx.stroke();
      label(ctx, alt + '°', cx + 4, cy - r - 6, theme.ink4);
    });

    /* 방위축 */
    ctx.strokeStyle = theme.line;
    ctx.beginPath();
    ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
    ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
    ctx.stroke();

    /* 지평선 + 방위 눈금 */
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = theme.line2;
    ctx.lineWidth = 1;
    ctx.stroke();

    for (var d = 0; d < 360; d += 5) {
      var rad = (d - 90) * Math.PI / 180;
      var len = d % 45 === 0 ? 6 : d % 15 === 0 ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * (R + 1), cy + Math.sin(rad) * (R + 1));
      ctx.lineTo(cx + Math.cos(rad) * (R + 1 + len), cy + Math.sin(rad) * (R + 1 + len));
      ctx.strokeStyle = d % 45 === 0 ? theme.line2 : theme.line;
      ctx.stroke();
    }
    ['0', '90', '180', '270'].forEach(function (d, idx) {
      var rad = (Number(d) - 90) * Math.PI / 180;
      var word = T.dirs[idx * 2];
      var lx = cx + Math.cos(rad) * (R + 14);
      var ly = cy + Math.sin(rad) * (R + 13);
      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = theme.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(word, lx, ly);
    });

    /* 천정 표시 */
    ctx.strokeStyle = theme.line2;
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy); ctx.lineTo(cx + 3, cy);
    ctx.moveTo(cx, cy - 3); ctx.lineTo(cx, cy + 3);
    ctx.stroke();
    label(ctx, T.zenith, 10, 12, theme.ink4, 'left');

    if (!sky || !sky.moon) {
      label(ctx, T.placeholder, cx, cy + R - 18, theme.ink4, 'center');
      drawSweep(ctx, cx, cy, R);
      return;
    }

    /* 은하수 중심 */
    var mw = sky.mw;
    if (mw) {
      var mp = pos(cx, cy, R, mw.az, Math.max(0, mw.alt));
      ctx.save();
      if (mw.alt <= 0) ctx.globalAlpha = 0.45;
      ctx.translate(mp.x, mp.y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = theme.mw;
      ctx.lineWidth = 1;
      ctx.strokeRect(-3.5, -3.5, 7, 7);
      ctx.restore();
      ctx.globalAlpha = 1;
      var mwText = mw.alt > 0
        ? T.core + ' ' + round(mw.alt) + '°'
        : T.core + ' ' + T.below;
      tag(ctx, mwText, mp.x + 8, mp.y - 12, theme.mw, mp.x > cx + 30 ? 'left' : 'right');
    }

    /* 달 */
    var moon = sky.moon;
    var mo = pos(cx, cy, R, moon.az, Math.max(0, moon.alt));
    ctx.save();
    if (moon.alt <= 0) ctx.globalAlpha = 0.45;
    var litR = 2.6 + 3.4 * clamp(moon.fraction, 0, 1);
    ctx.beginPath();
    ctx.arc(mo.x, mo.y, litR, 0, Math.PI * 2);
    ctx.fillStyle = theme.moon;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mo.x, mo.y, 6.5, 0, Math.PI * 2);
    ctx.strokeStyle = theme.line2;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
    tag(ctx, T.moon + ' ' + round(moon.percent) + '%' + (moon.alt > 0 ? ' · ' + round(moon.alt) + '°' : ' · ' + T.below),
      mo.x + 8, mo.y + 13, theme.ink2, mo.x > cx + 30 ? 'left' : 'right');

    /* 유성우 복사점 */
    var sh = sky.shower;
    if (sh) {
      var rp = pos(cx, cy, R, sh.az, Math.max(0, sh.alt));
      ctx.save();
      if (sh.alt <= 0) ctx.globalAlpha = 0.5;
      /* 복사점에서 뻗는 유성 궤적 */
      var angs = [-2.5, -1.4, -0.35, 0.7, 1.8, 2.7];
      ctx.strokeStyle = theme.gold;
      ctx.lineWidth = 1;
      for (var k = 0; k < angs.length; k++) {
        var a0 = angs[k];
        var r0 = 9, r1 = 9 + 9 + (k % 3) * 6;
        ctx.globalAlpha = sh.alt <= 0 ? 0.2 : 0.42;
        ctx.beginPath();
        ctx.moveTo(rp.x + Math.cos(a0) * r0, rp.y + Math.sin(a0) * r0);
        ctx.lineTo(rp.x + Math.cos(a0) * r1, rp.y + Math.sin(a0) * r1);
        ctx.stroke();
      }
      ctx.globalAlpha = sh.alt <= 0 ? 0.5 : 1;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = theme.gold;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = theme.gold;
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
      var txt = sh.name + ' · ' + dirLabel(sh.az) + ' ' + round(sh.az) + '°';
      if (!(sh.alt > 0)) txt += ' / ' + T.below;
      tag(ctx, txt, rp.x + 10, rp.y - 16, theme.gold, rp.x > cx + 60 ? 'left' : 'right');
    }

    drawSweep(ctx, cx, cy, R);

    /* 포인터 판독 */
    if (pointer && Date.now() - pointerAt < 4000) {
      var dx = pointer.x - cx, dy = pointer.y - cy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= R + 2) {
        var paz = A.norm360(Math.atan2(dy, dx) * 180 / Math.PI + 90);
        var palt = Math.max(0, 90 * (1 - dist / R));
        ctx.strokeStyle = theme.gold;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy); ctx.lineTo(pointer.x, pointer.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        label(ctx, dirLabel(paz) + ' ' + round(paz) + '° · ' + round(palt) + '°',
          clamp(pointer.x, 40, w - 40), clamp(pointer.y - 12, 10, h - 10), theme.gold, 'center');
      }
    }
  }

  function drawSweep(ctx, cx, cy, R) {
    ctx.save();
    ctx.lineWidth = 1;
    for (var i = 0; i < 8; i++) {
      var a = sweep - i * 0.022;
      ctx.globalAlpha = 0.16 * (1 - i / 8);
      ctx.strokeStyle = theme.gold;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8);
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChart() {
    if (!chart) return;
    var w = chart.clientWidth;
    var h = chart.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (chart.width !== Math.round(w * dpr) || chart.height !== Math.round(h * dpr)) {
      chart.width = Math.round(w * dpr);
      chart.height = Math.round(h * dpr);
    }
    var ctx = chart.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var rows = sky && sky.rows ? sky.rows : [];
    var top = 4, bottom = h - 14;
    var innerH = bottom - top;

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach(function (f) {
      var y = top + innerH * f;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    });
    ctx.strokeStyle = theme.line2;
    ctx.beginPath();
    ctx.moveTo(0, bottom + 0.5);
    ctx.lineTo(w, bottom + 0.5);
    ctx.stroke();

    if (!rows.length) {
      label(ctx, T.placeholder, w / 2, top + innerH / 2, theme.ink4, 'center');
      label(ctx, '18', 10, h - 6, theme.ink4, 'center');
      return;
    }

    var n = rows.length;
    var slot = w / n;
    var bw = Math.max(2, Math.min(9, slot - 2));

    rows.forEach(function (r, i) {
      var x = i * slot + (slot - bw) / 2;
      if (r.score === null) {
        ctx.fillStyle = theme.line;
        ctx.fillRect(x, bottom - 2, bw, 2);
        return;
      }
      var inBest = sky.best && r.ms >= sky.best.start && r.ms < sky.best.end;
      var hgt = Math.max(1.5, (r.score / 100) * innerH);
      ctx.fillStyle = r.score >= 70 ? theme.gold : r.score >= 45 ? theme.blue : theme.bad;
      ctx.globalAlpha = inBest ? 0.95 : 0.4;
      ctx.fillRect(x, bottom - hgt, bw, hgt);
      ctx.globalAlpha = 1;
    });

    /* 구름량 선 */
    ctx.beginPath();
    var started = false;
    rows.forEach(function (r, i) {
      if (r.cloud === null) { started = false; return; }
      var x = i * slot + slot / 2;
      var y = bottom - (r.cloud / 100) * innerH;
      if (!started) { ctx.moveTo(x, y); started = true; } else { ctx.lineTo(x, y); }
    });
    ctx.strokeStyle = theme.blue;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.9;
    ctx.stroke();
    ctx.globalAlpha = 1;

    /* 시각 눈금 */
    var step = n > 12 ? 3 : n > 8 ? 2 : 1;
    rows.forEach(function (r, i) {
      if (r.h % step !== 0) return;
      var x = i * slot + slot / 2;
      label(ctx, pad(r.h), x, h - 6, theme.ink4, 'center');
    });
  }

  function drawAll() { readTheme(); drawDome(); drawChart(); }

  function updateReadout() {
    if (!sky) return;
    function set(key, value, note, cls) {
      var el = document.querySelector('[data-row="' + key + '"]');
      if (!el) return;
      var v = el.querySelector('.dread__v');
      var nEl = el.querySelector('.dread__n');
      if (v) v.textContent = value;
      if (nEl) nEl.textContent = note;
      if (cls !== undefined) el.classList.toggle('dread--gold', !!cls);
    }
    var sh = sky.shower;
    if (sh) {
      set('radiant', sh.name, dirLabel(sh.az) + ' ' + round(sh.az) + '° · ' + (sh.alt > 0 ? round(sh.alt) + '°' : T.below), true);
    }
    if (sky.moon) {
      set('moon', round(sky.moon.percent) + '%', dirLabel(sky.moon.az) + ' ' + round(sky.moon.az) + '° · ' + (sky.moon.alt > 0 ? round(sky.moon.alt) + '°' : T.below));
    }
    if (sky.mw) {
      set('mw', sky.mw.alt > 0 ? round(sky.mw.alt) + '°' : T.below, dirLabel(sky.mw.az) + ' ' + round(sky.mw.az) + '°');
    }
    if (sky.best) {
      set('best', sky.best.text, sky.best.avg + ' / 100');
    }
    var timeEl = document.getElementById('dome-time');
    if (timeEl) timeEl.textContent = sky.stamp;
    var live = document.getElementById('dome-live');
    if (live) live.textContent = sky.label;
    cvs.setAttribute('aria-label', sky.aria);
  }

  /* 애니메이션 */
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (ts - lastFrame < 42) return;
    lastFrame = ts;
    sweep += 0.011;
    if (sweep > Math.PI * 2) sweep -= Math.PI * 2;
    drawDome();
  }
  function start() {
    if (raf || reduced) return;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }

  document.addEventListener('msr:sky', function (ev) {
    sky = ev.detail || null;
    updateReadout();
    drawAll();
  });
  document.addEventListener('msr:mode', drawAll);

  if (cvs) {
    cvs.addEventListener('pointermove', function (e) {
      var r = cvs.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      pointerAt = Date.now();
      if (reduced) drawDome();
    });
    cvs.addEventListener('pointerleave', function () { pointer = null; drawDome(); });
    cvs.addEventListener('pointerdown', function (e) {
      var r = cvs.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      pointerAt = Date.now();
      drawDome();
    });
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawAll, 120);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  readTheme();
  drawAll();
  start();
}());
