(function () {
  var SB = window.SB;
  var session = null;
  try { session = JSON.parse(sessionStorage.getItem('sbSession') || 'null'); } catch (e) {}
  var role = null, me = null;

  function authFetch(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({
      'apikey': SB.key,
      'Authorization': 'Bearer ' + (session ? session.access_token : SB.key),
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

  function login(mail, pass) {
    return fetch(SB.url + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { 'apikey': SB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: mail, password: pass })
    }).then(function (r) {
      return r.json().then(function (b) {
        if (!r.ok) { throw new Error(b.error_description || b.msg || 'بيانات الدخول غير صحيحة'); }
        session = b;
        try { sessionStorage.setItem('sbSession', JSON.stringify(b)); } catch (e) {}
        return b;
      });
    });
  }

  function boot() {
    if (!session) return;
    authFetch('/rest/v1/staff?select=role,full_name&user_id=eq.' + session.user.id)
      .then(function (rows) {
        if (!rows || !rows.length) {
          document.getElementById('loginErr').textContent = 'الحساب موجود لكن مفيش له دور في المدرسة. راجع مدير النظام.';
          logout(); return;
        }
        role = rows[0].role; me = rows[0].full_name || session.user.email;
        document.getElementById('loginBox').classList.add('hidden');
        document.getElementById('adminApp').classList.remove('hidden');
        document.getElementById('whoami').textContent = me + ' — ' + roleLabel(role);
        modules();
      })
      .catch(function () { document.getElementById('loginErr').textContent = 'تعذر قراءة الصلاحيات.'; });
  }

  function roleLabel(r) {
    return { super_admin: 'مدير النظام', absence_officer: 'مسؤول الغياب', marks_officer: 'مسؤول الدرجات', media_officer: 'مسؤول الإعلام' }[r] || r;
  }
  function logout() {
    session = null; role = null;
    try { sessionStorage.removeItem('sbSession'); } catch (e) {}
    document.getElementById('adminApp').classList.add('hidden');
    document.getElementById('loginBox').classList.remove('hidden');
  }

  var MODULES = [
    { id: 'students', label: 'الطلاب', roles: ['super_admin'] },
    { id: 'absence', label: 'الغياب اليومي', roles: ['super_admin', 'absence_officer'] },
    { id: 'marks', label: 'الدرجات', roles: ['super_admin', 'marks_officer'] },
    { id: 'news', label: 'الأخبار', roles: ['super_admin', 'media_officer'] },
    { id: 'timetable', label: 'الجدول', roles: ['super_admin', 'absence_officer'] },
    { id: 'settings', label: 'بيانات المدرسة', roles: ['super_admin', 'media_officer'] },
    { id: 'stats', label: 'الإحصائيات', roles: ['super_admin', 'absence_officer', 'marks_officer'] }
  ];
  var active = null;

  function modules() {
    var allowed = MODULES.filter(function (m) { return m.roles.indexOf(role) >= 0; });
    active = allowed[0].id;
    var box = document.getElementById('modules');
    box.innerHTML = allowed.map(function (m) {
      return '<button data-m="' + m.id + '" aria-selected="' + (m.id === active) + '">' + m.label + '</button>';
    }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      active = b.getAttribute('data-m');
      Array.prototype.forEach.call(box.children, function (c) { c.setAttribute('aria-selected', c === b); });
      paint();
    });
    paint();
  }

  function panel(html) { document.getElementById('panel').innerHTML = html; }
  var cache = {};

  function paint() {
    if (active === 'students') students();
    if (active === 'absence') absence();
    if (active === 'marks') marks();
    if (active === 'news') news();
    if (active === 'timetable') timetable();
    if (active === 'settings') settings();
    if (active === 'stats') stats();
  }

  function students() {
    panel('<p class="muted">جاري التحميل…</p>');
    authFetch('/rest/v1/students?select=id,code,full_name,grade,classroom,parent_whatsapp&order=code&limit=200')
      .then(function (rows) {
        cache.students = rows;
        panel('<h3>الطلاب (' + rows.length + ')</h3>' +
          (rows.length ? '<div class="rows">' + rows.map(function (s) {
            return '<div class="row"><div class="row-main"><div class="row-name">' + esc(s.full_name) + '</div><div class="row-detail">' +
              esc(s.grade) + (s.classroom ? ' — فصل ' + esc(s.classroom) : '') + ' — كود ' + esc(s.code) + '</div></div>' +
              '<div class="row-val muted small">' + esc(s.parent_whatsapp || '—') + '</div></div>';
          }).join('') + '</div>' : '<p class="muted">مفيش طلاب مسجلين. أضف أول طالب من النموذج تحت.</p>') +
          '<h3 style="margin-top:20px">إضافة طالب</h3><form class="form" id="addStudent" style="max-width:none">' +
          '<div class="field"><label>الاسم الكامل</label><input name="full_name" required></div>' +
          '<div class="field"><label>كود الطالب</label><input name="code" class="ltr" required></div>' +
          '<div class="field"><label>الصف</label><input name="grade" required></div>' +
          '<div class="field"><label>الفصل</label><input name="classroom"></div>' +
          '<div class="field"><label>واتساب ولي الأمر (دولي بدون +)</label><input name="parent_whatsapp" class="ltr" placeholder="2010xxxxxxxx"></div>' +
          '<div class="field"><label>آخر ٤ أرقام من الرقم القومي</label><input name="last4" class="ltr" maxlength="4"></div>' +
          '<div class="btn-row"><button class="btn btn-primary" type="submit">إضافة</button></div><p class="err" id="addErr"></p></form>');
        document.getElementById('addStudent').addEventListener('submit', function (e) {
          e.preventDefault();
          var f = this;
          var body = {
            full_name: f.full_name.value.trim(), code: f.code.value.trim(), grade: f.grade.value.trim(),
            classroom: f.classroom.value.trim() || null, parent_whatsapp: f.parent_whatsapp.value.trim() || null
          };
          var last4 = toLatin(f.last4.value).replace(/\D/g, '');
          var insert = authFetch('/rest/v1/students', { method: 'POST', headers: { 'Prefer': 'return=minimal' }, body: JSON.stringify(body) });
          insert.then(function () {
            if (last4.length === 4) return authFetch('/rest/v1/rpc/set_nin_last4', { method: 'POST', body: JSON.stringify({ p_code: body.code, p_last4: last4 }) });
          }).then(function () { students(); })
            .catch(function (err) { document.getElementById('addErr').textContent = 'تعذر الإضافة: ' + ((err.body && err.body.message) || 'تحقق من البيانات'); });
        });
      })
      .catch(function () { panel('<p class="err">تعذر تحميل الطلاب.</p>'); });
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function absence() {
    panel('<p class="muted">جاري التحميل…</p>');
    authFetch('/rest/v1/students?select=id,code,full_name,grade,classroom,parent_whatsapp&order=full_name&limit=300')
      .then(function (rows) {
        cache.students = rows;
        var classes = [];
        rows.forEach(function (r) { if (r.classroom && classes.indexOf(r.classroom) < 0) classes.push(r.classroom); });
        if (!rows.length) { panel('<p class="muted">مفيش طلاب مسجلين، ابدأ من وحدة الطلاب.</p>'); return; }
        var klass = classes[0] || '';
        function paintAbsence() {
          var list = rows.filter(function (r) { return !klass || r.classroom === klass; });
          panel('<h3>الغياب اليوم — ' + fmtDate(todayIso()) + '</h3>' +
            '<div class="tabs" id="clsTabs">' + classes.map(function (c) {
              return '<button class="tab" data-c="' + esc(c) + '" aria-selected="' + (c === klass) + '">فصل ' + esc(c) + '</button>';
            }).join('') + '</div>' +
            '<div id="absList">' + list.map(function (s) {
              return '<button class="absent" data-id="' + s.id + '" data-phone="' + esc(s.parent_whatsapp || '') + '" data-name="' + esc(s.full_name) + '" aria-pressed="false">' +
                '<span>' + esc(s.full_name) + '</span><span class="st">حاضر</span></button>';
            }).join('') + '</div>' +
            '<div class="btn-row" style="margin-top:12px"><button class="btn btn-primary" id="saveAbs" type="button">حفظ وإرسال تنبيهات</button></div>' +
            '<div id="absOut"></div>');
          document.getElementById('clsTabs').addEventListener('click', function (e) {
            var b = e.target.closest('[data-c]'); if (!b) return;
            klass = b.getAttribute('data-c'); paintAbsence();
          });
          document.getElementById('absList').addEventListener('click', function (e) {
            var b = e.target.closest('.absent'); if (!b) return;
            var on = b.classList.toggle('on');
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            b.querySelector('.st').textContent = on ? 'غائب' : 'حاضر';
          });
          document.getElementById('saveAbs').addEventListener('click', function () {
            var marked = Array.prototype.slice.call(document.querySelectorAll('.absent.on'));
            if (!marked.length) { document.getElementById('absOut').innerHTML = '<p class="hint">مفيش غياب متسجل النهاردة.</p>'; return; }
            var rowsIn = marked.map(function (b) {
              return { student_id: b.getAttribute('data-id'), day: todayIso(), status: 'absent', recorded_by: session.user.id };
            });
            authFetch('/rest/v1/absence', {
              method: 'POST',
              headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
              body: JSON.stringify(rowsIn)
            }).then(function () {
              var links = marked.map(function (b) {
                var phone = b.getAttribute('data-phone');
                var text = 'تنبيه غياب — مدرسة الحامول الثانوية بنين\nالطالب: ' + b.getAttribute('data-name') + '\nالتاريخ: ' + fmtDate(todayIso()) + '\nلو الغياب متكرر، يرجى التواصل مع شؤون الطلاب.';
                var href = phone ? 'https://wa.me/' + phone : 'https://wa.me/';
                return '<a class="btn btn-sm" target="_blank" rel="noopener" href="' + href + '?text=' + encodeURIComponent(text) + '">واتساب ' + esc(b.getAttribute('data-name')) + '</a>';
              }).join(' ');
              document.getElementById('absOut').innerHTML = '<div class="result"><p><b>تم حفظ ' + marked.length + ' غياب.</b> التنبيهات جاهزة للإرسال:</p><div class="btn-row">' + links + '</div><p class="hint" style="margin-top:8px">كل زر يفتح واتساب ولي الأمر بالرسالة جاهزة. الإرسال اليدوي مجاني، والآلي يحتاج خدمة مدفوعة.</p></div>';
            }).catch(function () { document.getElementById('absOut').innerHTML = '<p class="err">تعذر الحفظ. راجع صلاحياتك.</p>'; });
          });
        }
        paintAbsence();
      })
      .catch(function () { panel('<p class="err">تعذر تحميل الطلاب.</p>'); });
  }

  function marks() {
    panel('<h3>رفع درجات التقييم الأسبوعي</h3>' +
      '<p class="muted small">جهّز الملف في إكسل بعمودين: كود الطالب، والدرجة. احفظه بصيغة CSV، وارفعه هنا. الملف يُفحص بالكامل قبل أي حفظ: لو فيه سطر غلط، ما يتكتبش أي حاجة.</p>' +
      '<div class="form" style="max-width:none">' +
      '<div class="field"><label>المادة</label><input id="mSub" placeholder="مثال: الرياضيات"></div>' +
      '<div class="field"><label>رقم الأسبوع</label><input id="mWeek" class="ltr" inputmode="numeric" placeholder="12"></div>' +
      '<div class="field"><label>الدرجة العظمى</label><input id="mMax" class="ltr" inputmode="numeric" value="10"></div>' +
      '<div class="field"><label>ملف CSV</label><input id="mFile" type="file" accept=".csv,text/csv"></div>' +
      '<div class="btn-row"><button class="btn btn-primary" id="mGo" type="button">فحص ورفع</button></div>' +
      '<div id="mOut"></div></div>' +
      '<h3 style="margin-top:22px">آخر الدرجات المسجلة</h3><div id="mList"><p class="muted">جاري التحميل…</p></div>');
    authFetch('/rest/v1/assessments?select=mark,max_mark,week_no,students(full_name,code),subjects(name)&order=week_no.desc&limit=40')
      .then(function (rows) {
        document.getElementById('mList').innerHTML = rows.length ? '<div class="table-wrap"><table><thead><tr><th>الطالب</th><th>المادة</th><th>الأسبوع</th><th>الدرجة</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td>' + esc((r.students && r.students.full_name) || '—') + '</td><td>' + esc((r.subjects && r.subjects.name) || '—') + '</td><td>' + r.week_no + '</td><td>' + r.mark + ' / ' + r.max_mark + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="muted">مفيش درجات مسجلة بعد.</p>';
      }).catch(function () { document.getElementById('mList').innerHTML = '<p class="err">تعذر تحميل الدرجات.</p>'; });

    document.getElementById('mGo').addEventListener('click', function () {
      var out = document.getElementById('mOut');
      var sub = document.getElementById('mSub').value.trim();
      var week = parseInt(toLatin(document.getElementById('mWeek').value), 10);
      var max = parseFloat(toLatin(document.getElementById('mMax').value) || '10');
      var file = document.getElementById('mFile').files[0];
      if (!sub || !week || !file) { out.innerHTML = '<p class="err">اكتب المادة ورقم الأسبوع واختار الملف.</p>'; return; }
      var reader = new FileReader();
      reader.onload = function () {
        var lines = String(reader.result).split(/\r?\n/).filter(function (l) { return l.trim(); });
        var rows = [], bad = [];
        lines.forEach(function (l, i) {
          if (i === 0 && /code|كود/i.test(l)) return;
          var parts = l.split(',');
          var code = toLatin((parts[0] || '').trim()).replace(/\D/g, '');
          var mark = parseFloat(toLatin((parts[1] || '').trim()));
          if (!code || isNaN(mark) || mark < 0 || mark > max) { bad.push('سطر ' + (i + 1)); return; }
          rows.push({ code: code, mark: mark });
        });
        if (!rows.length) { out.innerHTML = '<p class="err">الملف مفيهوش صفوف صالحة.</p>'; return; }
        if (bad.length) { out.innerHTML = '<p class="err">الملف فيه أسطر غير صالحة: ' + esc(bad.slice(0, 8).join('، ')) + '. لم يتم حفظ أي شيء.</p>'; return; }
        out.innerHTML = '<p class="muted">جاري الرفع…</p>';
        authFetch('/rest/v1/rpc/import_marks', { method: 'POST', body: JSON.stringify({ p_subject: sub, p_week: week, p_max: max, p_rows: rows }) })
          .then(function (res) {
            if (res && res.error) { out.innerHTML = '<p class="err">' + esc(res.message || 'تعذر الرفع.') + '</p>'; return; }
            out.innerHTML = '<div class="result"><p><b>تم حفظ ' + res.saved + ' درجة</b> لمادة ' + esc(sub) + ' — الأسبوع ' + week + '.' + (res.skipped ? ' أُهمل ' + res.skipped + ' كود غير موجود.' : '') + '</p></div>';
          })
          .catch(function () { out.innerHTML = '<p class="err">تعذر الرفع. راجع صلاحياتك.</p>'; });
      };
      reader.readAsText(file, 'utf-8');
    });
  }


  function settings() {
    panel('<p class="muted">جاري التحميل…</p>');
    authFetch('/rest/v1/site_settings?select=key,value').catch(function () { return []; }).then(function (rows) {
      var get = function (k) { var r = (rows || []).filter(function (x) { return x.key === k; })[0]; return r ? r.value : ''; };
      var fields = [['pupils', 'عدد الطلاب'], ['attendance', 'نسبة الحضور %'], ['teachers', 'عدد المعلمين'], ['classes', 'عدد الفصول']];
      panel('<h3>أرقام المدرسة</h3><p class="muted small">هذه الأرقام تظهر على الصفحة الرئيسية. عدّلها بأرقام المدرسة الحقيقية.</p>' +
        '<div class="form" style="max-width:none">' + fields.map(function (f) {
          return '<div class="field"><label>' + f[1] + '</label><input id="set-' + f[0] + '" class="ltr" value="' + esc(get(f[0])) + '"></div>';
        }).join('') + '<div class="btn-row"><button class="btn btn-primary" id="saveSettings" type="button">حفظ</button></div><div id="setOut"></div></div>');
      document.getElementById('saveSettings').addEventListener('click', function () {
        var jobs = fields.map(function (f) {
          return authFetch('/rest/v1/rpc/set_setting', { method: 'POST', body: JSON.stringify({ p_key: f[0], p_value: document.getElementById('set-' + f[0]).value.trim() }) });
        });
        Promise.all(jobs).then(function () { document.getElementById('setOut').innerHTML = '<p class="hint">تم الحفظ. الصفحة الرئيسية هتعرض الأرقام الجديدة.</p>'; })
          .catch(function () { document.getElementById('setOut').innerHTML = '<p class="err">تعذر الحفظ.</p>'; });
      });
    });
  }

  function timetable() {
    panel('<p class="muted">جاري التحميل…</p>');
    Promise.all([
      authFetch('/rest/v1/period_times?select=period_no,starts_at,ends_at&order=period_no').catch(function () { return []; }),
      authFetch('/rest/v1/substitutions?select=grade,classroom,day_no,period_no,kind,note&on_date=eq.' + todayIso()).catch(function () { return []; })
    ]).then(function (r) {
      var times = r[0] || [], subs = r[1] || [];
      var dayNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
      panel('<h3>أوقات الحصص</h3><p class="muted small">الوقت بصيغة 24 ساعة. التغيير يسري على مؤشر الحصة الحالية في صفحة الجدول.</p>' +
        '<div class="table-wrap"><table><thead><tr><th>الحصة</th><th>تبدأ</th><th>تنتهي</th></tr></thead><tbody>' +
        times.map(function (t) {
          return '<tr><td>' + t.period_no + '</td><td><input class="ltr" data-p="' + t.period_no + '" data-k="s" value="' + String(t.starts_at).slice(0,5) + '" style="min-height:40px"></td>' +
            '<td><input class="ltr" data-p="' + t.period_no + '" data-k="e" value="' + String(t.ends_at).slice(0,5) + '" style="min-height:40px"></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="btn-row" style="margin-top:10px"><button class="btn btn-primary" id="saveTimes" type="button">حفظ الأوقات</button></div>' +
        '<h3 style="margin-top:24px">تغيير حصة اليوم</h3><p class="muted small">يُسجَّل بتاريخ اليوم فقط، ويختفي تلقائيًا بكرة.</p>' +
        '<div class="form" style="max-width:none">' +
        '<div class="field"><label>الصف</label><input id="subGrade" placeholder="الأول الثانوي"></div>' +
        '<div class="field"><label>الفصل (اختياري)</label><input id="subClass" placeholder="١/٢"></div>' +
        '<div class="field"><label>اليوم</label><select id="subDay">' + dayNames.map(function (d, i) { return '<option value="' + i + '">' + d + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>الحصة</label><select id="subPeriod">' + [1,2,3,4,5,6,7].map(function (n) { return '<option value="' + n + '">' + n + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>النوع</label><select id="subKind"><option value="free">حصة فراغ</option><option value="activity">نشاط</option><option value="other">أخرى</option></select></div>' +
        '<div class="field"><label>ملاحظة</label><input id="subNote" placeholder="مثال: المعلم غائب"></div>' +
        '<div class="btn-row"><button class="btn btn-primary" id="saveSub" type="button">تسجيل التغيير</button></div>' +
        '<div id="subOut"></div></div>' +
        '<h3 style="margin-top:24px">تغييرات النهاردة</h3>' +
        (subs.length ? '<div class="rows">' + subs.map(function (x) {
          return '<div class="row"><div class="row-main"><div class="row-name">' + esc(x.grade) + (x.classroom ? ' — ' + esc(x.classroom) : '') + '</div><div class="row-detail">' + dayNames[x.day_no] + ' · الحصة ' + x.period_no + ' · ' + esc(x.note || x.kind) + '</div></div></div>';
        }).join('') + '</div>' : '<p class="muted">مفيش تغييرات مسجلة النهاردة.</p>'));

      document.getElementById('saveTimes').addEventListener('click', function () {
        var inputs = Array.prototype.slice.call(document.querySelectorAll('[data-p]'));
        var rows = {};
        inputs.forEach(function (i) { var p = i.getAttribute('data-p'); rows[p] = rows[p] || {}; rows[p][i.getAttribute('data-k')] = i.value; });
        var list = Object.keys(rows).map(function (p) { return { period_no: Number(p), starts_at: rows[p].s, ends_at: rows[p].e }; });
        authFetch('/rest/v1/period_times', { method: 'POST', headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(list) })
          .then(function () { document.getElementById('subOut').innerHTML = '<p class="hint">تم حفظ الأوقات.</p>'; })
          .catch(function () { document.getElementById('subOut').innerHTML = '<p class="err">تعذر الحفظ.</p>'; });
      });
      document.getElementById('saveSub').addEventListener('click', function () {
        var body = {
          p_grade: document.getElementById('subGrade').value.trim(),
          p_classroom: document.getElementById('subClass').value.trim() || null,
          p_day: Number(document.getElementById('subDay').value),
          p_period: Number(document.getElementById('subPeriod').value),
          p_kind: document.getElementById('subKind').value,
          p_note: document.getElementById('subNote').value.trim() || null
        };
        if (!body.p_grade) { document.getElementById('subOut').innerHTML = '<p class="err">اكتب الصف.</p>'; return; }
        authFetch('/rest/v1/rpc/set_substitution', { method: 'POST', body: JSON.stringify(body) })
          .then(function (res) {
            document.getElementById('subOut').innerHTML = res && res.error ? '<p class="err">' + esc(res.message || 'تعذر التسجيل') + '</p>' : '<p class="hint">تم تسجيل التغيير لليوم.</p>';
          })
          .catch(function () { document.getElementById('subOut').innerHTML = '<p class="err">تعذر التسجيل.</p>'; });
      });
    });
  }

  function news() {
    panel('<p class="muted">جاري التحميل…</p>');
    authFetch('/rest/v1/news?select=id,title,category,published,published_at,created_at&order=created_at.desc&limit=50')
      .then(function (rows) {
        panel('<h3>الأخبار</h3>' + (rows.length ? '<div class="rows">' + rows.map(function (n) {
          return '<div class="row"><div class="row-main"><div class="row-name">' + esc(n.title) + '</div><div class="row-detail">' + esc(n.category) + '</div></div>' +
            '<button class="btn btn-sm" data-pub="' + n.id + '" data-to="' + (!n.published) + '">' + (n.published ? 'إلغاء النشر' : 'نشر') + '</button></div>';
        }).join('') + '</div>' : '<p class="muted">مفيش أخبار بعد.</p>') +
          '<h3 style="margin-top:20px">خبر جديد</h3><form class="form" id="addNews" style="max-width:none">' +
          '<div class="field"><label>العنوان</label><input name="title" required></div>' +
          '<div class="field"><label>النص</label><textarea name="body" required></textarea></div>' +
          '<div class="field"><label>التصنيف</label><select name="category"><option>إداري</option><option>تعليمي</option><option>أنشطة</option><option>امتحانات</option></select></div>' +
          '<div class="btn-row"><button class="btn btn-primary" type="submit">نشر</button></div></form>');
        document.getElementById('panel').addEventListener('click', function (e) {
          var b = e.target.closest('[data-pub]'); if (!b) return;
          var to = b.getAttribute('data-to') === 'true';
          authFetch('/rest/v1/news?id=eq.' + b.getAttribute('data-pub'), {
            method: 'PATCH', headers: { 'Prefer': 'return=minimal' },
            body: JSON.stringify({ published: to, published_at: to ? new Date().toISOString() : null })
          }).then(news).catch(function () { alert('تعذر التحديث'); });
        });
        document.getElementById('addNews').addEventListener('submit', function (e) {
          e.preventDefault();
          var f = this;
          authFetch('/rest/v1/news', {
            method: 'POST', headers: { 'Prefer': 'return=minimal' },
            body: JSON.stringify({ title: f.title.value.trim(), body: f.body.value.trim(), category: f.category.value, published: true, published_at: new Date().toISOString(), author: session.user.id })
          }).then(news).catch(function () { alert('تعذر النشر'); });
        });
      })
      .catch(function () { panel('<p class="err">تعذر تحميل الأخبار.</p>'); });
  }

  function stats() {
    panel('<p class="muted">جاري الحساب…</p>');
    Promise.all([
      authFetch('/rest/v1/students?select=id,classroom&limit=500').catch(function () { return []; }),
      authFetch('/rest/v1/absence?select=student_id,status&limit=2000').catch(function () { return []; }),
      authFetch('/rest/v1/term_marks?select=mark,max_mark,subjects(name)&limit=2000').catch(function () { return []; })
    ]).then(function (r) {
      var students = r[0] || [], abs = r[1] || [], marks = r[2] || [];
      var absent = abs.filter(function (a) { return a.status === 'absent'; }).length;
      var rate = abs.length ? Math.round((1 - absent / abs.length) * 100) : null;
      var bySubject = {};
      marks.forEach(function (m) {
        var name = (m.subjects && m.subjects.name) || '—';
        bySubject[name] = bySubject[name] || { pass: 0, all: 0 };
        bySubject[name].all++;
        if (Number(m.mark) >= Number(m.max_mark) / 2) bySubject[name].pass++;
      });
      var bars = Object.keys(bySubject).map(function (k) {
        var p = Math.round(bySubject[k].pass / bySubject[k].all * 100);
        return '<div class="bar"><span class="muted">' + esc(k) + '</span><span class="track"><i style="width:' + p + '%"></i></span><span>' + p + '%</span></div>';
      }).join('');
      panel('<h3>إحصائيات سريعة</h3><div class="stat">' +
        '<div><b>' + students.length + '</b><span>طالب مسجل</span></div>' +
        '<div><b>' + (rate === null ? '—' : rate + '%') + '</b><span>نسبة الحضور</span></div>' +
        '<div><b>' + absent + '</b><span>غياب مسجل</span></div>' +
        '<div><b>' + marks.length + '</b><span>درجة مسجلة</span></div></div>' +
        '<h3 style="margin-top:18px">نسبة النجاح لكل مادة</h3>' + (bars || '<p class="muted">مفيش درجات بعد.</p>'));
    });
  }

  document.getElementById('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = document.getElementById('loginErr');
    err.textContent = '';
    login(document.getElementById('lmail').value.trim(), document.getElementById('lpass').value)
      .then(function () { boot(); })
      .catch(function (x) { err.textContent = 'الدخول غير صحيح. راجع البريد وكلمة المرور.'; });
  });
  document.getElementById('logoutBtn').addEventListener('click', logout);
  if (session) boot();
})();
