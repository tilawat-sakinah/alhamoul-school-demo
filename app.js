(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  var dark = saved ? saved === 'dark' : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  function apply() {
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    var b = document.getElementById('themeBtn');
    if (b) { b.textContent = dark ? 'نهاري' : 'ليلي'; b.setAttribute('aria-pressed', dark ? 'true' : 'false'); }
  }
  apply();
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'themeBtn') {
      dark = !dark;
      try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (err) {}
      apply();
    }
    if (e.target && e.target.id === 'menuBtn') {
      var nav = document.getElementById('nav');
      var open = nav.classList.toggle('open');
      e.target.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
  });
  window.fmtDate = function (iso) {
    var m = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    var p = iso.split('-');
    return Number(p[2]) + ' ' + m[Number(p[1]) - 1] + ' ' + p[0];
  };
  window.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  window.toLatin = function (s) {
    var ar = '٠١٢٣٤٥٦٧٨٩', fa = '۰۱۲۳۴۵۶۷۸۹', out = '';
    for (var i = 0; i < s.length; i++) {
      var a = ar.indexOf(s[i]), f = fa.indexOf(s[i]);
      out += a >= 0 ? String(a) : (f >= 0 ? String(f) : s[i]);
    }
    return out;
  };
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
