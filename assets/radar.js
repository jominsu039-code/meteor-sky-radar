/* radar.js — 관측 판독기·유성우 일정·관측지 표의 화면 로직
 * 외부 라이브러리 없음. astro.js(천문 계산)와 data.js(유성우·관측지 데이터)를 쓴다.
 */
(function () {
  'use strict';

  var A = window.Astro;
  var D = window.SR_DATA;
  if (!A || !D) return;

  var LANG = (document.documentElement.getAttribute('lang') || 'ko').slice(0, 2) === 'en' ? 'en' : 'ko';

  var T = {
    ko: {
      locDefault: '서울',
      gradeGood: '최적', gradeFair: '보통', gradeBad: '관측 어려움',
      verdictGood: '오늘 밤은 별똥별 보기 좋은 하늘입니다',
      verdictFair: '구름과 달빛을 피할 시간대를 골라야 합니다',
      verdictBad: '오늘 밤은 관측이 어렵습니다',
      noNight: '관측할 수 있는 야간이 없습니다',
      bestWindow: '최적 시간대', bestWindowLow: '가장 나은 시간대', bestScore: '최고 점수', tonightScore: '오늘 밤 점수', nightLen: '관측 가능 시간',
      loading: '기상 데이터를 불러오는 중입니다…',
      err: '기상 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
      errHint: '천문 계산(달 위상·월출·월몰)은 기상 데이터 없이도 아래에 표시됩니다.',
      cloud: '구름량 평균', precip: '강수확률 최대', vis: '시정 평균', temp: '기온',
      dew: '이슬점 여유', moon: '달 조명', moonrise: '월출', moonset: '월몰',
      dusk: '천문박명 종료', dawn: '천문박명 시작', mw: '은하수 중심 최고 고도',
      moonImpactNone: '없음', moonImpactLow: '낮음', moonImpactMid: '보통', moonImpactHigh: '높음',
      moonSetBefore: '달이 어두워지기 전에 짐', moonNeverRise: '오늘 밤 달 뜨지 않음',
      moonAbsent: '최적 시간대에 달이 없습니다', mwNone: '지평선 아래', moonAge: '월령',
      nowPeak: '지금 극대', peakPassed: '극대 시각',
      hour: '시각', score: '점수', judge: '판정', moonAlt: '달 고도', noData: '자료 없음',
      twilight: '박명', unitHour: '시간', unitMin: '분', hourShort: '시',
      tblCap: '시간별 판독값. 구름·강수·시정은 Open-Meteo 1시간 단위 예보, 달 고도와 점수는 이 사이트에서 계산합니다.',
      basis: '판독 기준', basisBody: '구름 70%, 달빛 12%, 강수확률 10%, 시정 8%를 가중해 100점으로 환산하고, 구름이 70%를 넘으면 0.7을 곱합니다. 70점 이상 최적, 45~69점 보통, 44점 이하는 관측 어려움입니다. 달이 지평선 위에 있으면 조명 비율과 고도에 따라 달빛 점수의 75%까지 감점합니다.',
      mwAbove: '은하수 중심부가 {alt}°까지 오릅니다', mwBelow: '오늘 밤 은하수 중심부는 지평선 아래에 머뭅니다',
      mwNote: '은하수 중심(궁수자리 방향)은 한국에서 3월 말에 새벽 동쪽으로 올라오기 시작해 7~8월 자정 무렵 남쪽 하늘에서 가장 높습니다.',
      srcNote: '기상: Open-Meteo · 유성우: IMO 2026/2027 Yearbook · 달·태양 위치와 월출·월몰: 브라우저에서 직접 계산',
      updated: '조회', now: '지금', next: '다음 극대', inDays: '일', inHours: '시간', inMins: '분', inSecs: '초',
      peakAt: '극대', active: '활동 중', soon: '곧', radiant: '복사점', moonPeak: '극대 달 조명',
      lunarGood: '달빛 적음', lunarMid: '달빛 보통', lunarBad: '달빛 강함',
      tonightRadiant: '오늘 23시 복사점', belowHorizon: '지평선 아래', predicted: '예상',
      tzNote: '표의 시각은 선택한 위치의 현지 시각입니다',
      spotsAll: '전체', useHere: '이곳으로 판독', drive: '이동', altitude: '고도', bortle: '보틀 등급',
      count: '곳', spotBtn: '판독기에 넣기',
      geo: '현재 위치 사용', geoErr: '위치를 가져오지 못했습니다. 브라우저 위치 권한을 확인해 주세요.',
      custom: '직접 입력', selectLoc: '관측지', dateToday: '오늘 밤', dateTomorrow: '내일 밤',
      run: '판독하기', runAgain: '다시 판독', lat: '위도', lon: '경도',
      noDataRow: '예보 범위를 벗어난 시간입니다',
      sunBelow: '태양 고도', nightSpan: '밤 길이'
    },
    en: {
      locDefault: 'Seoul',
      gradeGood: 'Excellent', gradeFair: 'Fair', gradeBad: 'Poor',
      verdictGood: 'Clear enough for a good meteor night',
      verdictFair: 'Pick the hours that dodge cloud and moonlight',
      verdictBad: 'A difficult night to observe',
      noNight: 'No observable night at this location',
      bestWindow: 'Best window', bestWindowLow: 'Least bad window', bestScore: 'Peak score', tonightScore: "Tonight's score", nightLen: 'Dark hours',
      loading: 'Loading weather data…',
      err: 'Could not load the weather data. Please try again in a moment.',
      errHint: 'The astronomy below (moon phase, rise and set) still works without weather.',
      cloud: 'Mean cloud cover', precip: 'Max precipitation', vis: 'Mean visibility', temp: 'Temperature',
      dew: 'Dew margin', moon: 'Moon lit', moonrise: 'Moonrise', moonset: 'Moonset',
      dusk: 'Astronomical dusk', dawn: 'Astronomical dawn', mw: 'Galactic core max altitude',
      moonImpactNone: 'none', moonImpactLow: 'low', moonImpactMid: 'moderate', moonImpactHigh: 'high',
      moonSetBefore: 'Moon sets before dark', moonNeverRise: 'Moon stays down tonight',
      moonAbsent: 'No Moon during the best hours', mwNone: 'below the horizon', moonAge: 'Moon age',
      nowPeak: 'PEAKING NOW', peakPassed: 'Peak time',
      hour: 'Hour', score: 'Score', judge: 'Verdict', moonAlt: 'Moon alt', noData: 'no data',
      twilight: 'twilight', unitHour: 'h', unitMin: 'min', hourShort: '',
      tblCap: 'Hour-by-hour readout. Cloud, precipitation and visibility are hourly Open-Meteo forecasts; moon altitude and score are computed here.',
      basis: 'How the score works', basisBody: 'Weighted 100-point scale: cloud 70%, moonlight 12%, precipitation 10%, visibility 8%, with a 0.7 multiplier once cloud passes 70%. 70+ is excellent, 45–69 fair, 44 or less poor. A Moon above the horizon costs up to 75% of the moonlight weight depending on how lit and how high it is.',
      mwAbove: 'The galactic core rises to {alt}°', mwBelow: 'The galactic core stays below the horizon tonight',
      mwNote: 'The core (towards Sagittarius) starts rising in the pre-dawn east in late March in Korea and is highest due south around midnight in July and August.',
      srcNote: 'Weather: Open-Meteo · Showers: IMO 2026/2027 calendar · Sun and Moon positions computed in your browser',
      updated: 'Updated', now: 'now', next: 'Next peak', inDays: 'days', inHours: 'hrs', inMins: 'min', inSecs: 'sec',
      peakAt: 'Peak', active: 'Active', soon: 'Soon', radiant: 'Radiant', moonPeak: 'Moon at peak',
      lunarGood: 'Little moonlight', lunarMid: 'Some moonlight', lunarBad: 'Strong moonlight',
      tonightRadiant: 'Radiant at 23:00', belowHorizon: 'below horizon', predicted: 'estimated',
      tzNote: 'Times in the table are local to the selected location',
      spotsAll: 'All', useHere: 'Read this spot', drive: 'Drive', altitude: 'Altitude', bortle: 'Bortle',
      count: 'spots', spotBtn: 'Use in the reader',
      geo: 'Use my location', geoErr: 'Could not get your location. Check the browser permission.',
      custom: 'Coordinates', selectLoc: 'Location', dateToday: 'Tonight', dateTomorrow: 'Tomorrow night',
      run: 'Read the sky', runAgain: 'Run again', lat: 'Latitude', lon: 'Longitude',
      noDataRow: 'Outside the forecast range',
      sunBelow: 'Sun altitude', nightSpan: 'Night length'
    }
  };
  var t = T[LANG];

  var PHASES = {
    ko: ['삭', '초승달', '상현달', '차오르는 보름달', '보름달', '기우는 보름달', '하현달', '그믐달'],
    en: ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent']
  };

  /* ---------------------------------------------------------------- 도우미 */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function round(v, d) { var p = Math.pow(10, d || 0); return Math.round(v * p) / p; }

  function localParts(ms, offset) {
    var d = new Date(ms + offset);
    return {
      y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(),
      h: d.getUTCHours(), mi: d.getUTCMinutes(), wd: d.getUTCDay()
    };
  }
  function hm(ms, offset) {
    if (ms === null || ms === undefined) return '—';
    var p = localParts(ms, offset);
    return pad(p.h) + ':' + pad(p.mi);
  }
  function ymd(ms, offset) {
    var p = localParts(ms, offset);
    return p.y + '-' + pad(p.m) + '-' + pad(p.d);
  }
  function dateLabel(ms, offset) {
    var p = localParts(ms, offset);
    if (LANG === 'en') {
      var mn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return p.d + ' ' + mn[p.m - 1];
    }
    return p.m + '월 ' + p.d + '일';
  }
  function localMs(y, m, d, h, mi) { return Date.UTC(y, m - 1, d, h || 0, mi || 0); }

  /* 초승/보름 판정 */
  function phaseIndex(elong) {
    var i = Math.round(elong / 45) % 8;
    return i < 0 ? i + 8 : i;
  }
  function moonIcon(fraction, waxing) {
    var R = 10, k = 1 - 2 * fraction, pts = [], i, u, x, y;
    for (i = 0; i <= 24; i++) { // 오른쪽 테두리(위→아래)
      u = -Math.PI / 2 + Math.PI * i / 24;
      x = R * Math.cos(u) * (waxing ? 1 : -1);
      y = R * Math.sin(u);
      pts.push(round(x, 2) + ',' + round(y, 2));
    }
    for (i = 0; i <= 24; i++) { // 명암 경계(아래→위)
      u = Math.PI / 2 - Math.PI * i / 24;
      x = k * R * Math.cos(u) * (waxing ? 1 : -1);
      y = R * Math.sin(u);
      pts.push(round(x, 2) + ',' + round(y, 2));
    }
    return '<svg class="moon__icon" viewBox="-11 -11 22 22" role="img" aria-hidden="true">' +
      '<circle r="10" class="moon__disc"/>' +
      '<polygon points="' + pts.join(' ') + '" class="moon__shade"/></svg>';
  }

  /* ---------------------------------------------------------------- 상태 */
  var state = {
    lat: 37.5665, lon: 126.9780, label: t.locDefault,
    offset: 9 * 3600000, tz: 'Asia/Seoul',
    dayOffset: 0,            // 0 = 오늘, 1 = 내일
    data: null,
    rows: [],
    best: null,
    moon: null,
    mw: null,
    sun: null,
    busy: false,
    reqId: 0
  };

  /* ---------------------------------------------------------------- 기상 */
  var API = 'https://api.open-meteo.com/v1/forecast';
  var HOURLY = 'cloud_cover,precipitation_probability,visibility,temperature_2m,dew_point_2m,wind_speed_10m,relative_humidity_2m';

  function fetchWeather(lat, lon) {
    var url = API + '?latitude=' + lat.toFixed(4) + '&longitude=' + lon.toFixed(4) +
      '&hourly=' + HOURLY + '&timezone=auto&forecast_days=4';
    return fetch(url, { headers: { 'Accept': 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }

  /* ---------------------------------------------------------------- 계산 */
  /* 선택한 위치·날짜의 밤: 일몰 → 다음 날 일출 */
  function nightBounds(offset, dayOffset) {
    var nowLocal = localParts(Date.now(), offset);
    var base = localMs(nowLocal.y, nowLocal.m, nowLocal.d, 12, 0) - offset + dayOffset * 86400000;
    var set = A.sunCrossings(base, base + 16 * 3600000, state.lat, state.lon, -0.833, 2).set;
    if (!set) return null;
    var rise = A.sunCrossings(set + 2 * 60000, set + 16 * 3600000, state.lat, state.lon, -0.833, 2).rise;
    var dusk = A.sunCrossings(set, set + 6 * 3600000, state.lat, state.lon, -18, 1).set;
    var dawn = A.sunCrossings(set + 60000, set + 14 * 3600000, state.lat, state.lon, -18, 1).rise;
    return { set: set, rise: rise, dusk: dusk, dawn: dawn };
  }

  function scoreOf(r) {
    var cloudF = 1 - clamp(r.cloud, 0, 100) / 100;
    var precipF = 1 - clamp(r.precip, 0, 100) / 100;
    var visF = r.vis === null ? 0.7 : clamp(r.vis / 25000, 0, 1);
    var moonF = 1;
    if (r.moonAlt > 0 && r.illum !== null) {
      moonF = 1 - 0.75 * (r.illum / 100) * clamp(r.moonAlt / 40, 0, 1);
    }
    var raw = 100 * (0.70 * cloudF + 0.12 * moonF + 0.10 * precipF + 0.08 * visF);
    /* 구름이 70%를 넘으면 하늘을 볼 수 없다고 보고 추가 감점 */
    if (r.cloud >= 70) raw *= 0.7;
    return Math.round(raw);
  }

  var DIRS_KO = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  var DIRS_EN = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function compass(az) {
    var d = (LANG === 'ko' ? DIRS_KO : DIRS_EN)[Math.round(az / 45) % 8];
    return d;
  }

  function gradeOf(score) {
    if (score >= 70) return { key: 'good', label: t.gradeGood, cls: 'is-good', badge: 'badge--good' };
    if (score >= 45) return { key: 'fair', label: t.gradeFair, cls: 'is-warn', badge: 'badge--warn' };
    return { key: 'bad', label: t.gradeBad, cls: 'is-bad', badge: 'badge--bad' };
  }

  function buildRows(offset, bounds, hourly) {
    var idx = {};
    hourly.time.forEach(function (s, i) { idx[s] = i; });
    var rows = [];
    var numv = function (v) { var n = Number(v); return (v === null || v === undefined || !isFinite(n)) ? null : n; };
    var start = Math.ceil((bounds.set + 1) / 3600000) * 3600000;
    for (var tt = start; tt < bounds.rise; tt += 3600000) {
      var p = localParts(tt, offset);
      var key = p.y + '-' + pad(p.m) + '-' + pad(p.d) + 'T' + pad(p.h) + ':00';
      var i = idx[key];
      var sunAlt = A.sunHorizon(tt, state.lat, state.lon).alt;
      var mAlt = A.moonHorizon(tt, state.lat, state.lon).alt;
      var r = {
        ms: tt, key: key, h: p.h,
        illum: state.moon ? state.moon.percent : null,
        cloud: i === undefined ? null : numv(hourly.cloud_cover[i]),
        precip: i === undefined ? null : numv(hourly.precipitation_probability[i]),
        vis: i === undefined ? null : numv(hourly.visibility[i]),
        temp: i === undefined ? null : numv(hourly.temperature_2m[i]),
        dew: i === undefined ? null : numv(hourly.dew_point_2m[i]),
        wind: i === undefined ? null : numv(hourly.wind_speed_10m[i]),
        sunAlt: sunAlt, moonAlt: mAlt,
        mwAlt: A.skyHorizon(tt, state.lat, state.lon, D.milkyway.ra, D.milkyway.dec).alt,
        hasData: i !== undefined
      };
      r.dark = sunAlt <= -15;
      r.score = r.hasData && r.cloud !== null ? scoreOf(r) : null;
      rows.push(r);
    }
    return rows;
  }

  /* 가장 좋은 연속 시간대 */
  function bestWindow(rows) {
    var cand = rows.filter(function (r) { return r.dark && r.score !== null; });
    if (!cand.length) return null;
    var mean = cand.reduce(function (s, r) { return s + r.score; }, 0) / cand.length;
    var thr = Math.max(55, mean - 5);
    var best = null, run = [];
    var flush = function () {
      if (!run.length) return;
      var sum = run.reduce(function (s, r) { return s + r.score; }, 0);
      var avg = sum / run.length;
      if (!best || run.length > best.len || (run.length === best.len && avg > best.avg)) {
        best = { len: run.length, avg: Math.round(avg), start: run[0].ms, end: run[run.length - 1].ms + 3600000 };
      }
      run = [];
    };
    cand.forEach(function (r) {
      if (r.score >= thr) run.push(r); else flush();
    });
    flush();
    if (!best) {
      var top = cand.slice().sort(function (a, b) { return b.score - a.score; })[0];
      best = { len: 1, avg: top.score, start: top.ms, end: top.ms + 3600000 };
    }
    best.mean = Math.round(mean);
    return best;
  }

  /* ---------------------------------------------------------------- 렌더 */
  function setStrip(html) { var el = $('#strip'); if (el) el.innerHTML = html; }
  function setOut(html) { var el = $('#out'); if (el) el.innerHTML = html; }

  function renderLoading() {
    setOut('<div class="out out--empty" aria-live="polite">' + t.loading + '</div>');
    var s = $('#strip');
    if (s) s.classList.add('is-loading');
  }

  function renderAnalysis() {
    var out = $('#out');
    if (!out) return;
    var s = $('#strip');
    if (s) s.classList.remove('is-loading');

    if (!state.rows.length) {
      out.innerHTML = '<div class="out out--empty">' + t.noNight + '</div>';
      return;
    }
    var b = state.best;
    var mean = b ? b.mean : null;
    var g = mean === null ? gradeOf(0) : gradeOf(mean);
    var verdict = !b ? t.noNight : (g.key === 'good' ? t.verdictGood : g.key === 'fair' ? t.verdictFair : t.verdictBad);

    var darkRows = state.rows.filter(function (r) { return r.dark && r.hasData; });
    var clouds = darkRows.map(function (r) { return r.cloud; }).filter(function (v) { return v !== null; });
    var precs = darkRows.map(function (r) { return r.precip; }).filter(function (v) { return v !== null; });
    var viss = darkRows.map(function (r) { return r.vis; }).filter(function (v) { return v !== null; });
    var temps = darkRows.map(function (r) { return r.temp; }).filter(function (v) { return v !== null; });
    var dews = darkRows.filter(function (r) { return r.temp !== null && r.dew !== null; })
      .map(function (r) { return r.temp - r.dew; });

    var avg = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; };
    var cloudAvg = avg(clouds), precipMax = precs.length ? Math.max.apply(null, precs) : null;
    var visAvg = avg(viss), tempMin = temps.length ? Math.min.apply(null, temps) : null;
    var tempMax = temps.length ? Math.max.apply(null, temps) : null;
    var dewMin = dews.length ? Math.min.apply(null, dews) : null;

    var offset = state.offset;
    var mwBest = state.mw;

    var rows = [
      [t.cloud, cloudAvg === null ? '—' : round(cloudAvg, 0) + ' %'],
      [t.precip, precipMax === null ? '—' : precipMax + ' %'],
      [t.vis, visAvg === null ? '—' : round(visAvg / 1000, 1) + ' km'],
      [t.temp, tempMin === null ? '—' : round(tempMin, 1) + ' ~ ' + round(tempMax, 1) + ' °C'],
      [t.dew, dewMin === null ? '—' : round(dewMin, 1) + ' °C'],
      [t.bestWindow, b ? hm(b.start, offset) + '–' + hm(b.end, offset) + ' (' + b.len + t.unitHour + ')' : '—'],
      [t.dusk + ' / ' + t.dawn, (state.sun && state.sun.dusk ? hm(state.sun.dusk, offset) : '—') + ' / ' + (state.sun && state.sun.dawn ? hm(state.sun.dawn, offset) : '—')],
      [t.mw, mwBest && mwBest.alt > 0 ? round(mwBest.alt, 0) + '° (' + hm(mwBest.ms, offset) + ')' : t.mwNone]
    ];
    if (mean !== null && mean < 45) rows[5][0] = t.bestWindowLow;

    var m = state.moon;
    var moonPanel = '';
    if (m) {
      var phaseName = PHASES[LANG][phaseIndex(m.elong)];
      var impact = m.impact;
      var impactLabel = impact === 'none' ? t.moonImpactNone : impact === 'low' ? t.moonImpactLow : impact === 'mid' ? t.moonImpactMid : t.moonImpactHigh;
      var riseTxt = m.rise ? hm(m.rise, offset) : (m.neverRise ? t.moonNeverRise : '—');
      var setTxt = m.set ? hm(m.set, offset) : '—';
      moonPanel = '<div class="moon">' + moonIcon(m.fraction, m.waxing) +
        '<div class="moon__body"><div class="moon__title">' + phaseName + ' · ' + round(m.percent, 0) + '%</div>' +
        '<div class="moon__sub">' + (impact === 'none' ? (m.neverRise ? t.moonNeverRise : t.moonAbsent) : (LANG === 'ko' ? '달빛 영향 ' : 'Moonlight ') + impactLabel) + '</div>' +
        '<div class="moon__grid">' +
        '<div><span>' + t.moonrise + '</span><b>' + riseTxt + '</b></div>' +
        '<div><span>' + t.moonset + '</span><b>' + setTxt + '</b></div>' +
        '<div><span>' + t.moonAlt + '</span><b>' + round(m.maxAlt, 0) + '°</b></div>' +
        '<div><span>' + t.moonAge + '</span><b>' + round(m.age, 1) + (LANG === 'ko' ? '일' : ' d') + '</b></div>' +
        '</div></div></div>';
    }

    out.innerHTML =
      '<div class="out">' +
        '<div class="out__top">' +
          '<div><span class="out__top-k">' + t.tonightScore + ' · ' + dateLabel(state.rows[0].ms, offset) + '</span>' +
            '<div class="out__grade ' + g.cls + '">' + verdict + '</div></div>' +
          '<div class="out__score"><b>' + (mean === null ? '—' : mean) + '</b><span> / 100</span>' +
            '<em>' + g.label + '</em></div>' +
        '</div>' +
        '<div class="out__body">' +
          rows.map(function (r) {
            return '<div class="out__row"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
          }).join('') +
        '</div>' +
        '<div class="out__note">' + t.srcNote + ' · ' + t.updated + ' ' + hm(Date.now(), offset) + '</div>' +
      '</div>' + moonPanel + '<p class="note mt-2">' + t.mwNote + '</p>';

    renderHourTable();
    renderStrip(mean, g, b);
    renderShowerTable();
  }

  function renderStrip(mean, g, b) {
    var offset = state.offset;
    var darkRows = state.rows.filter(function (r) { return r.dark && r.hasData && r.cloud !== null; });
    var cloudAvg = darkRows.length ? round(darkRows.reduce(function (s, r) { return s + r.cloud; }, 0) / darkRows.length, 0) : null;
    var bestTxt = b ? (hm(b.start, offset) + '–' + hm(b.end, offset)) : '—';
    var m = state.moon;
    var moonTxt = m ? round(m.percent, 0) + ' %' : '—';
    var moonSub = m ? (m.set ? hm(m.set, offset) + ' ' + (LANG === 'ko' ? '짐' : 'set') : PHASES[LANG][phaseIndex(m.elong)]) : '';
    var cloudCls = cloudAvg === null ? '' : cloudAvg <= 25 ? 'is-good' : cloudAvg <= 60 ? '' : 'is-warn';
    var gradeCls = mean === null ? '' : g.key === 'good' ? 'is-good' : g.key === 'fair' ? 'is-warn' : 'is-bad';
    setStrip(
      '<div class="strip__cell"><span class="strip__k">' + t.tonightScore + '</span>' +
        '<div class="strip__v ' + gradeCls + '">' + (mean === null ? '—' : mean + ' / 100') + '</div>' +
        '<span class="strip__s">' + (mean === null ? t.noNight : g.label) + '</span></div>' +
      '<div class="strip__cell"><span class="strip__k">' + (mean !== null && mean < 45 ? t.bestWindowLow : t.bestWindow) + '</span>' +
        '<div class="strip__v">' + bestTxt + '</div>' +
        '<span class="strip__s">' + state.label + ' · ' + dateLabel(state.rows[0].ms, offset) + '</span></div>' +
      '<div class="strip__cell"><span class="strip__k">' + t.cloud + '</span>' +
        '<div class="strip__v ' + cloudCls + '">' + (cloudAvg === null ? '—' : cloudAvg + ' %') + '</div>' +
        '<span class="strip__s">' + (LANG === 'ko' ? '어두운 시간 평균' : 'mean over dark hours') + '</span></div>' +
      '<div class="strip__cell"><span class="strip__k">' + t.moon + '</span>' +
        '<div class="strip__v">' + moonTxt + '</div>' +
        '<span class="strip__s">' + moonSub + '</span></div>'
    );
  }

  function renderHourTable() {
    var host = $('#hours');
    if (!host) return;
    var offset = state.offset;
    var rows = state.rows;
    var html = '<div class="table-wrap"><table><caption>' + t.tblCap + '</caption><thead><tr>' +
      '<th>' + t.hour + '</th><th class="n">' + (LANG === 'ko' ? '구름' : 'Cloud') + '</th>' +
      '<th class="n">' + (LANG === 'ko' ? '강수' : 'Precip') + '</th>' +
      '<th class="n">' + (LANG === 'ko' ? '시정' : 'Visibility') + '</th>' +
      '<th class="n">' + (LANG === 'ko' ? '기온' : 'Temp') + '</th>' +
      '<th class="n">' + t.moonAlt + '</th><th>' + t.score + '</th><th>' + t.judge + '</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var cls = (r.dark ? '' : 'is-twilight') + (state.best && r.ms >= state.best.start && r.ms < state.best.end ? ' is-now' : '');
      var g = r.score === null ? null : gradeOf(r.score);
      html += '<tr class="' + cls + '">' +
        '<td class="nowrap">' + pad(r.h) + ':00</td>' +
        '<td class="n">' + (r.cloud === null ? '—' : r.cloud + '%') + '</td>' +
        '<td class="n">' + (r.precip === null ? '—' : r.precip + '%') + '</td>' +
        '<td class="n">' + (r.vis === null ? '—' : round(r.vis / 1000, 1) + 'km') + '</td>' +
        '<td class="n">' + (r.temp === null ? '—' : round(r.temp, 1) + '°') + '</td>' +
        '<td class="n">' + round(r.moonAlt, 0) + '°</td>' +
        '<td>' + (r.score === null ? '<span class="muted">—</span>' :
          '<span class="sbar"><span class="sbar__track"><span class="sbar__fill ' + g.cls + '" style="width:' + clamp(r.score, 0, 100) + '%"></span></span><b>' + r.score + '</b></span>') + '</td>' +
        '<td>' + (r.dark ? (g ? g.label : '—') : '<span class="badge">' + t.twilight + '</span>') + '</td>' +
        '</tr>';
    });
    html += '</tbody></table></div>';
    host.innerHTML = html;
  }

  /* ---------------------------------------------------------------- 달 */
  function computeMoon(bounds) {
    var offset = state.offset;
    var mid = (bounds.set + bounds.rise) / 2;
    var ph = A.moonPhase(mid);
    var from = localMs(localParts(bounds.set, offset).y, localParts(bounds.set, offset).m, localParts(bounds.set, offset).d, 0, 0) - offset;
    var mc = A.moonCrossings(from, from + 36 * 3600000, state.lat, state.lon, 2);
    var maxAlt = -90;
    var step = 20 * 60000;
    for (var tt = bounds.set; tt <= bounds.rise; tt += step) {
      var a = A.moonHorizon(tt, state.lat, state.lon).alt;
      if (a > maxAlt) maxAlt = a;
    }
    return {
      fraction: ph.fraction, percent: ph.percent, waxing: ph.waxing, elong: ph.elong, age: ph.age,
      rise: mc.rise, set: mc.set, maxAlt: maxAlt, impact: 'none', neverRise: !mc.rise
    };
  }

  /* 최적 시간대에 달이 얼마나 방해하는지 */
  function moonImpact(moon, rows, bounds) {
    if (!moon || moon.neverRise) return 'none';
    var win = rows.filter(function (r) {
      return r.dark && (!state.best || (r.ms >= state.best.start && r.ms < state.best.end));
    });
    if (!win.length) win = rows.filter(function (r) { return r.dark; });
    if (!win.length) return 'none';
    var lit = win.filter(function (r) { return r.moonAlt > 0; }).length;
    var ratio = lit / win.length;
    if (ratio === 0) return 'none';
    var weight = ratio * moon.fraction;
    return weight < 0.08 ? 'low' : weight < 0.25 ? 'mid' : 'high';
  }

  /* ---------------------------------------------------------------- 은하수 */
  function computeMw(rows) {
    var best = null;
    rows.forEach(function (r) {
      if (!r.dark || r.mwAlt <= 5) return;
      if (!best || r.mwAlt > best.alt) best = { ms: r.ms, alt: r.mwAlt };
    });
    return best;
  }

  /* ---------------------------------------------------------------- 하늘 돔 */
  /* 돔에 표시할 시각: 최적 시간대 안에서 점수가 가장 높은 정시 */
  function domeMoment() {
    var r0 = state.rows[0];
    var fallback = null;
    if (r0) {
      var p0 = localParts(r0.ms, state.offset);
      fallback = localMs(p0.y, p0.m, p0.d, 23, 0) - state.offset;
      if (fallback < r0.ms) fallback = r0.ms;
      var last = state.rows[state.rows.length - 1];
      if (fallback > last.ms) fallback = last.ms;
    } else {
      var pn = localParts(Date.now(), state.offset);
      fallback = localMs(pn.y, pn.m, pn.d, 23, 0) - state.offset;
    }
    if (state.best && state.rows.length) {
      var win = state.rows.filter(function (r) {
        return r.ms >= state.best.start && r.ms < state.best.end && r.score !== null;
      });
      if (win.length) {
        return win.reduce(function (a, b) { return b.score > a.score ? b : a; }).ms;
      }
      return state.best.start;
    }
    return fallback;
  }

  /* 판독 결과를 스카이 돔(assets/skydome.js)으로 보낸다 */
  function publishSky() {
    if (!state.moon) {
      document.dispatchEvent(new CustomEvent('msr:sky', { detail: null }));
      return;
    }
    var ms = domeMoment();
    var offset = state.offset;
    var target = countdownTarget(Date.now()).s;
    var rad = A.skyHorizon(ms, state.lat, state.lon, target.ra, target.dec);
    var ph = A.moonPhase(ms);
    var moon = A.moonHorizon(ms, state.lat, state.lon);
    var mw = A.skyHorizon(ms, state.lat, state.lon, D.milkyway.ra, D.milkyway.dec);
    var name = LANG === 'ko' ? target.name_ko : target.name_en;
    var bestTxt = state.best ? hm(state.best.start, offset) + '–' + hm(state.best.end, offset) : '—';
    var stamp = ymd(ms, offset) + ' ' + hm(ms, offset);
    var altTxt = function (alt) { return alt > 0 ? round(alt, 0) + '°' : (LANG === 'ko' ? '지평선 아래' : 'below horizon'); };
    var aria = LANG === 'ko'
      ? stamp + ' ' + state.label + ' 하늘 돔. 복사점 ' + name + ' ' + compass(rad.az) + ' ' + round(rad.az, 0) + '° 고도 ' + altTxt(rad.alt) +
        ', 달 ' + round(ph.percent, 0) + '% 고도 ' + altTxt(moon.alt) + ', 은하수 중심 고도 ' + altTxt(mw.alt) + '.'
      : 'Sky dome for ' + stamp + ' at ' + state.label + '. Radiant ' + name + ' at ' + compass(rad.az) + ' ' + round(rad.az, 0) + '°, altitude ' + altTxt(rad.alt) +
        '; Moon ' + round(ph.percent, 0) + '% at altitude ' + altTxt(moon.alt) + '; galactic core altitude ' + altTxt(mw.alt) + '.';
    document.dispatchEvent(new CustomEvent('msr:sky', {
      detail: {
        label: state.label,
        stamp: stamp,
        aria: aria,
        rows: state.rows,
        best: state.best ? { start: state.best.start, end: state.best.end, avg: state.best.avg, text: bestTxt } : null,
        moon: { percent: ph.percent, fraction: ph.fraction, alt: moon.alt, az: moon.az },
        mw: { alt: mw.alt, az: mw.az },
        shower: { name: name, az: rad.az, alt: rad.alt }
      }
    }));
  }

  /* ---------------------------------------------------------------- 실행 */
  function runAnalysis() {
    state.busy = true;
    var myId = ++state.reqId;
    renderLoading();
    var btn = $('#run');
    if (btn) btn.disabled = true;

    fetchWeather(state.lat, state.lon).then(function (json) {
      if (myId !== state.reqId) return;
      state.data = json;
      state.offset = (json.utc_offset_seconds || 0) * 1000;
      state.tz = json.timezone || state.tz;

      var bounds = nightBounds(state.offset, state.dayOffset);
      if (!bounds || !bounds.rise) {
        state.rows = []; state.best = null; state.moon = null; state.mw = null;
        renderAnalysis();
        publishSky();
        finish();
        return;
      }
      state.sun = bounds;
      state.moon = computeMoon(bounds);
      state.rows = buildRows(state.offset, bounds, json.hourly);
      state.best = bestWindow(state.rows);
      state.mw = computeMw(state.rows);
      state.moon.impact = moonImpact(state.moon, state.rows, bounds);
      renderAnalysis();
      renderShowerTable();
      publishSky();
      finish();
    }).catch(function (err) {
      if (myId !== state.reqId) return;
      var out = $('#out');
      if (out) {
        out.innerHTML = '<div class="out out--empty"><b>' + t.err + '</b><br><span class="small muted">' +
          t.errHint + '</span><br><button class="btn btn--ghost btn--sm mt-2" type="button" id="retry">' + t.runAgain + '</button></div>';
        var rb = $('#retry');
        if (rb) rb.addEventListener('click', function () { runAnalysis(); });
      }
      var s = $('#strip');
      if (s) s.classList.remove('is-loading');
      renderStrip(null, gradeOf(0), null);
      renderShowerTable();
      /* 기상은 실패해도 천문 계산(달·복사점)은 돔에 그린다 */
      if (!state.moon) {
        try {
          var fb = nightBounds(state.offset, state.dayOffset);
          if (fb && fb.rise) { state.sun = fb; state.moon = computeMoon(fb); }
        } catch (e) {}
      }
      publishSky();
      finish();
    });

    function finish() {
      state.busy = false;
      var b = $('#run');
      if (b) b.disabled = false;
    }
  }

  /* ---------------------------------------------------------------- 유성우 표 */
  function nextShower(nowMs) {
    var list = D.showers.slice().sort(function (a, b) { return a.ms - b.ms; });
    for (var i = 0; i < list.length; i++) if (list[i].ms > nowMs) return list[i];
    return list[0];
  }

  /* 다음 극대가 12시간 안에 있으면 그것을, 아니면 12시간 안에 지나간 극대를 '지금' 으로 본다 */
  function countdownTarget(nowMs) {
    var list = D.showers.slice().sort(function (a, b) { return a.ms - b.ms; });
    var next = null, prev = null;
    list.forEach(function (s) {
      if (s.ms > nowMs) { if (!next) next = s; }
      else prev = s;
    });
    if (next && next.ms - nowMs <= 12 * 3600000) return { mode: 'next', s: next };
    if (prev && nowMs - prev.ms <= 12 * 3600000) return { mode: 'now', s: prev };
    return { mode: 'next', s: next || list[0] };
  }

  function renderCountdown() {
    var host = $('#countdown');
    if (!host) return;
    var now = Date.now();
    var target = countdownTarget(now);
    var s = target.s;
    var offset = state.offset;
    var name = LANG === 'ko' ? s.name_ko : s.name_en;
    var zhr = LANG === 'ko' ? s.zhr_ko : s.zhr_en;
    var peakTxt = dateLabel(s.ms, offset) + ' ' + hm(s.ms, offset) + (s.precision === 'day' ? ' (' + t.predicted + ')' : '');
    if (target.mode === 'now') {
      host.innerHTML =
        '<div class="cd">' +
          '<div><div class="cd__label">' + t.nowPeak + '</div>' +
            '<div class="cd__name">' + name + ' · ZHR ' + zhr + '</div>' +
            '<div class="cd__meta">' + t.peakPassed + ' ' + peakTxt + ' · ' +
            (LANG === 'ko' ? '지금이 가장 좋은 시간대입니다' : 'this is the best window') + '</div></div>' +
          '<div class="cd__clock"><span class="badge badge--now" style="font-size:.82rem;padding:7px 11px">' +
            (LANG === 'ko' ? '오늘 밤' : 'TONIGHT') + '</span></div>' +
        '</div>';
      return;
    }
    var diff = Math.max(0, s.ms - now);
    var d = Math.floor(diff / 86400000);
    var h = Math.floor(diff % 86400000 / 3600000);
    var mi = Math.floor(diff % 3600000 / 60000);
    var se = Math.floor(diff % 60000 / 1000);
    host.innerHTML =
      '<div class="cd">' +
        '<div><div class="cd__label">' + t.next.toUpperCase() + '</div>' +
          '<div class="cd__name">' + name + ' · ZHR ' + zhr + '</div>' +
          '<div class="cd__meta">' + peakTxt + ' · ' + (LANG === 'ko' ? '현지 시각' : 'local time') + '</div></div>' +
        '<div class="cd__clock" role="timer" aria-live="off">' +
          unit(d, t.inDays) + unit(h, t.inHours) + unit(mi, t.inMins) + unit(se, t.inSecs) +
        '</div>' +
      '</div>';
    function unit(v, label) {
      return '<div class="cd__unit"><b>' + pad(v) + '</b><span>' + label + '</span></div>';
    }
  }

  function renderShowerTable() {
    var host = $('#showers-body');
    if (!host) return;
    var offset = state.offset;
    var now = Date.now();
    var night23 = state.rows.length ? state.rows[0].ms : now;
    var p23 = localParts(night23, offset);
    var at23 = localMs(p23.y, p23.m, p23.d, 23, 0) - offset;
    var next = countdownTarget(now).s;
    var isNowMode = countdownTarget(now).mode === 'now';
    var html = '';
    D.showers.slice().sort(function (a, b) { return a.ms - b.ms; }).forEach(function (s) {
      var ph = A.moonPhase(s.ms);
      var lunar = ph.percent < 35 ? ['badge--good', t.lunarGood] : ph.percent < 65 ? ['badge--warn', t.lunarMid] : ['badge--bad', t.lunarBad];
      var rad = A.skyHorizon(at23, state.lat, state.lon, s.ra, s.dec);
      var isNext = s.id === next.id;
      var peak = dateLabel(s.ms, offset) + (s.precision === 'day' ? '' : ' ' + hm(s.ms, offset)) +
        (s.precision === 'day' ? ' (' + t.predicted + ')' : '');
      html += '<tr' + (isNext ? ' class="is-sel"' : '') + '>' +
        '<th scope="row"><span class="nowrap">' + (LANG === 'ko' ? s.name_ko : s.name_en) + '</span>' +
          (isNext ? ' <span class="badge badge--now">' + (isNowMode ? t.nowPeak : t.next) + '</span>' : '') +
          '<span class="idx__desc">' + (LANG === 'ko' ? s.con_ko : s.con_en) + ' · ' + s.code + '</span></th>' +
        '<td class="nowrap">' + (LANG === 'ko' ? s.active_ko : s.active_en) + '</td>' +
        '<td class="nowrap">' + peak + '</td>' +
        '<td class="n">' + (LANG === 'ko' ? s.zhr_ko : s.zhr_en) + '</td>' +
        '<td class="nowrap">' + (rad.alt > 0
          ? round(rad.alt, 0) + '° (' + compass(rad.az) + ' ' + round(rad.az, 0) + '°)'
          : t.belowHorizon) + '</td>' +
        '<td class="nowrap"><span class="badge ' + lunar[0] + '">' + round(ph.percent, 0) + '%</span></td>' +
        '</tr>';
    });
    host.innerHTML = html;
  }

  /* ---------------------------------------------------------------- 관측지 표 */
  function initSpots() {
    var chips = $all('.chip[data-filter]');
    var rows = $all('#spots-body tr');
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
        c.setAttribute('aria-pressed', 'true');
        var f = c.getAttribute('data-filter');
        rows.forEach(function (r) {
          r.classList.toggle('hide', f !== 'all' && r.getAttribute('data-region') !== f);
        });
        var cnt = $('#spots-count');
        if (cnt) {
          var n = rows.filter(function (r) { return !r.classList.contains('hide'); }).length;
          cnt.textContent = n + ' ' + t.count;
        }
      });
    });
    $all('[data-use-lat]').forEach(function (b) {
      b.addEventListener('click', function () {
        var lat = parseFloat(b.getAttribute('data-use-lat'));
        var lon = parseFloat(b.getAttribute('data-use-lon'));
        var name = b.getAttribute('data-use-name');
        useLocation(lat, lon, name);
        var sel = $('#loc');
        if (sel) sel.value = 'custom';
        var latI = $('#lat'), lonI = $('#lon');
        if (latI) latI.value = lat.toFixed(4);
        if (lonI) lonI.value = lon.toFixed(4);
        var box = $('.field--coord');
        if (box) box.classList.add('on');
        runAnalysis();
        var target = $('#readout');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ---------------------------------------------------------------- 위치·폼 */
  function useLocation(lat, lon, label) {
    state.lat = lat; state.lon = lon; state.label = label;
  }

  function initForm() {
    var sel = $('#loc');
    var latI = $('#lat'), lonI = $('#lon');
    var box = $('.field--coord');

    if (sel) {
      sel.addEventListener('change', function () {
        if (sel.value === 'custom') {
          if (box) box.classList.add('on');
          if (latI && !latI.value) latI.value = state.lat.toFixed(4);
          if (lonI && !lonI.value) lonI.value = state.lon.toFixed(4);
          return;
        }
        var parts = sel.value.split(',');
        var opt = sel.options[sel.selectedIndex];
        useLocation(parseFloat(parts[0]), parseFloat(parts[1]), opt.getAttribute('data-name') || opt.textContent);
        if (box) box.classList.remove('on');
        runAnalysis();
      });
    }

    var geo = $('#geo');
    if (geo) {
      geo.addEventListener('click', function () {
        if (!navigator.geolocation) return;
        geo.disabled = true;
        navigator.geolocation.getCurrentPosition(function (pos) {
          useLocation(pos.coords.latitude, pos.coords.longitude, LANG === 'ko' ? '현재 위치' : 'My location');
          if (sel) sel.value = 'custom';
          if (latI) latI.value = pos.coords.latitude.toFixed(4);
          if (lonI) lonI.value = pos.coords.longitude.toFixed(4);
          if (box) box.classList.add('on');
          runAnalysis();
          geo.disabled = false;
        }, function () {
          alert(t.geoErr);
          geo.disabled = false;
        }, { timeout: 10000, maximumAge: 600000 });
      });
    }

    var btn = $('#run');
    if (btn) {
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        if (sel && sel.value === 'custom') {
          var la = parseFloat(latI.value), lo = parseFloat(lonI.value);
          if (isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) {
            useLocation(la, lo, la.toFixed(2) + ', ' + lo.toFixed(2));
          }
        }
        runAnalysis();
      });
    }

    $all('input[name="night"]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.dayOffset = parseInt(r.value, 10) || 0;
        runAnalysis();
      });
    });
  }

  /* ---------------------------------------------------------------- 시작 */
  function init() {
    var sel = $('#loc');
    if (sel && sel.value && sel.value !== 'custom') {
      var parts = sel.value.split(',');
      var opt = sel.options[sel.selectedIndex];
      useLocation(parseFloat(parts[0]), parseFloat(parts[1]), opt.getAttribute('data-name') || opt.textContent);
    }
    initForm();
    initSpots();
    renderCountdown();
    setInterval(renderCountdown, 1000);
    runAnalysis();

    var body = $('#showers-body');
    if (body && !body.querySelector('[data-dyn]')) renderShowerTable();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
