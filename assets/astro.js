/* astro.js — 태양·달·유성우 복사점 위치 계산 (표준 천문 공식, 외부 라이브러리 없음)
 *
 * 좌표계와 시간
 *  - 모든 함수는 UTC 밀리초(epoch ms)를 받고 UTC 밀리초를 돌려준다.
 *  - 화면에 보이는 시각은 호출하는 쪽에서 locations의 UTC 오프셋을 더해 만든다.
 *  - 태양 위치: Meeus 저정밀 공식(정밀도 약 0.01도)
 *  - 달 위치: Meeus 축소판(정밀도 약 2~5분각), 월출·월몰 오차는 보통 2분 이내
 */
(function (root) {
  'use strict';

  var RAD = Math.PI / 180;
  var DAY = 86400000;
  var J1970 = 2440588;
  var J2000 = 2451545;
  var OBLIQ = 23.4397 * RAD;

  function sin(x) { return Math.sin(x); }
  function cos(x) { return Math.cos(x); }
  function tan(x) { return Math.tan(x); }
  function asin(x) { return Math.asin(x); }
  function acos(x) { return Math.acos(x); }
  function atan2(y, x) { return Math.atan2(y, x); }

  function toDays(ms) { return ms / DAY - 0.5 + J1970 - J2000; }
  function norm360(d) { d = d % 360; return d < 0 ? d + 360 : d; }

  function rightAscension(l, b) {
    return atan2(sin(l) * cos(OBLIQ) - tan(b) * sin(OBLIQ), cos(l));
  }
  function declination(l, b) {
    return asin(sin(b) * cos(OBLIQ) + cos(b) * sin(OBLIQ) * sin(l));
  }

  /* ---------- 태양 ---------- */
  function sunEcliptic(d) {
    var M = RAD * (357.5291 + 0.98560028 * d);
    var C = RAD * (1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M));
    var P = RAD * 102.9372;
    var L = M + C + P + Math.PI;
    return { lon: L, lat: 0 };
  }
  function sunPos(ms) {
    var d = toDays(ms);
    var e = sunEcliptic(d);
    return {
      ra: rightAscension(e.lon, 0),
      dec: declination(e.lon, 0),
      lon: norm360(e.lon / RAD)
    };
  }

  /* ---------- 달 ---------- */
  function moonPos(ms) {
    var d = toDays(ms);
    var L = RAD * (218.316 + 13.176396 * d);   /* 평균 황경 */
    var M = RAD * (134.963 + 13.064993 * d);   /* 평균 근점이각 */
    var F = RAD * (93.272 + 13.229350 * d);    /* 승교점 이각 */
    var D = RAD * (297.850 + 12.190749 * d); /* 평균 이각 */
    var Ms = RAD * (357.529 + 0.98560028 * d); /* 태양 평균 근점이각 */
    /* 주요 섭동항(중심차·이출·변화·연차방정식) 포함: 정밀도 약 0.1도 */
    var lon = L + RAD * (6.289 * sin(M) + 1.274 * sin(2 * D - M)
      + 0.658 * sin(2 * D) - 0.186 * sin(Ms) - 0.114 * sin(2 * F));
    var lat = RAD * (5.128 * sin(F) + 0.281 * sin(M + F)
      - 0.278 * sin(F - M) - 0.173 * sin(F - 2 * D));
    var dist = 385001 - 20905 * cos(M);
    return {
      ra: rightAscension(lon, lat),
      dec: declination(lon, lat),
      dist: dist,
      lon: norm360(lon / RAD),
      lat: lat / RAD
    };
  }

  /* 달 위상: fraction(0~1), elong(태양-달 황경차 0~360도), age(월령 일), waxing */
  function moonPhase(ms) {
    var d = toDays(ms);
    var s = sunPos(ms);
    var m = moonPos(ms);
    var sEcl = sunEcliptic(d);
    var elong = norm360(m.lon - s.lon);
    var phi = acos(sin(s.dec) * sin(m.dec) + cos(s.dec) * cos(m.dec) * cos(s.ra - m.ra));
    var inc = atan2(149598000 * sin(phi), m.dist - 149598000 * cos(phi));
    var fraction = (1 + cos(inc)) / 2;
    return {
      fraction: fraction,
      percent: Math.round(fraction * 1000) / 10,
      elong: elong,
      age: elong / 360 * 29.530588853,
      waxing: elong < 180,
      /* 달의 밝은 쪽 방향(0=북, 90=동): 화면 표시용 */
      angle: atan2(cos(s.dec) * sin(s.ra - m.ra),
        sin(s.dec) * cos(m.dec) - cos(s.dec) * sin(m.dec) * cos(s.ra - m.ra))
    };
  }

  /* ---------- 시간각·지평좌표 ---------- */
  function siderealTime(ms, lonDeg) {
    var d = toDays(ms);
    return RAD * (280.16 + 360.9856235 * d) + lonDeg * RAD;
  }

  /* alt(도), az(도, 북=0 동=90) */
  function horizontal(ms, latDeg, lonDeg, ra, dec) {
    var phi = latDeg * RAD;
    var H = siderealTime(ms, lonDeg) - ra;
    var alt = asin(sin(phi) * sin(dec) + cos(phi) * cos(dec) * cos(H));
    var az = atan2(sin(H), cos(H) * sin(phi) - tan(dec) * cos(phi));
    return { alt: alt / RAD, az: norm360(az / RAD + 180) };
  }

  function sunHorizon(ms, latDeg, lonDeg) {
    var s = sunPos(ms);
    return horizontal(ms, latDeg, lonDeg, s.ra, s.dec);
  }
  function moonHorizon(ms, latDeg, lonDeg) {
    var m = moonPos(ms);
    return horizontal(ms, latDeg, lonDeg, m.ra, m.dec);
  }
  /* 임의 적경·적위(도)의 지평 위치 */
  function skyHorizon(ms, latDeg, lonDeg, raDeg, decDeg) {
    return horizontal(ms, latDeg, lonDeg, raDeg * RAD, decDeg * RAD);
  }

  /* ---------- 출몰 시각 ----------
   * fn(ms) -> 고도(도). t0~t1 사이를 step(분) 간격으로 훑어 h0(도) 교차를 선형 보간한다.
   * 반환: {rise: ms|null, set: ms|null}
   */
  function crossings(altFn, t0, t1, h0, stepMin, want) {
    var step = (stepMin || 2) * 60000;
    var out = { rise: null, set: null };
    var prevT = t0, prevA = altFn(t0) - h0;
    for (var t = t0 + step; t <= t1; t += step) {
      var a = altFn(t) - h0;
      if (prevA < 0 && a >= 0 && out.rise === null) {
        out.rise = prevT + step * (-prevA) / (a - prevA);
      } else if (prevA >= 0 && a < 0 && out.set === null) {
        out.set = prevT + step * prevA / (prevA - a);
      }
      prevT = t; prevA = a;
      if (out.rise !== null && out.set !== null) break;
    }
    if (want === 'rise') return { rise: out.rise, set: null };
    if (want === 'set') return { rise: null, set: out.set };
    return out;
  }

  function sunCrossings(t0, t1, latDeg, lonDeg, h0, stepMin) {
    return crossings(function (ms) { return sunHorizon(ms, latDeg, lonDeg).alt; },
      t0, t1, h0 === undefined ? -0.833 : h0, stepMin || 2);
  }
  function moonCrossings(t0, t1, latDeg, lonDeg, stepMin) {
    /* 월출·월몰 판정 고도: 굴절 + 시차 보정 0.133도 */
    return crossings(function (ms) { return moonHorizon(ms, latDeg, lonDeg).alt; },
      t0, t1, 0.133, stepMin || 2);
  }

  /* ---------- 유성우 복사점 ---------- */
  /* 복사점 적경·적위(도)는 적도좌표 J2000. 방위각·고도만 필요하므로 세차 보정은 생략. */

  root.Astro = {
    RAD: RAD,
    toDays: toDays,
    sunPos: sunPos,
    moonPos: moonPos,
    moonPhase: moonPhase,
    siderealTime: siderealTime,
    horizontal: horizontal,
    sunHorizon: sunHorizon,
    moonHorizon: moonHorizon,
    skyHorizon: skyHorizon,
    sunCrossings: sunCrossings,
    moonCrossings: moonCrossings,
    norm360: norm360
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.Astro;
}(typeof window !== 'undefined' ? window : globalThis));
