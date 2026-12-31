(function () {
  var S = window.SCHOOL;
  var today = new Date().getDay(); // 0 = الأحد
  var isSchoolDay = today >= 0 && today <= 4;
  var gradeId = null;
  try { gradeId = localStorage.getItem('grade'); } catch (e) {}
  if (!gradeId || !S.grades.some(function (g) { return g.id === gradeId; })) gradeId = S.grades[0].id;

  var tabs = document.getElementById('homeGrades');
  tabs.innerHTML = S.grades.map(function (g) {
    return '<button class="tab" data-g="' + g.id + '" aria-selected="' + (g.id === gradeId) + '">' + g.label + '</button>';
  }).join('');

  function render() {
    var g = S.grades.filter(function (x) { return x.id === gradeId; })[0];
    var out = document.getElementById('homeToday');
    if (!isSchoolDay) {
      out.innerHTML = '<p class="muted">الجمعة والسبت إجازة. تقدر تشوف جدول الأسبوع كامل من صفحة الجدول.</p>';
      return;
    }
    out.innerHTML = '<div class="rows">' + g.week[today].map(function (sub, i) {
      return '<div class="row"><div class="row-n">' + (i + 1) + '</div><div class="row-main"><div class="row-name">' + esc(sub) + '</div><div class="row-detail">' + S.periods[i] + '</div></div></div>';
    }).join('') + '</div><p class="hint" style="margin-top:10px">' + S.days[today] + ' — ' + g.label + '</p>';
  }
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-g]');
    if (!b) return;
    gradeId = b.getAttribute('data-g');
    try { localStorage.setItem('grade', gradeId); } catch (err) {}
    Array.prototype.forEach.call(tabs.children, function (c) { c.setAttribute('aria-selected', c === b); });
    render();
  });
  render();

  // أرقام المدرسة من قاعدة البيانات (تُعدّل من لوحة الإدارة)
  fetch(window.SB.url + '/rest/v1/rpc/public_settings', {
    method: 'POST',
    headers: { 'apikey': window.SB.key, 'Authorization': 'Bearer ' + window.SB.key, 'Content-Type': 'application/json' },
    body: '{}'
  }).then(function (r) { return r.ok ? r.json() : null; }).then(function (s) {
    if (!s) return;
    var map = { kPupils: s.pupils, kAtt: s.attendance ? s.attendance + '%' : null, kTeachers: s.teachers, kClasses: s.classes };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el && map[id]) el.textContent = map[id];
    });
  }).catch(function () {});

  var form = document.getElementById('quickLookup');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var code = toLatin(document.getElementById('qcode').value).replace(/\D/g, '');
    var pin = toLatin(document.getElementById('qpin').value).replace(/\D/g, '');
    var err = document.getElementById('qerr');
    if (code.length < 4 || pin.length !== 4) { err.textContent = 'اكتب كود الطالب وآخر ٤ أرقام.'; return; }
    err.textContent = '';
    location.href = 'portal.html?code=' + encodeURIComponent(code) + '&pin=' + encodeURIComponent(pin);
  });
})();
