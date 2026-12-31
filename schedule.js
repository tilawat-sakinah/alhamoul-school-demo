(function () {
  var S = window.SCHOOL, SB = window.SB;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var gradeId = store.get('grade') || S.grades[0].id;
  var klass = store.get('klass') || '';
  var view = 'today';
  var periods = [], subs = [], loaded = false;

  var gSel = document.getElementById('gSel'), cSel = document.getElementById('cSel');
  gSel.innerHTML = S.grades.map(function (g) { return '<option value="' + g.id + '">' + g.label + '</option>'; }).join('');
  gSel.value = gradeId; cSel.value = klass;

  function grade() { return S.grades.filter(function (g) { return g.id === gradeId; })[0]; }

  function loadTimes() {
    var url = SB.url + '/rest/v1/rpc/public_timetable';
    return fetch(url, {
      method: 'POST',
      headers: { 'apikey': SB.key, 'Authorization': 'Bearer ' + SB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_grade: grade().label, p_classroom: klass || null })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        periods = (res && res.periods) || [];
        subs = (res && res.substitutions) || [];
        loaded = true;
      })
      .catch(function () { periods = []; subs = []; loaded = true; });
  }

  function todayIdx() { return new Date().getDay(); }
  function subFor(day, period) {
    for (var i = 0; i < subs.length; i++) { if (subs[i].day === day && subs[i].period === period) return subs[i]; }
    return null;
  }
  function toMin(hhmm) { var p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }

  function nowCard() {
    var box = document.getElementById('nowCard');
    var d = new Date(), now = d.getHours() * 60 + d.getMinutes(), day = d.getDay();
    if (day < 0 || day > 4) { box.innerHTML = '<p style="margin:0">الجمعة والسبت إجازة.</p>'; return; }
    if (!periods.length) {
      box.innerHTML = '<p style="margin:0">مؤشر الحصة الحالية يعمل بعد ما تُضاف أوقات الحصص من لوحة الإدارة.</p>';
      return;
    }
    var g = grade(), current = null, next = null;
    for (var i = 0; i < periods.length; i++) {
      var p = periods[i];
      if (now >= toMin(p.starts) && now < toMin(p.ends)) current = p;
      if (now < toMin(p.starts) && !next) next = p;
    }
    function subjectFor(p) {
      var sub = subFor(day, p.no);
      if (sub) return sub.kind === 'activity' ? 'نشاط' : (sub.kind === 'free' ? 'حصة فراغ' : (sub.note || 'تغيير'));
      var row = g.week[day] || [];
      return row[p.no - 1] || '—';
    }
    if (current) {
      var left = toMin(current.ends) - now;
      box.innerHTML = '<div class="meta"><span class="chip chip-dark">دلوقتي</span><span class="muted small">' + current.starts + ' — ' + current.ends + '</span></div>' +
        '<h2 style="margin:4px 0">' + esc(subjectFor(current)) + '</h2>' +
        '<p class="muted" style="margin:0">فاضل ' + left + ' دقيقة' + (next ? ' — وبعدها ' + esc(subjectFor(next)) + ' (' + next.starts + ')' : ' — وآخر حصة النهاردة') + '</p>';
    } else if (next) {
      box.innerHTML = '<div class="meta"><span class="chip">قبل الحصة</span></div><h2 style="margin:4px 0">' + esc(subjectFor(next)) + '</h2><p class="muted" style="margin:0">تبدأ ' + next.starts + '</p>';
    } else {
      box.innerHTML = '<p style="margin:0">خلصت حصص النهاردة.</p>';
    }
  }

  function dayList(day) {
    var g = grade();
    return '<div class="rows">' + S.periods.map(function (p, i) {
      var sub = subFor(day, i + 1);
      var subject = sub ? (sub.kind === 'activity' ? 'نشاط' : (sub.kind === 'free' ? 'حصة فراغ' : (sub.note || 'تغيير'))) : g.week[day][i];
      var time = periods.filter(function (x) { return x.no === i + 1; })[0];
      return '<div class="row' + (sub ? ' today' : '') + '"><div class="row-n">' + (i + 1) + '</div><div class="row-main"><div class="row-name">' + esc(subject) + '</div>' +
        '<div class="row-detail">' + (time ? time.starts + ' — ' + time.ends : S.periods[i]) + (sub ? ' · اتغيرت النهاردة' : '') + '</div></div></div>';
    }).join('') + '</div>';
  }

  function render() {
    var out = document.getElementById('schedOut');
    var g = grade();
    document.getElementById('gradeNote').textContent = g.note || '';
    var day = todayIdx();
    if (view === 'today') {
      out.innerHTML = day >= 0 && day <= 4 ? '<div class="card">' + dayList(day) + '</div>' : '<div class="note">مفيش حصص يوم ' + S.days[day] + '.</div>';
      return;
    }
    if (view === 'tomorrow') {
      var t = day + 1;
      if (t > 4) { out.innerHTML = '<div class="note">بكرة إجازة، مفيش حصص.</div>'; return; }
      out.innerHTML = '<div class="card"><h3>' + S.days[t] + '</h3>' + dayList(t) + '</div>';
      return;
    }
    var head = '<tr><th>الحصة</th>' + S.days.map(function (d, i) { return '<th' + (i === day ? ' class="today"' : '') + '>' + d + '</th>'; }).join('') + '</tr>';
    var rows = S.periods.map(function (p, pi) {
      return '<tr><th>' + p + '</th>' + S.days.map(function (d, di) {
        var sub = subFor(di, pi + 1);
        var subject = sub ? (sub.kind === 'activity' ? 'نشاط' : (sub.kind === 'free' ? 'حصة فراغ' : (sub.note || 'تغيير'))) : g.week[di][pi];
        return '<td' + (di === day ? ' class="today"' : '') + (sub ? ' style="color:var(--red);font-weight:600"' : '') + '>' + esc(subject) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    out.innerHTML = '<div class="table-wrap"><table><caption class="small muted" style="text-align:start;padding:8px 0">' + g.label + ' — الأسبوع الدراسي</caption><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
  }

  function refresh() { nowCard(); render(); }

  gSel.addEventListener('change', function () { gradeId = this.value; store.set('grade', gradeId); loadTimes().then(refresh); });
  cSel.addEventListener('change', function () { klass = this.value.trim(); store.set('klass', klass); loadTimes().then(refresh); });
  document.getElementById('viewTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-view]'); if (!b) return;
    view = b.getAttribute('data-view');
    Array.prototype.forEach.call(this.children, function (c) { c.setAttribute('aria-selected', c === b); });
    render();
  });
  document.getElementById('printBtn').addEventListener('click', function () { window.print(); });

  loadTimes().then(refresh);
  setInterval(function () { if (loaded) nowCard(); }, 60000);
})();
