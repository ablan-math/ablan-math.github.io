/* جدول مواصفات الاختبار — صفحة تُطبع مع أسئلة الاختبار (للمعلم فقط).
   تستعمله exam-final.html و exam-review.html و exam-review2.html.
   البيانات من «جدول المواصفات رياضيات ٣م ف١» (الإدارة العامة للتعليم بالمنطقة الشرقية، ١٤٤٨):
   عدد الحصص لكل فصل، وعدد الأهداف في كل مستوى (معرفة، تطبيق، استدلال).
   المطلوب يُحسب بطريقة ملف الإدارة نفسها: نصيب الفصل = عدد حصصه ÷ مجموع الحصص،
   ثم يوزَّع نصيبه على المستويات بنسبة أهدافه فيها. */
(function () {
  var CH = { 1: { n: 'المعادلات الخطية', h: 19, o: [6, 16, 5] }, 2: { n: 'العلاقات والدوال الخطية', h: 19, o: [14, 25, 6] }, 3: { n: 'الدوال الخطية', h: 18, o: [4, 13, 4] }, 4: { n: 'المتباينات الخطية', h: 17, o: [8, 16, 5] }, 5: { n: 'أنظمة المعادلات الخطية', h: 22, o: [5, 12, 6] } };
  var LV = ['المعرفة', 'التطبيق', 'الاستدلال'];
  /* تصنيف فقرات اختبارات الفترة حسب المولّد: المعرفة للمفاهيم والتعاريف، والاستدلال للمسائل الحياتية */
  var KN = ['tc0', 'tc1', 'tc2', 'tc3', 'tc4', 'tc5', 'tc6', 'tc7', 'tc8', 'tc9', 'tc10', 'tc11', 'tc12', 'tc13', 'tc14', 'tc15', 'tc16', 'tc17', 'tc18', 'tc19', 'tc20', 'tc21', 'tc22', 'si_read', 'sys_type', 'best_method', 'fl_yint', 'identity', 'nosol', 'translate', 'indep', 'isfunc', 'linear', 'assoc', 'nl_read', 'comp_read'];
  var RE = ['abs_word', 'w_eq', 'w_rate', 'w_seq', 'si_word', 'w_pred', 'es_pred', 'ineq_word', 'w_ineq', 'sys_app', 'sys_model', 'es_word', 'sys_tbl', 'seq_word_es'];
  function level(gid, text) {
    if (gid === 'si_write') return /التكلفة/.test(text || '') ? 2 : 1;
    return KN.indexOf(gid) >= 0 ? 0 : RE.indexOf(gid) >= 0 ? 2 : 1;
  }
  var AD = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AD[+d]; }).replace(/\./g, '٫'); }
  function f1(x) { var r = Math.round(x * 10) / 10; return ar(r); }
  function f0(x) { return ar(Math.round(x * 100) / 100); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  /* chs: أرقام الفصول ، N: عدد الأسئلة ، M: الدرجة الكلية */
  function required(chs, N, M) {
    var H = chs.reduce(function (a, c) { return a + CH[c].h; }, 0), r = {};
    chs.forEach(function (c) {
      var o = CH[c].o, so = o[0] + o[1] + o[2], k = CH[c].h / H;
      r[c] = { q: o.map(function (x) { return N * k * x / so; }), m: o.map(function (x) { return M * k * x / so; }), w: k };
    });
    return r;
  }
  /* o = { title, info:[[عنوان، قيمة]...], chs, items:[{q:'الأول / ٣', les:'٢-٥', ch, lv, w}], M, foot } */
  function page(o) {
    var chs = o.chs, N = o.items.length, M = o.M, req = required(chs, N, M), act = {};
    chs.forEach(function (c) { act[c] = { q: [0, 0, 0], m: [0, 0, 0] }; });
    o.items.forEach(function (it) { var a = act[it.ch]; if (!a) return; a.q[it.lv]++; a.m[it.lv] += it.w; });
    var sum = function (a) { return a[0] + a[1] + a[2]; };
    var tq = [0, 0, 0], tm = [0, 0, 0], rq = [0, 0, 0], rm = [0, 0, 0];
    var rows = chs.map(function (c) {
      var a = act[c], r = req[c];
      [0, 1, 2].forEach(function (i) { tq[i] += a.q[i]; tm[i] += a.m[i]; rq[i] += r.q[i]; rm[i] += r.m[i]; });
      return '<tr><th rowspan="2" class="sp-ch">الفصل ' + ar(c) + '<small>' + CH[c].n + '</small></th><td rowspan="2">' + ar(CH[c].h) + '</td><td rowspan="2">' + ar(Math.round(r.w * 100)) + '٪</td>' +
        '<td class="sp-k">المطلوب</td>' + r.q.map(f1).map(td).join('') + td(f1(sum(r.q)), 'b') + r.m.map(f1).map(td).join('') + td(f1(sum(r.m)), 'b') + '</tr>' +
        '<tr class="sp-a"><td class="sp-k">في الاختبار</td>' + a.q.map(ar).map(td).join('') + td(ar(sum(a.q)), 'b') + a.m.map(f0).map(td).join('') + td(f0(sum(a.m)), 'b') + '</tr>';
    }).join('');
    function td(v, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + v + '</td>'; }
    var H = chs.reduce(function (a, c) { return a + CH[c].h; }, 0);
    var tot = '<tr class="sp-t"><th colspan="3" rowspan="2">المجموع (' + ar(H) + ' حصة)</th><td class="sp-k">المطلوب</td>' + rq.map(f1).map(td).join('') + td(ar(N), 'b') + rm.map(f1).map(td).join('') + td(ar(M), 'b') + '</tr>' +
      '<tr class="sp-t sp-a"><td class="sp-k">في الاختبار</td>' + tq.map(ar).map(td).join('') + td(ar(sum(tq)), 'b') + tm.map(f0).map(td).join('') + td(f0(sum(tm)), 'b') + '</tr>' +
      '<tr class="sp-t"><th colspan="4">الوزن النسبي للمستويات في الاختبار</th>' + tq.map(function (x) { return td(ar(Math.round(x / N * 100)) + '٪'); }).join('') + td('١٠٠٪') + tm.map(function (x) { return td(ar(Math.round(x / M * 100)) + '٪'); }).join('') + td('١٠٠٪') + '</tr>';
    var lvh = LV.map(function (l) { return '<th>' + l + '</th>'; }).join('');
    var main = '<table class="sp-tb"><tr><th rowspan="2">الفصل</th><th rowspan="2">عدد الحصص</th><th rowspan="2">الوزن النسبي</th><th rowspan="2"></th><th colspan="4">عدد الأسئلة</th><th colspan="4">الدرجات</th></tr><tr>' + lvh + '<th>المجموع</th>' + lvh + '<th>المجموع</th></tr>' + rows + tot + '</table>';
    var half = Math.ceil(N / 2), list = function (a) {
      return '<table class="sp-ls"><tr><th>م</th><th>السؤال / الفقرة</th><th>الدرس</th><th>المستوى</th><th>الدرجة</th></tr>' + a.map(function (it) { return '<tr><td>' + ar(it.i) + '</td><td>' + it.q + '</td><td>' + it.les + '</td><td>' + LV[it.lv] + '</td><td>' + f0(it.w) + '</td></tr>'; }).join('') + '</table>';
    };
    var its = o.items.map(function (it, i) { return Object.assign({ i: i + 1 }, it); });
    return '<div class="sp-head"><h2>' + esc(o.title) + '</h2><div class="sp-info">' + o.info.map(function (x) { return '<span><b>' + x[0] + ':</b> ' + esc(x[1]) + '</span>'; }).join('') + '</div></div>' + main +
      '<div class="sp-sub">توزيع الفقرات على الدروس والمستويات</div><div class="sp-lists">' + list(its.slice(0, half)) + list(its.slice(half)) + '</div>' +
      '<p class="sp-note">' + (o.note || '') + '</p><div class="sp-sign"><span>معلم المادة: ' + esc(o.teacher || '') + '</span><span>التوقيع: ...................</span><span>قائد المدرسة / المشرف التربوي: ...................</span></div>';
  }
  var css = '.spec-page .pc-in{font-size:13px}.sp-head{text-align:center;margin-bottom:6px}.sp-head h2{margin:0 0 4px;font-size:19px;color:#000}.sp-info{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px;font-size:13px;border:1.3px solid #333;padding:4px 8px;background:#f4f6f8}' +
    '.sp-tb,.sp-ls{width:100%;border-collapse:collapse;text-align:center}.sp-tb{font-size:12.5px;margin-top:6px}.sp-tb th,.sp-tb td,.sp-ls th,.sp-ls td{border:1.1px solid #333;padding:2px 3px}.sp-tb th{background:#e9edf1}.sp-ch small{display:block;font-weight:400;font-size:11px}' +
    '.sp-k{font-size:11.5px;white-space:nowrap}.sp-tb .b{font-weight:700}.sp-a td{background:#f6faf6;font-weight:700}.sp-t th,.sp-t td{background:#eef1f4}.sp-t.sp-a td{background:#e6f2e6}' +
    '.sp-sub{font-weight:700;margin:10px 0 4px;font-size:14px}.sp-lists{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start}.sp-ls{font-size:11.5px}.sp-ls th{background:#e9edf1}.sp-ls td{padding:1px 3px}' +
    '.sp-note{font-size:11.5px;color:#333;margin:8px 0 4px;line-height:1.7}.sp-sign{display:flex;justify-content:space-between;gap:10px;font-size:13px;margin-top:14px;flex-wrap:wrap}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  window.ExamSpec = { CH: CH, LV: LV, level: level, required: required, page: page };
})();
