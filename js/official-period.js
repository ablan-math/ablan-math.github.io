/* الكليشة الرسمية لاختبارات الفترة (exam-review.html و exam-review2.html) — للمعلم فقط.
   بيانات المدرسة مشتركة مع صفحة الاختبار النهائي (ablan_official_v1)، وبيانات الفترة في ablan_official_period_v1.
   تعتمد على متغيرات الصفحة: exam, HEADER, AG, ar, setSeed, setMode, renderExam, renderImprove, askPrint */
(function () {
  var SHARED = 'ablan_official_v1', OWN = 'ablan_official_period_v1';
  var TEACH = !!(window.AccessGuard && window.AccessGuard.role === 'teacher');
  var P = /exam-review2/.test(location.pathname) ? { k: 'p2', n: 'الفترة الثانية' } : { k: 'p1', n: 'الفترة الأولى' };
  var ROLES = { main: 'اختبار ' + P.n, alt: 'الاختبار البديل لـ' + P.n.replace(/^ال/, 'ل'), imp: 'اختبار التحسين لـ' + P.n.replace(/^ال/, 'ل'), redo: 'اختبار الإعادة لـ' + P.n.replace(/^ال/, 'ل') };
  Object.keys(ROLES).forEach(function (k) { ROLES[k] = ROLES[k].replace('لـل', 'لل'); });
  var DEF = { dept: 'إدارة التعليم بالمنطقة الشرقية', school: 'متوسطة الأمين', subject: 'رياضيات', grade: 'الثالث المتوسط', year: '١٤٤٨ هـ', teacher: 'عبد العزيز خالد العبلان', corr: '', rev: '' };
  var ODEF = { role: 'main', time: 'حصة دراسية', date: '', total: '', closing: 'بالتوفيق والسداد لطلابي الأعزاء.' };
  var F = [['dept', 'إدارة التعليم'], ['school', 'المدرسة'], ['subject', 'المادة'], ['grade', 'الصف'], ['year', 'العام الدراسي'], ['teacher', 'معلم المادة'], ['corr', 'اسم المصحح (اختياري)'], ['rev', 'اسم المراجع (اختياري)'], ['time', 'الزمن'], ['date', 'اليوم والتاريخ (اختياري)'], ['total', 'الدرجة الكلية (اختياري)'], ['closing', 'عبارة الختام']];
  var on = false, used = {}, c = {};
  function read(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function load() {
    var s = read(SHARED).cfg || {}, o = read(OWN)[P.k] || {}; used = o.used || {}; c = {};
    Object.keys(DEF).forEach(function (k) { c[k] = k in s ? s[k] : DEF[k]; });
    Object.keys(ODEF).forEach(function (k) { c[k] = o.cfg && k in o.cfg ? o.cfg[k] : ODEF[k]; });
    if (!ROLES[c.role]) c.role = 'main';
  }
  function save() {
    var s = read(SHARED), o = read(OWN), own = {}; s.cfg = s.cfg || {};
    Object.keys(DEF).forEach(function (k) { s.cfg[k] = c[k]; });
    Object.keys(ODEF).forEach(function (k) { own[k] = c[k]; });
    o[P.k] = { cfg: own, used: used }; write(SHARED, s); write(OWN, o);
  }
  function esc(s) { return String(s).replace(/[&<>"']|\d/g, function (m) { return /\d/.test(m) ? '٠١٢٣٤٥٦٧٨٩'[m] : '&#' + m.charCodeAt(0) + ';'; }); }
  function $(id) { return document.getElementById(id); }
  var active = function () { return TEACH && on; };

  /* ---- أجزاء الورقة: تعيد الأصل كما هو إن لم تكن الكليشة الرسمية مفعّلة ---- */
  function header(kind) {
    var ed = TEACH ? '<button class="hdr-edit" onclick="OfficialPeriod.open()">✏️ ' + (on ? 'تعديل الكليشة الرسمية' : 'تحويل إلى كليشة رسمية') + '</button>' : '';
    if (!active()) return ed + (kind === 'improve' ? HEADER.replace(/اختبار الفترة (الأولى|الثانية)/, 'اختبار التحسين') : HEADER);
    return ed + '<div class="official-header"><div class="header-col header-right"><p>المملكة العربية السعودية</p><p>وزارة التعليم</p><p>' + esc(c.dept) + '</p><p>' + esc(c.school) + '</p></div><div class="header-col header-center"><img src="https://ablan-math.github.io/img/education.png" alt="شعار وزارة التعليم" class="logo" onerror="this.style.display=\'none\'"></div><div class="header-col header-left"><p>المادة: ' + esc(c.subject) + '</p><p>الصف: ' + esc(c.grade) + '</p><p>الزمن: ' + esc(c.time) + '</p>' + (c.date ? '<p>التاريخ: ' + esc(c.date) + '</p>' : '') + '</div></div>' +
      '<div class="op-title">' + ROLES[c.role] + ' — الفصل الدراسي الأول — العام الدراسي ' + esc(c.year) + '</div>' +
      '<div class="student-info-bar"><span><strong>اسم الطالب:</strong> .................................................</span><span><strong>الفصل:</strong> .................</span></div>' +
      '<table class="op-tb"><tr><th>الدرجة رقمًا</th><td class="op-n">' + (c.total ? '<i></i><i>' + esc(c.total) + '</i>' : '') + '</td><th>كتابة</th><td></td><th>المصحح</th><td>' + esc(c.corr) + '</td><th>المراجع</th><td>' + esc(c.rev) + '</td></tr></table>';
  }
  function foot(def) { return active() ? esc(c.subject) + ' — ' + ROLES[c.role] : def; }
  function closing(def) { return active() ? '<p>' + esc(c.closing) + '</p>' + (c.teacher ? '<p>معلم المادة: ' + esc(c.teacher) + '</p>' : '') : def; }

  /* ---- نافذة الإعداد ---- */
  function open() {
    if (!TEACH) return;
    load();
    var m = $('op-modal'); if (!m) { m = document.createElement('div'); m.id = 'op-modal'; m.className = 'modal-overlay'; m.onclick = function (e) { if (e.target === m) close(); }; document.body.appendChild(m); }
    m.innerHTML = '<div class="modal-content op" role="dialog" aria-label="إعداد اختبار رسمي"><h2>إعداد اختبار رسمي</h2><div class="op-g">' +
      '<label>الورقة<select id="op-paper"><option value="nexam">نسخة جديدة: الاختبار الكامل (١٥ سؤالًا)</option><option value="nimprove">نسخة جديدة: ٣ أسئلة مقالية (التحسين)</option><option value="cexam">النسخة المفتوحة الآن (رقم ' + ar(exam.seed) + '): كاملة</option><option value="cimprove">النسخة المفتوحة الآن (رقم ' + ar(exam.seed) + '): ٣ أسئلة مقالية</option></select></label>' +
      '<label>نوع الاختبار<select id="op-role">' + Object.keys(ROLES).map(function (k) { return '<option value="' + k + '"' + (k === c.role ? ' selected' : '') + '>' + ROLES[k] + '</option>'; }).join('') + '</select></label>' +
      F.map(function (f) { return '<label>' + f[1] + '<input type="text" id="op-' + f[0] + '" value="' + esc(c[f[0]]) + '"></label>'; }).join('') + '</div>' +
      '<p class="op-used" id="op-used"></p><div class="modal-buttons"><button class="btn btn-green" onclick="OfficialPeriod.apply(true)">اعتماد وطباعة</button><button class="btn" onclick="OfficialPeriod.apply()">اعتماد وعرض الورقة</button>' + (on ? '<button class="btn btn-amber" onclick="OfficialPeriod.end()">العودة للكليشة التدريبية</button>' : '') + '<button class="btn btn-gray" onclick="OfficialPeriod.close()">إلغاء</button></div></div>';
    var r = $('op-role'), p = $('op-paper');
    function showUsed() { var u = used[r.value]; $('op-used').innerHTML = u ? 'آخر ورقة طُبعت لـ«' + ROLES[r.value] + '»: نسخة رقم ' + ar(+u.s) + (u.t === 'improve' ? ' (٣ أسئلة مقالية)' : '') + (u.k === 'sp' ? ' — وفق جدول المواصفات' : '') + ' <button class="btn btn-gray" onclick="OfficialPeriod.reopen()">افتحها</button>' : ''; }
    r.onchange = function () { if (p.value[0] === 'n') p.value = r.value === 'imp' ? 'nimprove' : 'nexam'; showUsed(); };
    if (mode !== 'review') p.value = 'c' + mode; else if (c.role === 'imp') p.value = 'nimprove';
    showUsed(); m.style.display = 'flex';
  }
  function close() { var m = $('op-modal'); if (m) m.style.display = 'none'; }
  function take() { c.role = $('op-role').value; F.forEach(function (f) { c[f[0]] = $('op-' + f[0]).value.trim(); }); save(); on = true; }
  function show(seed, kind, print) { mode = kind; setSeed(seed); setMode(kind); close(); if (print) askPrint(); }
  function apply(print) { var v = $('op-paper').value; take(); show(v[0] === 'n' ? rseed() : exam.seed, v.slice(1), print); }
  function reopen() { var u = used[$('op-role').value]; take(); exam.kind = u.k === 'sp' ? 'sp' : ''; var ks = $('kind-sel'); if (ks) ks.value = exam.kind; show(+u.s, u.t === 'improve' ? 'improve' : 'exam'); }
  function end() { on = false; close(); renderExam(); renderImprove(); }

  /* ---- جدول المواصفات للورقة المفتوحة (يُطبع وحده في صفحة) ---- */
  function specHTML() {
    load();
    var imp0 = mode === 'improve', its = (imp0 ? imp : exam).items, sec = { mcq: 'الاختيار من متعدد', text: 'المقالي', sys: 'المقالي', tbl: 'المقالي' }, n = { mcq: 0, x: 0 };
    var items = its.map(function (it) { var q = it.q, k = q.type === 'mcq' ? 'mcq' : 'x', no = ++n[k]; return { q: (k === 'mcq' ? 'الاختيار' : 'المقالي') + ' / ' + ar(no), les: LESSONS[q.lesson].n, ch: LESSONS[q.lesson].ch, lv: ExamSpec.level(it.gid, q.t), w: it.max || q.max || 1 }; });
    var M = items.reduce(function (a, x) { return a + x.w; }, 0);
    var kind = (active() ? ROLES[c.role] : 'اختبار ' + P.n + (imp0 ? ' — التحسين' : '') + ' (نموذج تدريبي)') + (exam.kind === 'sp' ? ' — وفق جدول المواصفات' : '');
    return '<div class="page spec-page"><div class="page-content"><div class="pc-in">' + ExamSpec.page({ title: 'جدول مواصفات الاختبار', chs: P.k === 'p1' ? [1, 2] : [3, 4, 5], items: items, M: M, teacher: c.teacher,
      info: [['المادة', c.subject], ['الصف', c.grade], ['الفصل الدراسي', 'الأول'], ['العام الدراسي', c.year], ['الاختبار', kind], ['عدد الأسئلة', ar(items.length)], ['الدرجة', ar(M)]],
      note: '«المطلوب» محسوب بطريقة جدول مواصفات الإدارة العامة للتعليم بالمنطقة الشرقية ١٤٤٨هـ: نصيب كل فصل من عدد حصصه، ثم يوزَّع على المستويات بنسبة أهدافه، ويُقرَّب إلى أعداد صحيحة.' }) +
      '</div></div><div class="page-footer"><span>جدول المواصفات — ' + kind + '</span><span></span></div></div>';
  }
  function spec() {
    if (!TEACH || !window.ExamSpec) return;
    var m = $('sp-modal'); if (!m) { m = document.createElement('div'); m.id = 'sp-modal'; m.className = 'modal-overlay'; m.onclick = function (e) { if (e.target === m) m.style.display = 'none'; }; document.body.appendChild(m); }
    if (mode === 'review') setMode('exam');
    m.innerHTML = '<div class="modal-content spec-m"><div class="spec-sc">' + specHTML() + '</div><div class="modal-buttons"><button class="btn btn-green" onclick="OfficialPeriod.printSpec()">🖨 طباعة جدول المواصفات</button><button class="btn btn-gray" onclick="document.getElementById(\'sp-modal\').style.display=\'none\'">إغلاق</button></div></div>';
    m.style.display = 'flex';
  }
  function printSpec() {
    var m = $('sp-modal'); if (m) m.style.display = 'none';
    var d = $('sp-print'); if (!d) { d = document.createElement('div'); d.id = 'sp-print'; document.body.appendChild(d); }
    d.innerHTML = specHTML(); document.documentElement.classList.add('sp-only');
    var done = function () { document.documentElement.classList.remove('sp-only'); d.innerHTML = ''; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done); setTimeout(function () { window.print(); }, 50);
  }

  window.OfficialPeriod = { header: header, foot: foot, closing: closing, open: open, close: close, apply: apply, reopen: reopen, end: end, spec: spec, printSpec: printSpec };
  if (!TEACH) return;
  load();
  var st = document.createElement('style');
  st.textContent = '.hdr-edit{display:block;width:100%;margin:0 0 12px;padding:9px;border:2px dashed #28a745;border-radius:8px;background:#f0fbf3;color:#14672a;font:inherit;font-weight:700;font-size:15px;cursor:pointer}.hdr-edit:hover{background:#dff5e5}@media print{.hdr-edit{display:none!important}}html.fitmode .hdr-edit{display:none!important}' +
    '.op-title{text-align:center;font-weight:700;font-size:15px;border:1.5px solid #333;background:#eef1f4;padding:3px;margin-bottom:5px}.op-tb{width:100%;border-collapse:collapse;font-size:12.5px;text-align:center;margin-bottom:10px;table-layout:fixed}.op-tb th,.op-tb td{border:1.2px solid #333;padding:3px 4px;height:22px}.op-tb th{background:#eef1f4;width:11%}.op-n i{font-style:normal;display:block;min-height:16px}.op-n i+i{border-top:1px solid #333;font-weight:700}' +
    '.modal-content.spec-m{width:min(860px,96vw);max-width:none;max-height:94vh;overflow:auto;padding:12px}.spec-sc .page{margin:0 auto;box-shadow:none;border:1px solid #ccc}#sp-print{display:none}' +
    '@media print{html.sp-only body>*:not(#sp-print){display:none!important}html.sp-only #sp-print{display:block!important}html.sp-only #sp-print .page{margin:0!important;box-shadow:none!important}}' +
    '.modal-content.op{width:min(760px,94vw);max-width:none;max-height:92vh;overflow:auto;text-align:right}.op-g{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}.op-g label{display:flex;flex-direction:column;gap:3px;font-size:13.5px;font-weight:700;min-width:0}.op-g input,.op-g select{font:inherit;font-weight:400;font-size:15px;padding:7px 9px;border:1px solid #999;border-radius:6px;width:100%;box-sizing:border-box;background:#fff}.op-used{margin:10px 0 0;font-size:14px}@media(max-width:600px){.op-g{grid-template-columns:1fr}}';
  document.head.appendChild(st);
  document.addEventListener('DOMContentLoaded', function () {
    var sw = document.querySelector('.unit-switch');
    if (sw) sw.insertAdjacentHTML('beforeend', '<button class="btn btn-green" id="op-btn" onclick="OfficialPeriod.open()">🏛 اختبار رسمي</button>' + (window.ExamSpec ? '<button class="btn btn-teal" id="sp-btn" onclick="OfficialPeriod.spec()">📊 جدول المواصفات</button>' : ''));
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.addEventListener('beforeprint', function () { if (active() && mode !== 'review' && !document.documentElement.classList.contains('sp-only')) { used[c.role] = { s: exam.seed, t: mode, k: exam.kind || '' }; save(); } });
})();
