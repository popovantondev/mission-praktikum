/* Пять мотивов: kit.js берёт мотив (k*3) % n, при n кратном 3 выходят только два. Mission Praktikum: мотивы бокового декора кита и цвет полосы браузера под выбранную тему. Грузится в <head> до kit.js. */
(function () {
  var base = 'assets/decor/';
  window.PPK_DECOR = ['alps', 'fir', 'flower', 'ball', 'flag'].map(function (n) { return base + n + '.svg'; });
  var root = document.documentElement, BG = { light: '#f4f8f2', dark: '#0f1512' };
  function sync() {
    var t = root.getAttribute('data-theme');
    if (!BG[t]) return;
    var m = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < m.length; i++) m[i].setAttribute('content', BG[t]);
  }
  if (window.MutationObserver) new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('DOMContentLoaded', sync);
})();
