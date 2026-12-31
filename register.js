(function () {
  var S = window.SCHOOL, kind = 'طلب تسجيل';
  var name = document.getElementById('rname'), phone = document.getElementById('rphone'),
      grade = document.getElementById('rgrade'), msg = document.getElementById('rmsg'),
      out = document.getElementById('regOut');
  document.getElementById('rcount').textContent = '0';
  msg.addEventListener('input', function () { document.getElementById('rcount').textContent = String(msg.value.length); });
  document.getElementById('kindTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-kind]'); if (!b) return;
    kind = b.getAttribute('data-kind');
    Array.prototype.forEach.call(this.children, function (c) { c.setAttribute('aria-selected', c === b); });
  });

  function normPhone(raw) {
    var d = toLatin(raw).replace(/[\s\-()]/g, '').replace(/^\+/, '');
    if (d.indexOf('0020') === 0) d = d.slice(4);
    if (d.indexOf('20') === 0 && d.length === 12) d = '0' + d.slice(2);
    if (d[0] === '1' && d.length === 10) d = '0' + d;
    return d;
  }
  document.getElementById('regForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var errs = {};
    var n = name.value.trim(), p = normPhone(phone.value), m = msg.value.trim();
    if (n.length < 3 || !/[\u0600-\u06FFa-zA-Z]/.test(n)) errs.name = 'اكتب اسم ولي الأمر بالكامل.';
    if (!/^01[0125]\d{8}$/.test(p)) errs.phone = 'الرقم غير صحيح. اكتب ١١ رقمًا يبدأ بـ 010 أو 011 أو 012 أو 015.';
    if (kind === 'استفسار' && m.length < 10) errs.msg = 'اكتب سؤالك في سطرين على الأقل.';
    document.getElementById('e-name').textContent = errs.name || '';
    document.getElementById('e-phone').textContent = errs.phone || '';
    document.getElementById('e-msg').textContent = errs.msg || '';
    name.setAttribute('aria-invalid', errs.name ? 'true' : 'false');
    phone.setAttribute('aria-invalid', errs.phone ? 'true' : 'false');
    if (Object.keys(errs).length) { out.innerHTML = ''; return; }

    var text = kind + ' — ' + S.name + '\nالاسم: ' + n + '\nالموبايل: ' + p + '\nالصف: ' + grade.value +
      (m ? '\nالرسالة: ' + m : '') + '\n— أُرسلت من موقع المدرسة';
    var wa = S.whatsapp ? 'https://wa.me/' + S.whatsapp : 'https://wa.me/';
    out.innerHTML = '<div class="result"><h3>الرسالة جاهزة</h3><pre class="preview">' + esc(text) + '</pre>' +
      '<div class="btn-row"><a class="btn btn-teal" target="_blank" rel="noopener" href="' + wa + '?text=' + encodeURIComponent(text) + '">أرسل على واتساب</a>' +
      '<button class="btn" type="button" id="copyBtn">انسخ الرسالة</button></div>' +
      '<p class="hint" style="margin-top:10px">' + (S.whatsapp ? 'الزر يفتح محادثة المدرسة مباشرة.' : 'يفتح واتساب لتختار المحادثة. بعد إضافة رقم المدرسة يفتح محادثة المدرسة مباشرة.') +
      ' مفيش بيانات بتتخزن على أي سيرفر.</p></div>';
    document.getElementById('copyBtn').addEventListener('click', function () {
      var btn = this;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { btn.textContent = 'تم النسخ'; }, function () { btn.textContent = 'النسخ غير مسموح'; });
      else btn.textContent = 'النسخ غير مسموح';
    });
  });
})();
