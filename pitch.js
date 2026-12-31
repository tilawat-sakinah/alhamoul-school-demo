(function () {
  var present = 0, late = 0, absent = 3;
  var names = ['طالب تجريبي ١', 'طالب تجريبي ٢', 'طالب تجريبي ٣', 'طالب تجريبي ٤', 'طالب تجريبي ٥'];
  var phones = ['0100 000 0001', '0100 000 0002', '0100 000 0003'];
  var i = 0;

  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function refresh() {
    document.getElementById('gateCount').textContent = ar(present);
    document.getElementById('gateLate').textContent = ar(late);
    document.getElementById('gateAbsent').textContent = ar(absent);
    var total = present + late + absent;
    document.getElementById('gateRate').textContent = ar(Math.round((present + late) / total * 100)) + '٪';
  }
  function beep(ok) {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.type = 'sine'; o.frequency.value = ok ? 1180 : 320;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
      o.start(); o.stop(ctx.currentTime + 0.24);
    } catch (e) {}
  }
  document.getElementById('scanBtn').addEventListener('click', function () {
    var name = names[i % names.length], phone = phones[i % phones.length];
    i++;
    var isLate = i % 4 === 0;
    if (isLate) late++; else present++;
    refresh();
    beep(true);
    var msg = 'حضور — مدرسة الحامول الثانوية بنين\nالطالب: ' + name + '\nالوقت: ' + new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + '\nوصل الطالب المدرسة.';
    document.getElementById('scanOut').innerHTML =
      '<div class="result"><div class="meta"><span class="chip chip-red">محاكاة</span><span class="chip">' + (isLate ? 'متأخر' : 'حاضر') + '</span></div>' +
      '<p><b>' + name + '</b> — تم تسجيل ' + (isLate ? 'تأخير' : 'حضور') + '. (محاكاة، مفيش قراءة حقيقية)</p>' +
      '<p class="small muted">الرسالة اللي توصل لولي الأمر على واتساب <bdi>' + phone + '</bdi>:</p>' +
      '<pre class="preview">' + esc(msg) + '</pre>' +
      '<p class="hint">دي معاينة الرسالة. مفيش رسالة بتتبعت من الصفحة دي.</p></div>';
  });
  document.getElementById('resetBtn').addEventListener('click', function () {
    present = 0; late = 0; absent = 3; i = 0; refresh();
    document.getElementById('scanOut').innerHTML = '';
  });
  refresh();

  var answers = {
    documents: null,
    fees: null,
    uniform: null,
    transfer: null,
    absence: 'متابعة الغياب من بوابة الطالب: كود الطالب مع آخر ٤ أرقام من الرقم القومي، ثم تبويب «الغياب».'
  };
  var labels = { documents: 'المستندات المطلوبة', fees: 'المصروفات', uniform: 'الزي المدرسي', transfer: 'التحويلات من وإلى المدرسة' };
  document.getElementById('askChips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]'); if (!b) return;
    var k = b.getAttribute('data-q');
    var a = answers[k];
    document.getElementById('askOut').innerHTML = '<div class="result"><p><b>' + labels[k] + '</b></p>' +
      (a ? '<p>' + esc(a) + '</p>' : '<p class="muted">المدرسة لسه ما كتبتش الإجابة على السؤال ده. أول ما تضيفها من لوحة الإدارة، المساعد هيجاوب بيها.</p>') +
      '</div>';
  });
})();
