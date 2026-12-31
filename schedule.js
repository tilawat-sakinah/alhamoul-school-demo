(function () {
  var S = window.SCHOOL;
  var today = new Date().getDay();
  var isSchoolDay = today >= 0 && today <= 4;
  var gradeId = null, view = 'today';
  try { gradeId = localStorage.getItem('grade'); } catch (e) {}
  if (!gradeId || !S.grades.some(function (g) { return g.id === gradeId; })) gradeId = S.grades[0].id;

  var gt = document.getElementById('gradeTabs');
  gt.innerHTML = S.grades.map(function (g) {
    return '<button class="tab" data-g="' + g.id + '" aria-selected="' + (g.id === gradeId) + '">' + g.label + '</button>';
  }).join('');

  function render() {
    var g = S.grades.filter(function (x) { return x.id === gradeId; })[0];
    var out = document.getElementById('schedOut');
    document.getElementById('gradeNote').textContent = g.note || '';
    if (view === 'today') {
      if (!isSchoolDay) { out.innerHTML = '<div class="note">مفيش حصص يوم ' + S.days[today] + '. شوف الأسبوع كامل.</div>'; return; }
      out.innerHTML = '<div class="card"><div class="rows">' + g.week[today].map(function (sub, i) {
        return '<div class="row"><div class="row-n">' + (i + 1) + '</div><div class="row-main"><div class="row-name">' + esc(sub) + '</div><div class="row-detail">' + S.periods[i] + '</div></div></div>';
      }).join('') + '</div></div>';
      return;
    }
    var head = '<tr><th>الحصة</th>' + S.days.map(function (d, i) { return '<th' + (isSchoolDay && i === today ? ' class="today"' : '') + '>' + d + '</th>'; }).join('') + '</tr>';
    var rows = S.periods.map(function (p, pi) {
      return '<tr><th>' + p + '</th>' + S.days.map(function (d, di) {
        return '<td' + (isSchoolDay && di === today ? ' class="today"' : '') + '>' + esc(g.week[di][pi]) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    out.innerHTML = '<div class="table-wrap"><table><caption class="small muted" style="text-align:start;padding:8px 0">' + g.label + ' — الأسبوع الدراسي</caption><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
  }
  gt.addEventListener('click', function (e) {
    var b = e.target.closest('[data-g]'); if (!b) return;
    gradeId = b.getAttribute('data-g');
    try { localStorage.setItem('grade', gradeId); } catch (err) {}
    Array.prototype.forEach.call(gt.children, function (c) { c.setAttribute('aria-selected', c === b); });
    render();
  });
  document.getElementById('viewTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-view]'); if (!b) return;
    view = b.getAttribute('data-view');
    Array.prototype.forEach.call(this.children, function (c) { c.setAttribute('aria-selected', c === b); });
    render();
  });
  render();
})();
