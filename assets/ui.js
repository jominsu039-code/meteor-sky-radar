/* ui.js — 적색광 관측 모드 (사이트 공통)
 * 야간 시력 보존을 위해 화면 전체 색을 적색 단색으로 바꾼다.
 * 선택은 브라우저에만 저장하고 서버로 보내지 않는다.
 */
(function () {
  'use strict';
  var KEY = 'msr.red';
  var root = document.documentElement;
  var btn = document.getElementById('redmode');
  var meta = document.querySelector('meta[name="theme-color"]');

  function stored() {
    try { return window.localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  function apply(on, save) {
    if (on) root.setAttribute('data-mode', 'red');
    else root.removeAttribute('data-mode');
    if (btn) {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var state = btn.querySelector('.rl__state');
      if (state) state.textContent = on ? 'ON' : 'OFF';
    }
    if (meta) meta.setAttribute('content', on ? '#0a0403' : '#090e17');
    if (save) {
      try { window.localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    }
    document.dispatchEvent(new CustomEvent('msr:mode', { detail: { mode: on ? 'red' : 'dark' } }));
  }

  apply(stored(), false);

  if (btn) {
    btn.addEventListener('click', function () {
      apply(btn.getAttribute('aria-pressed') !== 'true', true);
    });
  }
}());
