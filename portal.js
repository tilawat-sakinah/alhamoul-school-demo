(function () {
  var SB = window.SB;
  var form = document.getElementById('portalForm');
  var out = document.getElementById('portalOut');
  var msg = document.getElementById('portalMsg');
  var data = null, tab = 'absence';

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({
      'apikey': SB.key,
      'Authorization': 'Bearer ' + SB.key,
      'Content-Type': 'application/json'
    }, opts.headers || {});
    return fetch(SB.url + path, opts).then(function (r) {
      return r.text().then(function (t) {
        var body = t ? JSON.parse(t) : null;
        if (!r.ok) { var e = new Error('http'); e.body = body; e.status = r.status; throw e; }
        return body;
      });
    });
  }

  function lookup(code, pin) {
    msg.textContent = 'جاري البحث…';
    out.innerHTML = '';
    api('/rest/v1/rpc/portal_lookup', { method: 'POST', body: JSON.stringify({ p_code: code, p_pin: pin }) })
      .then(function (res) {
        if (!res || res.error) {
          msg.textContent = res && res.error === 'rate_limited'
            ? 'محاولات كثيرة على نفس الكود. استنى ربع ساعة وجرب تاني.'
            : 'الكود أو آخر ٤ أرقام غير صحيحة. راجعهم مع شؤون الطلاب.';
          return;
        }
        msg.textContent = '';
        data = res;
        tab = 'absence';
        render();
      })
      .catch(function () { msg.textContent = 'تعذر الاتصال. راجع النت وجرب تاني.'; });
  }

  function render() {
    var s = data.student;
    var tabs = [['absence', 'الغياب'], ['marks', 'التقييمات الأسبوعية'], ['term', 'الشهادات والنتائج']];
    var body = '';
    if (tab === 'absence') {
      var abs = data.absence || [];
      var absent = abs.filter(function (a) { return a.status === 'absent'; }).length;
      var late = abs.filter(function (a) { return a.status === 'late'; }).length;
      body = abs.length
        ? '<div class="stat" style="margin-bottom:12px"><div><b>' + absent + '</b><span>أيام غياب</span></div><div><b>' + late + '</b><span>تأخير</span></div><div><b>' + abs.length + '</b><span>أيام مسجلة</span></div></div>' +
          '<div class="rows">' + abs.map(function (a) {
            var label = a.status === 'absent' ? 'غائب' : (a.status === 'late' ? 'تأخير' : 'بعذر');
            return '<div class="row"><div class="row-main"><div class="row-name">' + fmtDate(a.day) + '</div></div><div class="row-val">' + label + '</div></div>';
          }).join('') + '</div>'
        : '<p class="muted">مفيش أيام غياب مسجلة.</p>';
    } else if (tab === 'marks') {
      var m = data.assessments || [];
      if (!m.length) body = '<p class="muted">مفيش تقييمات أسبوعية مسجلة لحد الآن.</p>';
      else {
        var subjects = {}, weeks = {};
        m.forEach(function (r) { subjects[r.subject] = 1; weeks[r.week] = 1; });
        var wl = Object.keys(weeks).map(Number).sort(function (a, b) { return a - b; });
        body = '<div class="table-wrap"><table><thead><tr><th>المادة</th>' + wl.map(function (w) { return '<th>أسبوع ' + w + '</th>'; }).join('') + '</tr></thead><tbody>' +
          Object.keys(subjects).map(function (sub) {
            return '<tr><th>' + esc(sub) + '</th>' + wl.map(function (w) {
              var row = m.filter(function (r) { return r.subject === sub && r.week === w; })[0];
              return '<td>' + (row ? row.mark + ' / ' + row.max : '—') + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table></div>';
      }
    } else {
      var t = data.term || [];
      if (!t.length) body = '<p class="muted">مفيش نتيجة ترم مسجلة لحد الآن.</p>';
      else {
        var total = t.reduce(function (a, r) { return a + Number(r.mark); }, 0);
        var max = t.reduce(function (a, r) { return a + Number(r.max); }, 0);
        body = '<div class="rows">' + t.map(function (r) {
          return '<div class="row"><div class="row-main"><div class="row-name">' + esc(r.subject) + '</div><div class="row-detail">من ' + r.max + '</div></div><div class="row-val">' + r.mark + '</div></div>';
        }).join('') + '</div>' +
          '<div class="stat" style="margin-top:12px"><div><b>' + total + '</b><span>المجموع من ' + max + '</span></div><div><b>' + Math.round(total / max * 100) + '%</b><span>النسبة</span></div></div>';
      }
      var ex = data.exams || [];
      if (ex.length) {
        body += '<h3 style="margin-top:16px">جدول الامتحانات</h3><div class="rows">' + ex.map(function (e) {
          return '<div class="row"><div class="row-main"><div class="row-name">' + esc(e.subject) + '</div><div class="row-detail">' + fmtDate(e.date) + (e.room ? ' — ' + esc(e.room) : '') + '</div></div></div>';
        }).join('') + '</div>';
      }
    }

    out.innerHTML = '<div class="card" id="printable"><div class="meta"><span class="chip chip-dark">' + esc(s.grade) + '</span>' +
      (s.class ? '<span class="chip">فصل ' + esc(s.class) + '</span>' : '') + '</div>' +
      '<h2 style="margin:4px 0 2px">' + esc(s.name) + '</h2>' +
      '<p class="muted small">كود الطالب: <bdi>' + esc(s.code) + '</bdi></p>' +
      '<div class="tabs" id="pTab" role="tablist">' + tabs.map(function (t2) {
        return '<button class="tab" data-t="' + t2[0] + '" aria-selected="' + (tab === t2[0]) + '">' + t2[1] + '</button>';
      }).join('') + '</div>' + body +
      '<div class="btn-row" style="margin-top:16px"><button class="btn" type="button" id="printBtn">طباعة / حفظ PDF</button></div></div>';

    document.getElementById('pTab').addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]'); if (!b) return;
      tab = b.getAttribute('data-t'); render();
    });
    document.getElementById('printBtn').addEventListener('click', function () { window.print(); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var code = toLatin(document.getElementById('pcode').value).replace(/\D/g, '');
    var pin = toLatin(document.getElementById('ppin').value).replace(/\D/g, '');
    if (code.length < 4 || pin.length !== 4) { msg.textContent = 'اكتب كود الطالب وآخر ٤ أرقام.'; return; }
    lookup(code, pin);
  });

  var q = new URLSearchParams(location.search);
  if (q.get('code') && q.get('pin')) {
    document.getElementById('pcode').value = q.get('code');
    document.getElementById('ppin').value = q.get('pin');
    lookup(toLatin(q.get('code')), toLatin(q.get('pin')));
  }
})();
