/* أرشيف الطلاب — تُحمَّل من teacher-grades.html وتستعمل جلسة المعلم نفسها عبر initArchive(TG).
   الأرشفة تنقل صف الطالب من ورقة الفصل إلى ورقة «أرشيف الطلاب» فيختفي من كل الشاشات، وتبقى بياناته للعرض والاستعادة.
   الفتح يتطلب الرمز (نفس قفل سجل العمليات)، ويُغلق الإذن عند إغلاق النافذة. */
window.initArchive = function (TG) {
  'use strict';
  var tok = '', data = null, picked = {}, busy = false, gen = 0;
  var CN = { '3-1': 'ثالث / أول', '3-2': 'ثالث / ثاني', '3-3': 'ثالث / ثالث', '3-4': 'ثالث / رابع' };
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  var BEH = { 'ن': '😴 نوم', 'ز': '📢 إزعاج', 'ت': '⛔ تنمر', 'ج': '⭐ جيد' };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dateAr(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function num(v) { return v === null || v === undefined || v === '' ? '—' : String(v); }

  var css = document.createElement('style');
  css.textContent = '#arcModal{z-index:932}#arcAsk{z-index:946}' +
    '.ac-box{background:var(--card);color:var(--ink);border-radius:20px;box-shadow:var(--shadow);width:100%;max-width:720px;max-height:92vh;overflow:auto;padding:16px 18px;box-sizing:border-box}' +
    '.ac-h{display:flex;align-items:center;gap:10px;margin-bottom:10px}.ac-h h3{margin:0;flex:1;font-size:17px;font-weight:800}' +
    '.ac-x{border:0;background:var(--bg);color:var(--muted);width:34px;height:34px;border-radius:50%;font-size:16px;font-weight:700;cursor:pointer}' +
    '.ac-b{font-family:inherit;font-size:13px;font-weight:800;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:11px;padding:8px 14px;cursor:pointer}' +
    '.ac-b.pri{background:#0d9488;border-color:#0d9488;color:#fff}.ac-b.warn{background:#b45309;border-color:#b45309;color:#fff}.ac-b:disabled{opacity:.5;cursor:default}' +
    '.ac-tabs{display:flex;gap:8px;margin-bottom:12px}.ac-tabs .on{background:#0d9488;border-color:#0d9488;color:#fff}' +
    '.ac-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}.ac-row select,.ac-row input{font-family:inherit;font-size:13px;font-weight:700;padding:8px 10px;border-radius:10px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink)}' +
    '.ac-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;max-height:42vh;overflow:auto;margin-bottom:12px}' +
    '.ac-grid label{display:flex;gap:8px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:7px 10px;font-size:13px;font-weight:700;cursor:pointer}.ac-grid label.on{border-color:#b45309;background:rgba(245,158,11,.14)}' +
    '.ac-it{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px}.ac-it b{font-size:14px}.ac-it .m{flex:1;min-width:180px;font-size:12px;color:var(--muted);font-weight:700}' +
    '.ac-note{font-size:12.5px;font-weight:700;color:var(--muted);line-height:1.9;margin:0 0 10px}.ac-err{color:var(--neg2,#e5484d);font-size:13px;font-weight:700;min-height:20px;margin-top:8px}' +
    '.ac-al{background:#fef3c7;color:#78350f;border:1px solid #fcd34d;border-radius:12px;padding:9px 12px;font-size:12.5px;font-weight:700;line-height:1.8;margin:8px 0}' +
    '.ac-ok{background:#dcfce7;color:#14532d;border:1px solid #86efac;border-radius:12px;padding:9px 12px;font-size:13px;font-weight:700;line-height:1.8;margin:0 0 10px}' +
    '.ac-tw{overflow:auto;margin:6px 0 14px}.ac-t{border-collapse:collapse;width:100%;font-size:12.5px;font-weight:700}.ac-t th,.ac-t td{border:1px solid var(--line);padding:5px 7px;text-align:center}.ac-t th{background:var(--bg);font-weight:800}.ac-t td.r{text-align:right}' +
    '.ac-s{font-size:14px;font-weight:800;margin:10px 0 4px}' +
    '.ac-sp{display:inline-block;width:18px;height:18px;border:3px solid #f59e0b;border-top-color:transparent;border-radius:50%;animation:acsp .8s linear infinite;vertical-align:middle;margin-inline-end:8px}@keyframes acsp{to{transform:rotate(360deg)}}';
  document.head.appendChild(css);

  var M = document.createElement('div'); M.id = 'arcModal'; M.className = 'modal';
  M.innerHTML = '<div class="ac-box"><div class="ac-h"><h3 id="arcT">🗄 أرشيف الطلاب</h3><button type="button" class="ac-x" id="arcX" aria-label="إغلاق">✕</button></div>' +
    '<div id="arcGate" style="text-align:center;padding:10px 0"><p class="ac-note">للطلاب المنقولين أو المنسحبين: يختفون من المنصة، وتبقى درجاتهم محفوظة.<br>أدخل رمز الدخول نفسه للمتابعة.</p>' +
    '<div class="ac-row" style="justify-content:center"><input type="password" id="arcCode" inputmode="numeric" autocomplete="off" placeholder="الرمز" style="text-align:center"><button type="button" class="ac-b pri" id="arcOpen">فتح</button></div><div class="ac-err" id="arcErr"></div></div>' +
    '<div id="arcMain"></div></div>';
  document.body.appendChild(M);
  // نافذة التأكيد والتقدّم: تغطي ما تحتها فلا يُضغط الزر مرتين
  var A = document.createElement('div'); A.id = 'arcAsk'; A.className = 'modal';
  A.innerHTML = '<div class="ac-box" style="max-width:460px" role="dialog" aria-live="polite"><div class="ac-h"><h3 id="arcAT"></h3></div><div id="arcAB" style="font-size:13.5px;font-weight:700;line-height:1.9"></div><div class="ac-row" id="arcAF" style="margin:14px 0 0"></div></div>';
  document.body.appendChild(A);
  var tab = 'add', cls = '3-1', reason = 'منقول', okMsg = '';

  function post(action, extra) {
    var b = Object.assign({ action: action, opsToken: tok }, extra || {});
    return TG.fetch(TG.URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).then(TG.parse).then(function (r) {
      if (!r || r.status !== 'success') {
        var m = (r && r.message) || 'تعذّر الاتصال';
        if (m === 'OPS_LOCKED') { gate('انتهت مدة الفتح. أدخل الرمز مرة أخرى'); m = 'انتهت مدة الفتح. أدخل الرمز مرة أخرى'; }
        if (/إجراء غير معروف/.test(m)) m = 'الأرشيف يحتاج نشر Code.gs الجديد أولًا.';
        throw new Error(m);
      }
      return r.data || {};
    });
  }
  function gate(msg) {
    tok = ''; data = null; $('arcMain').innerHTML = ''; $('arcGate').style.display = ''; $('arcErr').textContent = msg || ''; $('arcCode').value = ''; $('arcT').textContent = '🗄 أرشيف الطلاب';
  }
  function open() { gate(''); okMsg = ''; picked = {}; cls = CN[TG.classSel.value] ? TG.classSel.value : '3-1'; M.classList.add('open'); setTimeout(function () { $('arcCode').focus(); }, 50); }
  function close(force) {
    if (busy && !force) return;
    gen++; busy = false;
    if (tok) post('opsLock').catch(function () {});
    gate(''); M.classList.remove('open'); A.classList.remove('open');
  }
  window.closeArchive = function () { if (M.classList.contains('open')) close(true); };

  function unlock() {
    var c = $('arcCode').value.trim(); if (!c) { $('arcErr').textContent = 'أدخل الرمز'; return; }
    var g = ++gen; $('arcOpen').disabled = true; $('arcErr').textContent = 'جارٍ التحقق…';
    post('opsUnlock', { code: c }).then(function (d) { if (g !== gen) return; tok = d.opsToken; $('arcCode').value = ''; return reload(); })
      .catch(function (e) { if (g === gen) { gate(e.message); } }).then(function () { $('arcOpen').disabled = false; });
  }
  function reload() {
    var g = gen; $('arcGate').style.display = 'none'; $('arcMain').innerHTML = '<div class="ac-note" style="text-align:center;padding:30px"><b class="ac-sp"></b>جارٍ التحميل…</div>';
    return post('archiveList').then(function (d) { if (g !== gen) return; data = d; render(); })
      .catch(function (e) { if (g === gen && tok) $('arcMain').innerHTML = '<div class="ac-err">' + esc(e.message) + '</div>'; });
  }
  function ids() { return Object.keys(picked); }
  function render() {
    $('arcT').textContent = '🗄 أرشيف الطلاب';
    var h = '<div class="ac-tabs"><button type="button" class="ac-b' + (tab === 'add' ? ' on' : '') + '" data-t="add">نقل إلى الأرشيف</button><button type="button" class="ac-b' + (tab === 'list' ? ' on' : '') + '" data-t="list">المؤرشفون (' + data.list.length + ')</button></div>' +
      (okMsg ? '<div class="ac-ok">' + okMsg + '</div>' : '');
    if (tab === 'add') {
      var l = data.active[cls] || [];
      h += '<div class="ac-row"><select id="arcCls" aria-label="الفصل">' + Object.keys(CN).map(function (k) { return '<option value="' + k + '"' + (k === cls ? ' selected' : '') + '>' + CN[k] + '</option>'; }).join('') + '</select>' +
        '<select id="arcWhy" aria-label="السبب">' + ['منقول', 'منسحب', 'سبب آخر'].map(function (x) { return '<option' + (x === reason ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select><input id="arcWhyT" maxlength="60" placeholder="اكتب السبب" style="display:' + (reason === 'سبب آخر' ? '' : 'none') + '"></div>' +
        '<p class="ac-note">اختر الطالب (' + l.length + ' طالبًا في الفصل):</p><div class="ac-grid">' +
        (l.map(function (s) { return '<label class="' + (picked[s.id] ? 'on' : '') + '"><input type="checkbox" data-p="' + esc(s.id) + '"' + (picked[s.id] ? ' checked' : '') + '>' + esc(s.name) + '</label>'; }).join('') || '<div class="ac-note">لا يوجد طلاب</div>') + '</div>' +
        '<button type="button" class="ac-b warn" id="arcGo"></button>';
    } else {
      h += data.list.length ? data.list.map(function (s) {
        return '<div class="ac-it"><b>' + esc(s.name) + '</b><span class="m">' + esc(CN[s.cls] || s.cls) + ' · ' + esc(s.reason) + ' · ' + esc(dateAr(s.at)) + '</span><button type="button" class="ac-b" data-v="' + esc(s.id) + '">👁 عرض درجاته</button><button type="button" class="ac-b" data-r="' + esc(s.id) + '">↩ استعادة</button></div>';
      }).join('') : '<p class="ac-note" style="text-align:center;padding:24px">الأرشيف فارغ</p>';
    }
    $('arcMain').innerHTML = h; go();
  }
  function go() { var b = $('arcGo'); if (b) { var n = ids().length; b.disabled = !n; b.textContent = n ? '🗄 أرشفة المحددين (' + n + ')' : '🗄 اختر طالبًا أولًا'; } }

  function ask(title, body, btns) {
    $('arcAT').textContent = title; $('arcAB').innerHTML = body; $('arcAF').innerHTML = '';
    (btns || []).forEach(function (b) { var e = document.createElement('button'); e.type = 'button'; e.className = 'ac-b ' + (b.c || ''); e.textContent = b.t; e.onclick = b.f; $('arcAF').appendChild(e); });
    A.classList.add('open');
  }
  function unask() { A.classList.remove('open'); }
  function wait(title, t) { ask(title, '<b class="ac-sp"></b>' + t); }
  function fail(e) { busy = false; ask('⚠ لم تكتمل العملية', esc(e.message), [{ t: 'حسنًا', c: 'pri', f: function () { unask(); if (tok) reload(); } }]); }

  function startArchive() {
    if (busy || !ids().length) return;
    if (TG.hasUnsent && TG.hasUnsent()) { ask('احفظ الدرجات أولًا', 'توجد درجات لم تُحفظ في الصفحة. أغلق الأرشيف واحفظها ثم أعد المحاولة.', [{ t: 'حسنًا', c: 'pri', f: unask }]); return; }
    var why = reason === 'سبب آخر' ? $('arcWhyT').value.trim() : reason;
    if (!why) { ask('السبب', 'اكتب السبب أولًا.', [{ t: 'حسنًا', c: 'pri', f: unask }]); return; }
    var c = cls, list = data.active[c].filter(function (s) { return picked[s.id]; }), sid = list.map(function (s) { return s.id; }), g = gen;
    busy = true; wait('فحص أثر الأرشفة…', 'لحظات من فضلك');
    post('archivePreview', { classId: c, ids: sid }).then(function (p) {
      if (g !== gen) return; busy = false;
      var ch = (p.changes || []).map(function (x) { return 'سقف ' + esc(x.what) + ' في الفترة ' + x.period + ': من ' + x.before + ' إلى ' + x.after + (x.all ? ' (كل الفصول)' : ' (هذا الفصل)'); });
      ask('تأكيد الأرشفة', '<div>' + esc(CN[c]) + ' — السبب: ' + esc(why) + '</div><ul style="margin:6px 0;padding-inline-start:22px">' + list.map(function (s) { return '<li>' + esc(s.name) + '</li>'; }).join('') + '</ul>' +
        '<div class="ac-note" style="margin:0">سيختفي من الكشوف والترتيب والدخول، ويُحذف من مجموعته. وتبقى درجاته في الأرشيف ويمكن استعادته.</div>' +
        (ch.length ? '<div class="ac-al">⚠ ستتغير درجات طلاب آخرين قليلًا، لأن السقف يُحسب من الأعلى نقاطًا:<br>' + ch.join('<br>') + '<br>الدرجات المثبّتة لا تتغير.</div>' : ''),
        [{ t: 'نعم، أرشفة', c: 'warn', f: function () { doArchive(c, sid, why, list); } }, { t: 'إلغاء', f: unask }]);
    }).catch(function (e) { if (g === gen) fail(e); });
  }
  function doArchive(c, sid, why, list) {
    if (busy) return; busy = true; var g = gen;
    wait('🗄 جارٍ الأرشفة…', 'يُنسخ إلى الأرشيف، ثم يُتأكد من النسخة، ثم يُنقل. لا تغلق الصفحة.');
    post('archiveStudents', { classId: c, ids: sid, reason: why }).then(function (d) {
      if (g !== gen) return; busy = false; picked = {}; tab = 'list';
      okMsg = '✅ نُقل إلى الأرشيف: ' + list.map(function (s) { return esc(s.name); }).join('، ') + (d.warn ? '<br>⚠ ' + esc(d.warn) : '');
      unask(); if (TG.changed) TG.changed(c); reload();
    }).catch(function (e) { if (g === gen) fail(new Error(e.message + ' — راجع قائمة «المؤرشفون» قبل إعادة المحاولة.')); });
  }
  function startRestore(id) {
    var s = data.list.filter(function (x) { return x.id === id; })[0]; if (!s || busy) return;
    ask('استعادة الطالب', 'إعادة «' + esc(s.name) + '» إلى ' + esc(CN[s.cls] || s.cls) + ' بكل درجاته؟<div class="ac-note" style="margin:6px 0 0">سيظهر في المجموعات ضمن «الطلاب المتبقون»، وتضعه أنت في مجموعة.</div>', [
      { t: 'نعم، استعادة', c: 'pri', f: function () {
        if (busy) return; busy = true; var g = gen; wait('↩ جارٍ الاستعادة…', 'لا تغلق الصفحة.');
        post('restoreStudent', { id: id }).then(function () { if (g !== gen) return; busy = false; okMsg = '✅ عاد «' + esc(s.name) + '» إلى ' + esc(CN[s.cls] || s.cls); unask(); if (TG.changed) TG.changed(s.cls); reload(); })
          .catch(function (e) { if (g === gen) fail(e); });
      } }, { t: 'إلغاء', f: unask }]);
  }

  function partTxt(v) { return v === '' ? '' : v === 'غ' ? 'غائب' : (Number(v) > 0 ? '+' : '') + v; }
  function behTxt(v) { return v.split(/\s+/).filter(Boolean).map(function (t) { var m = /^([نزتج])(?:@\d+)?(!?)$/.exec(t); return m ? BEH[m[1]] + (m[2] ? ' (ملغاة)' : '') : t; }).join('، '); }
  function view(id) {
    if (busy) return; var g = gen; busy = true; wait('جارٍ فتح درجاته…', 'لحظات من فضلك');
    post('archiveView', { id: id }).then(function (d) {
      if (g !== gen) return; busy = false; unask(); $('arcT').textContent = '👁 ' + d.name;
      var h = '<button type="button" class="ac-b" data-back="1">→ رجوع</button><p class="ac-note" style="margin-top:8px">' + esc(CN[d.cls] || d.cls) + ' · ' + esc(d.reason) + ' · أُرشف ' + esc(dateAr(d.at)) + (d.group ? ' · مجموعته: ' + esc(d.group.group) + (d.group.role ? ' (' + esc(d.group.role) + ')' : '') : '') + '<br>للعرض فقط.</p>';
      var per = [[1, d.b1], [2, d.b2]].filter(function (p) { return p[1]; });
      h += '<div class="ac-s">درجاته عند الأرشفة</div>' + (per.length ? '<div class="ac-tw"><table class="ac-t"><tr><th>الفترة</th><th>المشاركة</th><th>الواجبات</th><th>السلوك</th><th>المنصة</th><th>الاختبار</th><th>المجموع</th></tr>' +
        per.map(function (p) { var b = p[1]; return '<tr><td>' + (p[0] === 1 ? 'النصفي' : 'النهائي') + '</td><td>' + num(b.part) + '</td><td>' + num(b.hw) + '</td><td>' + num(b.beh) + '</td><td>' + num(b.plat) + '</td><td>' + num(b.exam) + '</td><td><b>' + num(b.total) + '</b></td></tr>'; }).join('') + '</table></div>' : '<p class="ac-note">لا توجد</p>');
      if (d.extra.length) h += '<div class="ac-tw"><table class="ac-t"><tr>' + d.extra.map(function (x) { return '<th>' + esc(x.h) + '</th>'; }).join('') + '</tr><tr>' + d.extra.map(function (x) { return '<td>' + esc(x.v) + '</td>'; }).join('') + '</tr></table></div>';
      h += '<div class="ac-s">المشاركة والسلوك والواجبات</div>' + (d.weeks.length ? '<div class="ac-tw"><table class="ac-t"><tr><th>الأسبوع</th>' + DAYS.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '<th>السلوك</th><th>الواجبات</th></tr>' +
        d.weeks.map(function (w) { return '<tr><td>' + w.w + '</td>' + w.days.map(function (x) { return '<td>' + esc(partTxt(x)) + '</td>'; }).join('') + '<td>' + esc(behTxt(w.beh)) + '</td><td>' + esc(w.hw) + '</td></tr>'; }).join('') + '</table></div>' : '<p class="ac-note">لا توجد</p>');
      h += '<div class="ac-s">الدروس والألعاب</div>' + (d.items.length ? '<div class="ac-tw"><table class="ac-t"><tr><th>العنصر</th><th>الدرجة</th></tr>' + d.items.map(function (x) { return '<tr><td class="r">' + esc(x.name) + '</td><td>' + num(x.grade) + '</td></tr>'; }).join('') + '</table></div>' : '<p class="ac-note">لا توجد</p>');
      $('arcMain').innerHTML = h;
    }).catch(function (e) { if (g === gen) fail(e); });
  }

  $('arcMain').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !data) return;
    if (b.dataset.t) { tab = b.dataset.t; okMsg = ''; render(); }
    else if (b.id === 'arcGo') startArchive();
    else if (b.dataset.v) view(b.dataset.v);
    else if (b.dataset.r) startRestore(b.dataset.r);
    else if (b.dataset.back) { okMsg = ''; render(); }
  });
  $('arcMain').addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'arcCls') { cls = t.value; picked = {}; render(); }
    else if (t.id === 'arcWhy') { reason = t.value; $('arcWhyT').style.display = reason === 'سبب آخر' ? '' : 'none'; }
    else if (t.dataset.p) { if (t.checked) picked[t.dataset.p] = 1; else delete picked[t.dataset.p]; t.closest('label').classList.toggle('on', t.checked); go(); }
  });
  $('arcOpen').addEventListener('click', unlock);
  $('arcCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') unlock(); });
  $('arcX').addEventListener('click', function () { close(false); });
  M.addEventListener('click', function (e) { if (e.target === M) close(false); });
  $('archiveBtn').addEventListener('click', open);
  window.addEventListener('beforeunload', function (e) { if (busy && A.classList.contains('open')) { e.preventDefault(); e.returnValue = ''; } });
};
