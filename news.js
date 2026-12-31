(function () {
  var news = window.SCHOOL.news.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  var cat = 'الكل', month = 'الكل';
  var feed = document.getElementById('feed'), count = document.getElementById('count');

  function render() {
    var list = news.filter(function (n) {
      return (cat === 'الكل' || n.cat === cat) && (month === 'الكل' || n.date.indexOf(month) === 0);
    });
    count.textContent = list.length + ' إعلان';
    feed.innerHTML = list.map(function (n) {
      return '<article class="card"><div class="meta"><span class="chip">' + esc(n.cat) + '</span><time datetime="' + n.date + '">' + fmtDate(n.date) + '</time>' +
        (n.pinned ? '<span class="chip chip-dark">مثبت</span>' : '') + '</div>' +
        '<h3>' + esc(n.title) + '</h3><p class="muted">' + esc(n.summary) + '</p>' +
        '<details><summary class="small">التفاصيل</summary><div class="small muted" style="margin-top:8px">' +
        n.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div></details></article>';
    }).join('') || '<p class="muted">مفيش إعلانات بالفلاتر دي.</p>';
  }
  document.getElementById('catTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    cat = b.getAttribute('data-cat');
    Array.prototype.forEach.call(this.children, function (c) { c.setAttribute('aria-selected', c === b); });
    render();
  });
  document.getElementById('monthSel').addEventListener('change', function () { month = this.value; render(); });
  render();
})();
