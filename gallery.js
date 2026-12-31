(function () {
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var lb = document.getElementById('lb'), img = document.getElementById('lbImg');
  var i = 0;
  function show(n) {
    i = (n + shots.length) % shots.length;
    img.src = shots[i].getAttribute('data-full');
    img.alt = shots[i].querySelector('img').alt;
    lb.classList.add('open');
    document.getElementById('lbClose').focus();
  }
  function close() { lb.classList.remove('open'); }
  shots.forEach(function (s, n) { s.addEventListener('click', function () { show(n); }); });
  document.getElementById('lbClose').addEventListener('click', close);
  document.getElementById('lbNext').addEventListener('click', function () { show(i + 1); });
  document.getElementById('lbPrev').addEventListener('click', function () { show(i - 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(i + 1);
    if (e.key === 'ArrowLeft') show(i - 1);
  });
})();
