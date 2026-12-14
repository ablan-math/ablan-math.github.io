/* مهام المجموعات: إنشاء مهمة من بنك الأسئلة (js/task-bank.js)، متابعة جاهزية المجموعات، سحب المختبَر ورصد درجته.
   تُحفظ المهام ضمن بيانات المجموعات نفسها (S.tasks). يستدعيها js/groups.js. */
window.GroupTasks = function (ctx) {
  'use strict';
  var LV = ['سهلة', 'متوسطة', 'صعبة'], ST = ['مُسندة', 'تستعد', 'جاهزة', 'تم الاختبار'];
  var draft = null, shown = null, shownM = 0, answers = {}, peek = {}, drawn = {};
  var esc = ctx.esc;

  function S() { return ctx.state(); }
  function tasks() { if (!S().tasks) S().tasks = []; return S().tasks; }
  function find(id) { return tasks().filter(function (t) { return t.id === id; })[0]; }
  function gIndex(gid) { for (var i = 0; i < S().groups.length; i++) if (S().groups[i].id === gid) return i; return -1; }
  function bank() { return window.TASK_BANK || { units: [], extra: [] }; }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

  var css = document.createElement('style');
  css.textContent =
    '.gt-card{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:12px;background:var(--card)}' +
    '.gt-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.gt-head b{font-size:15px;flex:1}' +
    '.gt-meta{font-size:11.5px;color:var(--muted);font-weight:700}.gt-late{color:#b91c1c}' +
    '.gt-lv{font-size:10.5px;font-weight:800;border-radius:8px;padding:1px 7px;margin-inline-end:6px;white-space:nowrap}.gt-lv.l0{background:#dcfce7;color:#166534}.gt-lv.l1{background:#fef3c7;color:#92400e}.gt-lv.l2{background:#fee2e2;color:#991b1b}' +
    '.gt-q{font-size:13.5px;margin:6px 0;line-height:1.9}.gt-a{font-size:12px;color:#0f766e;font-weight:700}' +
    '.gt-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px dashed var(--line);padding:8px 0}.gt-gn{min-width:90px;font-weight:800}' +
    '.gt-row select,.gt-new select,.gt-new input,.gt-new textarea{font-family:inherit;font-size:12.5px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink)}' +
    '.gt-row select.s2{background:#dcfce7;color:#166534}.gt-row select.s3{background:#e0f2fe;color:#075985}' +
    '.gt-who{font-size:16px;font-weight:800;background:#fde68a;color:#78350f;border-radius:10px;padding:3px 12px}' +
    '.gt-new{display:flex;flex-direction:column;gap:12px}.gt-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}' +
    '.gt-col{border:1px solid var(--line);border-radius:12px;padding:8px 10px}.gt-pick{display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-bottom:1px dashed var(--line);cursor:pointer}.gt-pick:last-child{border:0}.gt-pick input{margin-top:6px}' +
    '.gt-line{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;font-weight:700}' +
    '#gtPrint{display:none}@media print{body.gt-printing>*:not(#gtPrint){display:none!important}body.gt-printing{background:#fff!important}body.gt-printing #gtPrint{display:block;direction:rtl;color:#000;font-family:Cairo,sans-serif}' +
    '#gtPrint section{page-break-after:always;padding:6mm}#gtPrint section:last-child{page-break-after:auto}#gtPrint h2{margin:0 0 4px;font-size:20px}#gtPrint p{margin:2px 0;font-size:13px}' +
    '#gtPrint .pq{font-size:16px;margin-top:14px;page-break-inside:avoid;line-height:1.9}#gtPrint .sp{height:34mm;border-bottom:1px dashed #999}}' +
    '.gt-peek{font-family:inherit;font-size:10.5px;font-weight:700;border:1px solid var(--line);background:var(--bg);color:var(--muted);border-radius:8px;padding:1px 8px;cursor:pointer;margin-top:3px}' +
    '.gt-show{font-size:26px;line-height:2.1;padding:10px 6px}.gt-show .gt-lv{font-size:14px}' +
    '.gt-model{margin-top:10px;padding:4px 10px;background:var(--bg);border:1px solid var(--line);border-radius:10px;font-size:13px;font-weight:800}' +
    '.gt-vb{font-size:10.5px;font-weight:800;border-radius:8px;padding:1px 7px;background:#ede9fe;color:#5b21b6;margin-inline-start:6px;white-space:nowrap}' +
    '.gt-sent{font-size:11.5px;font-weight:800;border-radius:8px;padding:2px 8px;background:#dcfce7;color:#166534}' +
    '.gp-btn.on{outline:2px solid #6d28d9}';
  document.head.appendChild(css);

  // ===== النماذج: لكل سؤال من البنك ٣ بدائل بأرقام مختلفة (js/task-variants.js) =====
  // item.v = [[سؤال، إجابة] ×٣] ، ونموذج المجموعة t.g[gid].v : 0 = أ (الأصل) ، 1 = ب ، 2 = ج ، 3 = د
  var VN = ['أ', 'ب', 'ج', 'د'];
  function forms(q) { return [[q.q, q.a]].concat(q.v || []); }
  function qOf(q, m) { var L = forms(q); return L[m % L.length]; }
  function hasVar(t) { return t.items.some(function (q) { return q.v && q.v.length; }); }
  function gv(t, gid) { return ((t.g[gid] && t.g[gid].v) || 0) % 4; }
  function usedModels(t) {
    var u = {}; Object.keys(t.g).forEach(function (gid) { if (gIndex(gid) >= 0) u[gv(t, gid)] = 1; });
    return Object.keys(u).map(Number).sort();
  }
  function modelGroups(t, m) { return Object.keys(t.g).filter(function (gid) { return gIndex(gid) >= 0 && gv(t, gid) === m; }).map(function (gid) { return S().groups[gIndex(gid)].name; }); }
  function nextV(t) { var c = [0, 0, 0, 0]; Object.keys(t.g).forEach(function (k) { c[gv(t, k)]++; }); var m = 0; for (var i = 1; i < 4; i++) if (c[i] < c[m]) m = i; return m; }
  function varsOf(lv, i) {
    var k = draft.src.charAt(0) === 'u' ? 'u' + draft.src.slice(1) + '.' + draft.lesson + '.' + lv + '.' + i : 'x.' + draft.src + '.' + lv + '.' + i;
    var v = (window.TASK_VARIANTS || {})[k];
    return v && v.length ? v.map(function (x) { return [x[0], x[1]]; }) : null;
  }

  function lvTag(i) { return '<span class="gt-lv l' + i + '">' + LV[i] + '</span>'; }
  function btn(a, label, extra, cls) { return '<button type="button" class="gp-btn ' + (cls || '') + '" data-a="' + a + '"' + (extra || '') + '>' + label + '</button>'; }

  // الإجابة لا تظهر إلا بضغطة، حتى لو كانت الشاشة معروضة على الطلاب
  function peekBtn(k) { return '<button type="button" class="gt-peek" data-a="t-peek" data-k="' + k + '">' + (peek[k] ? 'إخفاء الإجابة' : 'عرض الإجابة') + '</button>'; }

  // ===== قائمة المهام =====
  function memberName(g, id) { var m = g.m.filter(function (x) { return String(x.id) === String(id); })[0]; return m ? ctx.dn(m.name) : ''; }
  function groupRow(t, gid) {
    var gi = gIndex(gid); if (gi < 0) return '';
    var g = S().groups[gi], st = t.g[gid], who = drawn[t.id + '|' + gid], whoName = who !== undefined ? memberName(g, who) : '';
    var tested = (st.done || []).map(function (id) { return memberName(g, id); }).filter(Boolean);
    var d = ' data-t="' + t.id + '" data-gid="' + gid + '"';
    return '<div class="gt-row"><span class="gt-gn" style="color:' + ctx.color(g)[1] + '">' + esc(g.name) + '</span>' +
      '<select class="s' + st.st + '" data-st="1"' + d + '>' + ST.map(function (x, i) { return '<option value="' + i + '"' + (st.st === i ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' +
      (hasVar(t) ? '<select data-ver="1"' + d + ' title="نموذج الأسئلة لهذه المجموعة">' + VN.map(function (x, i) { return '<option value="' + i + '"' + (gv(t, gid) === i ? ' selected' : '') + '>نموذج ' + x + '</option>'; }).join('') + '</select>' : '') +
      btn('t-draw', '🎲 اسحب طالبًا', d) + btn('t-drawS', '🎲 من فئة الدعم', d) +
      '<select data-choose="1"' + d + '><option value="">أو اختر…</option>' + g.m.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(ctx.dn(m.name)) + '</option>'; }).join('') + '</select>' +
      (whoName ? '<span class="gt-who">' + esc(whoName) + '</span>' + btn('t-score', '✏️ رصد درجته', d, 'pri') : '') +
      (tested.length ? '<span class="gt-meta">اختُبر: ' + esc(tested.join('، ')) + '</span>' : '') + '</div>';
  }
  // مجموعات فيها أعضاء ولم تُسند إليها المهمة (أُنشئت بعدها أو استُثنيت): زر لإسنادها
  function missingRow(t) {
    var miss = S().groups.filter(function (g) { return g.m.length && !t.g[g.id]; });
    if (!miss.length) return '';
    return '<div class="gt-row"><span class="gt-meta">غير مُسندة إلى:</span>' + miss.map(function (g) {
      return btn('t-addg', '+ ' + esc(g.name), ' data-t="' + t.id + '" data-gid="' + g.id + '"');
    }).join('') + '</div>';
  }
  function taskCard(t) {
    var allDone = Object.keys(t.g).every(function (k) { return t.g[k].st === 3; }), late = t.due && t.due < today() && !allDone;
    var d = ' data-t="' + t.id + '"';
    var sent = ctx.sentTo ? ctx.sentTo(t) : [];
    return '<div class="gt-card"><div class="gt-head"><b>' + esc(t.title) + '</b>' +
      '<span class="gt-meta' + (late ? ' gt-late' : '') + '">' + (t.type === 'long' ? 'مهمة ممتدة' : 'مهمة صفية') + (t.due ? ' — الموعد ' + esc(t.due) + (late ? ' (فات الموعد)' : '') : '') + (allDone ? ' — اكتملت ✓' : '') + '</span>' +
      '<span class="gt-meta">' + (t.hidden ? '🙈 مخفية عن الطلاب' : '📱 ظاهرة للطلاب') + '</span>' + (sent.length ? '<span class="gt-sent">✓ أُرسلت إلى: ' + esc(sent.join('، ')) + '</span>' : '') + '</div><div class="gt-head" style="margin-top:6px">' +
      btn('t-show', '🖥 عرض الأسئلة', d) + btn('t-ans', answers[t.id] ? 'إخفاء الإجابات' : '👁 كل الإجابات', d) + btn('t-print', '🖨 طباعة', d) +
      btn('t-vis', t.hidden ? 'إظهار للطلاب' : 'إخفاء عن الطلاب', d) + btn('t-send', '📤 إرسال لكل الفصول', d) + btn('t-del', 'حذف', d, 'dng') + '</div>' +
      (hasVar(t) ? usedModels(t).map(function (m) {
        return '<div class="gt-model">نموذج ' + VN[m] + ' <span class="gt-meta">— ' + esc(modelGroups(t, m).join('، ')) + '</span></div>' +
          t.items.map(function (q, i) { return qLine(t, qOf(q, m), q.lv, i, t.id + '|' + m + '|' + i); }).join('');
      }).join('') : t.items.map(function (q, i) { return qLine(t, [q.q, q.a], q.lv, i, t.id + '|' + i); }).join('')) +
      Object.keys(t.g).map(function (gid) { return groupRow(t, gid); }).join('') + missingRow(t) + '</div>';
  }
  function qLine(t, f, lv, i, k) {
    var open = answers[t.id] || peek[k];
    return '<div class="gt-q">' + lvTag(lv) + (i + 1) + '. ' + esc(f[0]) + (f[1] && !answers[t.id] ? ' ' + peekBtn(k) : '') + (open && f[1] ? '<div class="gt-a">الإجابة: ' + esc(f[1]) + '</div>' : '') + '</div>';
  }
  function listView() {
    var l = tasks();
    return '<div class="gt-line" style="margin-bottom:12px">' + btn('t-new', '+ مهمة جديدة', '', 'pri') +
      '<span class="gt-meta">لا يظهر اسم المختبَر إلا لحظة السحب، فتستعد المجموعة كلها.</span></div>' +
      (l.length ? l.slice().reverse().map(taskCard).join('') : '<div class="gp-empty">لا توجد مهام لهذا الفصل بعد.</div>');
  }
  function showView(t) {
    var V = hasVar(t), used = V ? usedModels(t) : [0], m = used.indexOf(shownM) >= 0 ? shownM : used[0];
    return '<div class="gt-line" style="margin-bottom:8px">' + btn('t-back', '→ رجوع إلى المهام') +
      (V ? used.map(function (x) { return btn('t-model', 'نموذج ' + VN[x], ' data-t="' + t.id + '" data-m="' + x + '"', x === m ? 'on' : ''); }).join('') : '') + '</div>' +
      '<div class="gt-show"><b>' + esc(t.title) + (V ? ' — نموذج ' + VN[m] : '') + '</b>' + (V ? '<div class="gt-meta" style="font-size:15px">' + esc(modelGroups(t, m).join('، ')) + '</div>' : '') +
      t.items.map(function (q, i) { return '<div>' + lvTag(q.lv) + (i + 1) + '. ' + esc(qOf(q, m)[0]) + '</div>'; }).join('') + '</div>';
  }

  // ===== طباعة: ورقة A4 لكل مجموعة مسندة إليها المهمة، بلا إجابات =====
  function printTask(t) {
    var box = document.getElementById('gtPrint');
    if (!box) { box = document.createElement('div'); box.id = 'gtPrint'; document.body.appendChild(box); }
    box.innerHTML = Object.keys(t.g).map(function (gid) {
      var gi = gIndex(gid); if (gi < 0) return '';
      var g = S().groups[gi];
      var names = g.m.map(function (m) { return ctx.dn(m.name); }).sort(function (a, b) { return a.localeCompare(b, 'ar'); });
      var m = gv(t, gid), V = hasVar(t);
      return '<section><h2>' + esc(t.title) + '</h2><p><b>مجموعة ' + esc(g.name) + '</b>' + (V ? ' — النموذج ' + VN[m] : '') + (t.due ? ' — الموعد: ' + esc(t.due) : '') + '</p><p>الأعضاء: ' + esc(names.join('، ')) + '</p>' +
        t.items.map(function (q, i) { return '<div class="pq"><b>' + (i + 1) + '.</b> ' + esc(qOf(q, m)[0]) + '<div class="sp"></div></div>'; }).join('') + '</section>';
    }).join('');
    document.body.classList.add('gt-printing');
    var done = function () { document.body.classList.remove('gt-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  }

  // ===== مهمة جديدة =====
  function newDraft() {
    var gids = {}; S().groups.forEach(function (g) { gids[g.id] = g.m.length > 0; }); // المجموعة الفارغة لا تُسند إليها افتراضيًا
    draft = { src: 'u0', lesson: 0, sel: [], title: '', type: 'class', due: '', gids: gids, vis: true, all: false };
  }
  function source() {
    var b = bank();
    if (draft.src.charAt(0) === 'u') {
      var u = b.units[parseInt(draft.src.slice(1), 10)], ls = u.lessons[draft.lesson] || u.lessons[0];
      return { unit: u, name: ls.t, q: ls.q };
    }
    var x = b.extra.filter(function (e) { return e.key === draft.src; })[0];
    return { name: x.t, q: x.q };
  }
  function picked(text) { return draft.sel.some(function (s) { return s.q === text; }); }
  function newView() {
    var b = bank();
    if (!b.units.length) return '<div class="gp-empty">لم يُحمَّل بنك الأسئلة. حدّث الصفحة.</div>' + btn('t-cancel', 'رجوع');
    var s = source();
    var srcSel = b.units.map(function (u, i) { return '<option value="u' + i + '"' + (draft.src === 'u' + i ? ' selected' : '') + '>' + esc(u.t) + '</option>'; }).join('') +
      b.extra.map(function (e) { return '<option value="' + e.key + '"' + (draft.src === e.key ? ' selected' : '') + '>' + esc(e.t) + '</option>'; }).join('');
    var lesSel = s.unit ? '<select data-f="lesson">' + s.unit.lessons.map(function (l, i) { return '<option value="' + i + '"' + (i === draft.lesson ? ' selected' : '') + '>' + esc(l.t) + '</option>'; }).join('') + '</select>' : '';
    var cols = s.q.map(function (list, lv) {
      return '<div class="gt-col">' + lvTag(lv) + list.map(function (q, i) {
        return '<label class="gt-pick"><input type="checkbox" data-pick="' + lv + ':' + i + '"' + (picked(q[0]) ? ' checked' : '') + '><span><span class="gt-q" style="display:block;margin:0">' + esc(q[0]) + '</span>' + peekBtn(draft.src + ':' + draft.lesson + ':' + lv + ':' + i) +
          (peek[draft.src + ':' + draft.lesson + ':' + lv + ':' + i] ? '<span class="gt-a" style="display:block">' + esc(q[1]) + '</span>' : '') + '</span></label>';
      }).join('') + '</div>';
    }).join('');
    return '<div class="gt-new"><div class="gt-line"><select data-f="src">' + srcSel + '</select>' + lesSel + '</div><div class="gt-cols">' + cols + '</div>' +
      '<div class="gt-col"><div class="gt-line">سؤال من عندك</div><div class="gt-line" style="margin-top:6px"><textarea id="gt-cq" rows="2" style="flex:1;min-width:220px" placeholder="نص السؤال"></textarea>' +
      '<input id="gt-ca" placeholder="الإجابة (اختيارية)"><select id="gt-cl">' + LV.map(function (x, i) { return '<option value="' + i + '"' + (i === 1 ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' + btn('t-custom', 'إضافة') + '</div></div>' +
      '<div class="gt-col"><div class="gt-line">الأسئلة المختارة (' + draft.sel.length + ')</div>' +
      (draft.sel.length ? draft.sel.map(function (q, i) { return '<div class="gt-q">' + lvTag(q.lv) + esc(q.q) + (q.v ? '<span class="gt-vb">' + (q.v.length + 1) + ' نماذج</span>' : '') + ' ' + btn('t-unpick', '✖', ' data-i="' + i + '"') + '</div>'; }).join('') +
        (draft.sel.some(function (q) { return q.v; }) ? '<div class="gt-meta">تأخذ كل مجموعة نموذجًا مختلفًا (أ، ب، ج، د) بأرقام مختلفة، في الطباعة وصفحة الطالب، وترى أنت إجابة كل نموذج.</div>' : '') : '<div class="gt-meta">اختر سؤالًا أو سؤالين من الأعمدة. يمكنك الجمع بين أكثر من درس.</div>') + '</div>' +
      '<div class="gt-line">عنوان المهمة <input data-f="title" style="flex:1;min-width:200px" value="' + esc(draft.title) + '" placeholder="يُترك فارغًا ليأخذ اسم الدرس"></div>' +
      '<div class="gt-line">النوع <select data-f="type"><option value="class"' + (draft.type === 'class' ? ' selected' : '') + '>صفية (في الحصة)</option><option value="long"' + (draft.type === 'long' ? ' selected' : '') + '>ممتدة (أيام أو أسابيع)</option></select>' +
      ' الموعد <input type="date" data-f="due" value="' + esc(draft.due) + '"></div>' +
      '<div class="gt-line">المجموعات: ' + S().groups.map(function (g) { return '<label><input type="checkbox" data-gsel="' + g.id + '"' + (draft.gids[g.id] ? ' checked' : '') + '> ' + esc(g.name) + '</label>'; }).join(' ') + '</div>' +
      '<div class="gt-line"><label><input type="checkbox" data-opt="vis"' + (draft.vis ? ' checked' : '') + '> تظهر للطلاب في صفحتهم (بلا إجابات)</label></div>' +
      '<div class="gt-line"><label><input type="checkbox" data-opt="all"' + (draft.all ? ' checked' : '') + '> أرسلها أيضًا لجميع مجموعات الفصول الأخرى</label></div>' +
      '<div class="gt-line">' + btn('t-save', 'حفظ المهمة وإسنادها', '', 'pri') + btn('t-cancel', 'إلغاء') + '</div></div>';
  }

  function view() {
    if (!S().groups.length) return '<div class="gp-empty">أنشئ المجموعات أولًا (توزيع تلقائي)، ثم أضف المهام.</div>';
    if (draft) return newView();
    var t = shown && find(shown);
    return t ? showView(t) : listView();
  }

  function draw(t, gid, supportOnly) {
    var gi = gIndex(gid); if (gi < 0) return;
    var pool = S().groups[gi].m.slice();
    if (supportOnly) pool = pool.filter(function (m) { return ctx.level(m) >= 3; });
    if (!pool.length) { alert(supportOnly ? 'لا يوجد في هذه المجموعة طالب من فئة الدعم.' : 'لا يوجد أعضاء في هذه المجموعة.'); return; }
    var done = t.g[gid].done || [], fresh = pool.filter(function (m) { return done.indexOf(m.id) < 0; });
    if (fresh.length) pool = fresh; // لا يتكرر المختبَر ما دام هناك من لم يُختبر
    drawn[t.id + '|' + gid] = pool[Math.floor(Math.random() * pool.length)].id;
    ctx.render();
  }

  function click(a, el) {
    var t = el.getAttribute('data-t') ? find(el.getAttribute('data-t')) : null, gid = el.getAttribute('data-gid');
    if (a === 't-peek') { var k = el.getAttribute('data-k'); peek[k] = !peek[k]; ctx.render(); }
    else if (a === 't-new') { newDraft(); peek = {}; ctx.render(); }
    else if (a === 't-cancel') { draft = null; ctx.render(); }
    else if (a === 't-unpick') { draft.sel.splice(parseInt(el.getAttribute('data-i'), 10), 1); ctx.render(); }
    else if (a === 't-custom') {
      var q = document.getElementById('gt-cq').value.trim();
      if (!q) { document.getElementById('gt-cq').focus(); return; }
      draft.sel.push({ q: q, a: document.getElementById('gt-ca').value.trim(), lv: parseInt(document.getElementById('gt-cl').value, 10) });
      ctx.render();
    } else if (a === 't-save') {
      var gids = S().groups.filter(function (g) { return draft.gids[g.id]; }).map(function (g) { return g.id; });
      if (!draft.sel.length) { alert('اختر سؤالًا واحدًا على الأقل.'); return; }
      if (!gids.length) { alert('اختر مجموعة واحدة على الأقل.'); return; }
      var st = {}; gids.forEach(function (id, n) { st[id] = { st: 0, done: [], v: n % 4 }; });
      var id0 = 't' + Date.now(), made = { id: id0, bid: id0, title: draft.title.trim() || source().name, type: draft.type, due: draft.due, items: draft.sel, g: st, hidden: !draft.vis };
      var toAll = draft.all;
      tasks().push(made);
      draft = null; peek = {}; ctx.save(); ctx.render();
      if (toAll) ctx.sendAll(made);
    } else if (!t) { if (a === 't-back') { shown = null; ctx.render(); } }
    else if (a === 't-show') { shown = t.id; shownM = hasVar(t) ? usedModels(t)[0] : 0; ctx.render(); }
    else if (a === 't-print') printTask(t);
    else if (a === 't-addg') { if (!t.g[gid]) { t.g[gid] = { st: 0, done: [], v: nextV(t) }; ctx.save(); ctx.render(); } }
    else if (a === 't-model') { shownM = parseInt(el.getAttribute('data-m'), 10) || 0; ctx.render(); }
    else if (a === 't-vis') { t.hidden = !t.hidden; ctx.save(); ctx.render(); }
    else if (a === 't-send') ctx.sendAll(t);
    else if (a === 't-ans') { answers[t.id] = !answers[t.id]; if (!answers[t.id]) peek = {}; ctx.render(); }
    else if (a === 't-del') {
      if (!confirm('حذف المهمة؟ تبقى النقاط التي رُصدت للطلاب.')) return;
      S().tasks = tasks().filter(function (x) { return x.id !== t.id; }); ctx.save(); ctx.render();
    } else if (a === 't-draw') draw(t, gid, false);
    else if (a === 't-drawS') draw(t, gid, true);
    else if (a === 't-score') {
      var gi = gIndex(gid), key = t.id + '|' + gid, id = drawn[key];
      var mi = -1; S().groups[gi].m.forEach(function (m, i) { if (String(m.id) === String(id)) mi = i; });
      if (mi < 0) return;
      ctx.score(gi, mi, function () {
        var s = t.g[gid]; if (!s.done) s.done = [];
        if (s.done.indexOf(S().groups[gi].m[mi].id) < 0) s.done.push(S().groups[gi].m[mi].id);
        s.st = 3; delete drawn[key]; ctx.save(); ctx.render();
      });
    }
  }

  function change(el) {
    if (el.hasAttribute('data-st')) { var t = find(el.getAttribute('data-t')); if (t) { t.g[el.getAttribute('data-gid')].st = parseInt(el.value, 10); ctx.save(); ctx.render(); } return; }
    if (el.hasAttribute('data-ver')) { var tv = find(el.getAttribute('data-t')); if (tv && tv.g[el.getAttribute('data-gid')]) { tv.g[el.getAttribute('data-gid')].v = parseInt(el.value, 10) || 0; ctx.save(); ctx.render(); } return; }
    if (el.hasAttribute('data-choose')) { if (el.value) { drawn[el.getAttribute('data-t') + '|' + el.getAttribute('data-gid')] = el.value; ctx.render(); } return; }
    if (!draft) return;
    if (el.hasAttribute('data-gsel')) { draft.gids[el.getAttribute('data-gsel')] = el.checked; return; }
    if (el.hasAttribute('data-opt')) { draft[el.getAttribute('data-opt')] = el.checked; return; }
    if (el.hasAttribute('data-pick')) {
      var p = el.getAttribute('data-pick').split(':'), lv = +p[0], q = source().q[lv][+p[1]];
      if (el.checked && !picked(q[0])) { var it = { q: q[0], a: q[1], lv: lv }, vv = varsOf(lv, +p[1]); if (vv) it.v = vv; draft.sel.push(it); }
      if (!el.checked) draft.sel = draft.sel.filter(function (s) { return s.q !== q[0]; });
      ctx.render(); return;
    }
    var f = el.getAttribute('data-f'); if (!f) return;
    if (f === 'lesson') draft.lesson = parseInt(el.value, 10);
    else if (f === 'src') { draft.src = el.value; draft.lesson = 0; }
    else { draft[f] = el.value; return; }
    ctx.render();
  }

  function reset() { draft = null; shown = null; shownM = 0; answers = {}; peek = {}; drawn = {}; }
  return { view: view, click: click, change: change, reset: reset };
};
