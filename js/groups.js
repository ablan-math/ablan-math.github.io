/* v2 — مجموعات التعلم التعاوني — تُحمَّل من teacher-grades.html وتستعمل جلسة المعلم نفسها عبر initGroups(TG).
   التخزين: ورقة «Groups» عبر getGroups/saveGroups، ونسخة احتياطية في localStorage. */
window.initGroups = function (TG) {
  'use strict';
  var COLORS = [['#dbeafe', '#1e40af'], ['#dcfce7', '#166534'], ['#ffedd5', '#9a3412'], ['#ede9fe', '#5b21b6'],
                ['#fce7f3', '#9d174d'], ['#cffafe', '#155e75'], ['#fef9c3', '#854d0e']];
  var COLOR_NAMES = ['أزرق', 'أخضر', 'برتقالي', 'بنفسجي', 'وردي', 'سماوي', 'أصفر'];
  var NAMES = ['الخوارزمي', 'ابن الهيثم', 'الكندي', 'البيروني', 'الطوسي', 'الخيام', 'ابن سينا', 'الفارابي', 'البتاني', 'ابن النفيس'];
  var LEVELS = ['متميز', 'جيد', 'يحتاج دعمًا', 'يحتاج دعمًا كبيرًا'];
  var ROLE_ICON = { 'قائد': '👑', 'متحدث': '🎤', 'مقرر': '✍️', 'ضابط الوقت': '⏱️', 'مدقق': '🔍' };
  var DEF_ROLES = ['قائد', 'متحدث', 'مقرر', 'ضابط الوقت', 'مدقق'];

  var S = null, CLS = '', roster = [], saveTimer = null, edOk = null, tool = null, sel = null, roleSel = 0, scoring = true, scoreTarget = null, scoreDone = null, tasksUi = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(v) { return String(Math.round(v * 100) / 100); }
  function dn(n) { return TG.displayName ? TG.displayName(n) : n; }
  function LK() { return 'tg_groups_' + CLS; }

  function blank() {
    return { n: 6, view: 'cards', showCoef: true, cfg: { cut: [50, 35, 20], coef: [1, 2, 3, 5], roles: DEF_ROLES.slice() }, groups: [], free: [], log: [] };
  }
  // قائمة أعضاء المجموعة، أو قائمة «المتبقون» حين gi = -1
  function L(gi) { return gi < 0 ? S.free : S.groups[gi].m; }
  function level(m) {
    if (m.ov) return m.ov;
    if (m.sc === null || m.sc === undefined) return 2;
    var c = S.cfg.cut;
    return m.sc >= c[0] ? 1 : m.sc >= c[1] ? 2 : m.sc >= c[2] ? 3 : 4;
  }
  // مجموع المجموعة = مجموع نقاط أفرادها + النقاط الإضافية للمجموعة
  function r2(v) { return Math.round(v * 100) / 100; }
  function total(g) { return r2(g.m.reduce(function (t, m) { return t + (m.pts || 0); }, g.pts || 0)); }
  function allMembers() { return S.groups.reduce(function (a, g) { return a.concat(g.m); }, S.free.slice()); }
  // raw = درجة الإجابة كما رصدها المعلم، والمحتسب = raw × معامل الطالب
  function addScore(m, raw) {
    var w = r2(raw * coef(m));
    m.pts = r2((m.pts || 0) + w); m.raw = r2((m.raw || 0) + raw);
    S.log.push({ sid: m.id, raw: raw, p: w });
    save(); render();
  }
  function undo() {
    var l = S.log.pop(); if (!l) return;
    if (l.sid !== undefined) {
      var m = allMembers().filter(function (x) { return String(x.id) === String(l.sid); })[0];
      if (m) { m.pts = r2((m.pts || 0) - l.p); m.raw = r2((m.raw || 0) - l.raw); }
    } else if (S.groups[l.g]) S.groups[l.g].pts = r2(S.groups[l.g].pts - l.p);
    save(); render();
  }
  function coef(m) { return S.cfg.coef[level(m) - 1] || 1; }
  function roleIcon(r) { return r ? (ROLE_ICON[r] || '▪') : ''; }

  // درجة الطالب من 60 قبل التحسين وإضافة المنصة وفائض الاختبار (كما في عمود «الأصلي» بسجل النصفي)
  function origScore(s, W) {
    var W2 = { part: W.participation, hw: W.homework, beh: W.behavior, plat: W.platform }, earned = 0, poss = 0;
    ['part', 'hw', 'beh', 'plat'].forEach(function (k) {
      var v = k === 'plat' ? ((s.pin && s.pin.platGrade != null) ? s.pin.platGrade : (s.live ? s.live.platGrade : null))
                           : ((s.pin && s.pin[k] != null) ? s.pin[k] : (s.live ? s.live[k] : null));
      if (v === null || v === undefined) return;
      poss += W2[k];
      earned += (k !== 'plat' && s.add && s.add[k] > 0) ? Math.max(0, v - s.add[k]) : v;
    });
    if (s.exam !== null && s.exam !== undefined) { poss += W.exam; earned += s.examInfo ? s.examInfo.raw : s.exam; }
    return poss > 0 ? Math.round(earned / poss * 600) / 10 : null;
  }

  // ===== واجهة النافذة =====
  var css = document.createElement('style');
  css.textContent =
    '#gpModal{z-index:930}#gpEd{z-index:945}#gpSnd{z-index:947}' +
    '.gp-box{background:var(--card);border-radius:18px;width:100%;max-width:1180px;max-height:94vh;overflow:auto;padding:16px 18px;box-sizing:border-box}' +
    '.gp-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}.gp-head h3{margin:0;flex:1;font-size:18px}' +
    '.gp-x{border:none;background:var(--bg);color:var(--muted);width:32px;height:32px;border-radius:50%;font-size:16px;cursor:pointer;font-weight:700}' +
    '.gp-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-bottom:12px}' +
    '.gp-tools label{display:flex;flex-direction:column;font-size:11px;font-weight:700;color:var(--muted);gap:3px}' +
    '.gp-tools select,.gp-tools input,.gp-fm select,.gp-fm input,.gp-fm textarea{font-family:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink)}' +
    '.gp-btn{font-family:inherit;font-size:12.5px;font-weight:700;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);cursor:pointer}' +
    '.gp-btn.pri{background:#0d9488;border-color:#0d9488;color:#fff}.gp-btn.dng{color:#b3263e;border-color:#e5484d}.gp-btn.on{background:#f59e0b;border-color:#f59e0b;color:#fff}' +
    '.gp-hint{background:#fef3c7;color:#92400e;border-radius:10px;padding:8px 12px;font-size:12.5px;font-weight:700;margin-bottom:10px}' +
    '.gp-m.gp-sel,.gp-seat.gp-sel{background:#fde68a;outline:2px solid #f59e0b;transform:scale(1.07);font-weight:800;z-index:2;border-radius:10px}.gp-seat.gp-sel{border-radius:99px}' +
    '.gp-tabs{display:flex;border:1px solid var(--line);border-radius:10px;overflow:hidden}.gp-tabs button{border:0;background:var(--card);color:var(--ink);font-family:inherit;font-size:12.5px;font-weight:700;padding:8px 12px;cursor:pointer}' +
    '.gp-tabs button.on{background:#0d9488;color:#fff}' +
    '.gp-sync{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-radius:12px;padding:7px 10px;margin-bottom:12px;background:var(--bg);font-size:12.5px;font-weight:800}' +
    '.gp-sync span{flex:1;min-width:200px}.gp-sync.ok{background:#dcfce7;color:#166534}.gp-sync.wait{background:#fef3c7;color:#92400e}.gp-sync.bad{background:#fee2e2;color:#991b1b}' +
    '.gp-sync .gp-btn{padding:5px 10px;font-size:12px}.gp-wb .gp-sync #gpPull,.gp-wb .gp-sync #gpHist{display:none}' +
    '.gp-st{font-size:11.5px;color:var(--muted);font-weight:700;margin-inline-start:auto}' +
    '.gp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}' +
    '.gp-card{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden}' +
    '.gp-ch{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;cursor:pointer;font-weight:800}' +
    '.gp-gn{font-size:15px}.gp-pts{font-size:20px;font-weight:800;line-height:1}.gp-pts small{font-size:10px;margin-inline-start:3px;font-weight:700}' +
    '.gp-cb{padding:6px 10px}.gp-m{display:flex;align-items:center;gap:6px;padding:5px 2px;font-size:13px;cursor:pointer;border-bottom:1px dashed var(--line)}.gp-m:last-child{border:0}' +
    '.gp-m.ld .gp-mn{font-weight:800}.gp-ri{width:18px;text-align:center}.gp-mn{flex:1}.gp-rl{font-size:10.5px;color:var(--muted);font-weight:700}' +
    '.gp-cf{font-size:11px;font-weight:800;border-radius:8px;padding:0 6px;background:var(--bg);color:var(--muted)}.gp-cf.l3{background:#fef3c7;color:#b45309}.gp-cf.l4{background:#fee2e2;color:#b91c1c}.gp-cf.l2{background:#e0f2fe;color:#0369a1}' +
    '.gp-pin{border:0;background:transparent;cursor:pointer;font-size:14px;opacity:.3;padding:0 3px;filter:grayscale(1)}.gp-pin.on{opacity:1;filter:none}' +
    '.gp-del{border:0;background:transparent;cursor:pointer;font-size:13px;opacity:.35;padding:0 3px}.gp-del:hover{opacity:1}.gp-wb .gp-del{display:none}' +
    '.gp-card.pinned{border:2px solid #f59e0b}.gp-free{border:2px dashed #9ca3af}' +
    '.gp-none{font-size:12px;color:var(--muted);padding:8px 0}' +
    '.gp-tbls{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;justify-items:center}.gp-tb{position:relative;width:250px;height:250px}' +
    '.gp-ctr{position:absolute;left:75px;top:75px;width:100px;height:100px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-weight:800;font-size:13px;padding:6px;cursor:pointer;box-sizing:border-box}' +
    '.gp-ctr b{font-size:20px}.gp-seat{position:absolute;width:84px;text-align:center;font-size:11.5px;font-weight:700;padding:4px 2px;border-radius:99px;background:var(--card);border:1px solid var(--line);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}' +
    '.gp-seat.ld{border-width:2px}' +
    '.gp-pg{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-bottom:10px}' +
    '.gp-ph{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-weight:800}.gp-ph .gp-gn{flex:1}' +
    '.gp-pb{font-family:inherit;font-size:13px;font-weight:700;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:12px;padding:7px 12px;margin:0 0 6px 6px;cursor:pointer}' +
    '.gp-pb b{margin-inline-start:6px;color:#0d9488}.gp-pb:active{transform:scale(.96)}' +
    '.gp-empty{text-align:center;color:var(--muted);padding:40px 10px;font-weight:700;line-height:2}' +
    '.gp-fm{display:flex;flex-direction:column;gap:10px}.gp-fm label{display:flex;flex-direction:column;gap:3px;font-size:12px;font-weight:700;color:var(--muted)}' +
    '.gp-row{display:flex;gap:8px}.gp-row>*{flex:1}' +
    '.gp-wb .gp-tools{display:none}.gp-wb .gp-gn{font-size:24px}.gp-wb .gp-m{font-size:20px;padding:9px 2px}.gp-wb .gp-pts{font-size:32px}.gp-wb .gp-grid{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}.gp-wb .gp-cf{display:none}.gp-wb .gp-free,.gp-wb .gp-pin,.gp-wb .gp-hint{display:none}.gp-wb.gp-entry .gp-m:hover,.gp-wb.gp-entry .gp-seat:hover{background:#ccfbf1;border-radius:10px}.gp-wb .gp-mp{font-size:18px}' +
    '.gp-mp{font-size:12px;font-weight:800;color:#0f766e;background:#ccfbf1;border-radius:8px;padding:0 7px}' +
    '.gp-keys{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.gp-keys button{font-family:inherit;font-size:24px;font-weight:800;padding:14px 0;border-radius:14px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}.gp-keys button.neg{color:#b3263e}' +
    '.gp-wbx{display:none}.gp-wb .gp-wbx{display:inline-block}' +
    '.gp-sr{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:14px;font-weight:700}.gp-sr span{flex:1;color:var(--muted);font-size:12.5px}.gp-sr i{width:22px;text-align:center;font-style:normal}' +
    '.gp-sr.run{background:#fef3c7;border-color:#fcd34d;color:#78350f}.gp-sr.run span{color:#92400e}.gp-sr.ok{background:#dcfce7;border-color:#86efac;color:#14532d}.gp-sr.ok span{color:#166534}.gp-sr.bad{background:#fee2e2;border-color:#fca5a5;color:#7f1d1d}.gp-sr.bad span{color:#991b1b}' +
    '.gp-spin{display:inline-block;width:16px;height:16px;border:3px solid #f59e0b;border-top-color:transparent;border-radius:50%;animation:gpspin .8s linear infinite;vertical-align:middle}@keyframes gpspin{to{transform:rotate(360deg)}}' +
    '.gp-sbar{height:8px;border-radius:99px;background:var(--line);overflow:hidden;margin:10px 0 12px}.gp-sbar div{height:100%;width:0;background:#0d9488;transition:width .3s}';
  document.head.appendChild(css);

  var modal = document.createElement('div');
  modal.id = 'gpModal'; modal.className = 'modal';
  modal.innerHTML =
    '<div class="gp-box" id="gpBox">' +
    '<div class="gp-head"><h3>👥 مجموعات التعلم</h3><button class="gp-btn gp-wbx on" id="gpScore" type="button">✏️ رصد الدرجات</button><button class="gp-btn gp-wbx" id="gpUndoB" type="button">↶ تراجع</button><button class="gp-btn gp-wbx" id="gpWbOff" type="button">خروج من وضع السبورة</button><button class="gp-x" id="gpClose" type="button">✕</button></div>' +
    '<div class="gp-tools" id="gpTools">' +
    '<label>الفصل<select id="gpClass"></select></label>' +
    '<label>درجات الفترة<select id="gpPer"><option value="1">الأولى (النصفي)</option><option value="2">الثانية (النهائي)</option></select></label>' +
    '<label>عدد المجموعات<select id="gpN"></select></label>' +
    '<button class="gp-btn pri" id="gpDist" type="button">🎲 توزيع تلقائي</button>' +
    '<button class="gp-btn" id="gpLeadM" type="button">🎭 أدوار يدوي</button>' +
    '<button class="gp-btn" id="gpLead" type="button">🎭 أدوار تلقائي</button>' +
    '<button class="gp-btn" id="gpSwap" type="button">🔄 تعديل الأفراد</button>' +
    '<button class="gp-btn" id="gpAdd" type="button">+ مجموعة</button>' +
    '<button class="gp-btn" id="gpCfg" type="button">⚙ المعاملات والأدوار</button>' +
    '<button class="gp-btn" id="gpImp" type="button">📥 استيراد</button>' +
    '<div class="gp-tabs" id="gpTabs"><button data-v="cards" type="button">بطاقات</button><button data-v="tables" type="button">طاولات</button><button data-v="points" type="button">النقاط</button><button data-v="tasks" type="button">📝 المهام</button></div>' +
    '<label style="flex-direction:row;align-items:center;gap:5px"><input type="checkbox" id="gpShowCf"> إظهار المعامل</label>' +
    '<button class="gp-btn" id="gpWb" type="button">🖥 وضع السبورة</button>' +
    '<span class="gp-st" id="gpSt"></span></div>' +
    '<div class="gp-sync" id="gpSync"><span id="gpSyncT"></span>' +
    '<button class="gp-btn pri" id="gpSaveNow" type="button" title="يحفظ نسخة هذا الجهاز في الشيت ثم يقرؤها للتأكد، فتظهر في بقية الأجهزة">💾 حفظ في الشيت</button>' +
    '<button class="gp-btn" id="gpPull" type="button" title="يعرض آخر نسخة محفوظة في الشيت">🔄 تحديث من الشيت</button>' +
    '<button class="gp-btn" id="gpHist" type="button">🕘 النسخ السابقة</button></div>' +
    '<div id="gpBody"></div></div>';
  document.body.appendChild(modal);

  var ed = document.createElement('div');
  ed.id = 'gpEd'; ed.className = 'modal';
  ed.innerHTML = '<div class="gp-box" style="max-width:440px"><div class="gp-head"><h3 id="gpEdT"></h3><button class="gp-x" id="gpEdX" type="button">✕</button></div>' +
    '<div class="gp-fm" id="gpEdB"></div><div class="gp-row" style="margin-top:14px" id="gpEdBtns"></div></div>';
  document.body.appendChild(ed);

  // نافذة تقدّم الإرسال: تغطي الشاشة أثناء الإرسال فلا يُضغط الزر مرتين، ولا تُغلق حتى تظهر النتيجة
  var snd = document.createElement('div');
  snd.id = 'gpSnd'; snd.className = 'modal';
  snd.innerHTML = '<div class="gp-box" style="max-width:480px" role="dialog" aria-live="polite"><div class="gp-head"><h3 id="gpSndT"></h3></div>' +
    '<div id="gpSndM" style="font-size:13px;font-weight:700;line-height:1.8"></div><div class="gp-sbar"><div id="gpSndP"></div></div><div id="gpSndL"></div>' +
    '<div class="gp-row" style="margin-top:14px"><button class="gp-btn pri" id="gpSndX" type="button"></button></div></div>';
  document.body.appendChild(snd);

  var clsSel = $('gpClass');
  clsSel.innerHTML = TG.classSel.innerHTML;
  var nSel = $('gpN');
  for (var i = 2; i <= 10; i++) nSel.insertAdjacentHTML('beforeend', '<option value="' + i + '">' + i + ' مجموعات</option>');

  function setSt(t) { $('gpSt').textContent = t || ''; }

  // ===== الحفظ =====
  // الشيت هو المرجع الوحيد بين الأجهزة. لكل فصل رقم نسخة (baseRev) يُرسل مع كل حفظ؛ إن كان جهاز آخر قد حفظ بعده
  // التعديلات تبقى على هذا الجهاز ولا تصل الشيت إلا بزر «حفظ في الشيت» (يسأل إن وُجدت نسخة أحدث، ثم يحفظ ويقرأ للتحقق).
  // لا تُستبدل نسخة هذا الجهاز بنسخة الشيت إلا بعد وضعها في «النسخ السابقة» (محليًا)، والخادم يحتفظ بالقديمة عند كتابة جهاز آخر.
  var baseRev = null, dirty = false, inflight = false, editSeq = 0, gen = 0;
  var srvInfo = { at: '', dev: '' }, oldServer = false, lastErr = '';
  var DEV = (function () {
    var id = ''; try { id = localStorage.getItem('tg_dev_id') || ''; } catch (e) {}
    if (!id) { id = Math.random().toString(36).slice(2, 6); try { localStorage.setItem('tg_dev_id', id); } catch (e) {} }
    var u = navigator.userAgent, os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'جهاز';
    var br = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : '';
    return os + (br ? ' · ' + br : '') + ' #' + id;
  })();
  function MK(c) { return 'tg_groups_meta_' + (c === undefined ? CLS : c); }
  function getMeta(c) { try { return JSON.parse(localStorage.getItem(MK(c)) || 'null') || {}; } catch (e) { return {}; } }
  function setMeta() { try { localStorage.setItem(MK(), JSON.stringify({ rev: baseRev, dirty: dirty })); } catch (e) {} }
  function hm(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; return d.toLocaleString('ar-SA-u-nu-latn', { weekday: 'short', hour: 'numeric', minute: '2-digit' }); }
  // teacher-grades.html يستبدل اسم الجهاز باسم «سجل العمليات» (… · رمز tg_dev)، فيُعدّ هو أيضًا هذا الجهاز
  function isMe(d) { var id = ''; try { id = localStorage.getItem('tg_dev') || ''; } catch (e) {} return d === DEV || (!!id && String(d).slice(-(id.length + 3)) === ' · ' + id); }
  function devName(d) { return !d ? 'جهاز غير معروف' : isMe(d) ? 'هذا الجهاز' : 'جهاز آخر (' + d + ')'; }
  function members(raw) { try { var d = typeof raw === 'string' ? JSON.parse(raw) : raw; return (d.groups || []).reduce(function (t, g) { return t + (g.m || []).length; }, 0); } catch (e) { return 0; } }

  // نسخ هذا الجهاز السابقة (آخر 6 لكل فصل)
  function BK(c) { return 'tg_groups_bak_' + (c === undefined ? CLS : c); }
  function getBaks() { try { return JSON.parse(localStorage.getItem(BK()) || '[]') || []; } catch (e) { return []; } }
  function backupLocal(raw, why) {
    if (!raw || !members(raw)) return;
    var l = getBaks(); if (l.length && l[0].data === raw) return;
    l.unshift({ at: new Date().toISOString(), why: why, data: raw }); l = l.slice(0, 6);
    try { localStorage.setItem(BK(), JSON.stringify(l)); } catch (e) { try { localStorage.setItem(BK(), JSON.stringify(l.slice(0, 2))); } catch (e2) {} }
  }

  // رمز قصير لمحتوى النسخة: إن تطابق الرقم والرمز في جهازين فالبيانات نفسها
  function fp(raw) { if (!raw) return ''; var h = 5381; for (var i = 0; i < raw.length; i++) h = ((h * 33) ^ raw.charCodeAt(i)) >>> 0; return h.toString(36).slice(-4).toUpperCase(); }
  // newer = آخر ما وُجد في الشيت إن كان يختلف عن النسخة التي بُني عليها هذا الجهاز (لا يُحمَّل تلقائيًا)
  var newer = null;
  function renderSync() {
    var t = $('gpSyncT'), box = $('gpSync'); if (!t) return;
    var cls = 'ok', msg = '';
    if (!S) cls = '';
    else if (inflight) { cls = 'wait'; msg = '⏳ جارٍ الحفظ في الشيت والتحقق…'; }
    else {
      if (dirty) { cls = 'bad'; msg = '✎ تعديلات على هذا الجهاز لم تُحفظ في الشيت — اضغط «💾 حفظ في الشيت» لتظهر في بقية الأجهزة'; }
      else msg = '☁ مطابقة للشيت — نسخة ' + (baseRev || 0) + (srvInfo.h ? ' (رمز ' + srvInfo.h + ')' : '') + (srvInfo.at ? '، حُفظت ' + hm(srvInfo.at) + ' من ' + devName(srvInfo.dev) : '');
      if (newer) { cls = 'bad'; msg += ' — ⚠ في الشيت نسخة أحدث: نسخة ' + newer.rev + (newer.at ? ' حُفظت ' + hm(newer.at) : '') + ' من ' + devName(newer.dev) + '. اضغط «🔄 تحديث من الشيت» لعرضها'; }
      if (lastErr) msg += ' — ' + lastErr;
    }
    if (S && oldServer) { msg += ' — ⚠ Code.gs المنشور قديم'; if (cls === 'ok') cls = 'wait'; }
    t.textContent = msg; box.className = 'gp-sync ' + cls;
  }
  // كل تعديل يُحفظ على هذا الجهاز فقط. لا يصل الشيت إلا بزر «حفظ في الشيت».
  function save() {
    if (!S) return;
    if (S.log.length > 30) S.log = S.log.slice(-30);
    dirty = true; editSeq++; lastErr = '';
    try { localStorage.setItem(LK(), JSON.stringify(S)); } catch (e) {}
    setMeta(); renderSync();
  }
  function post(cid, payload, base) {
    return TG.fetch(TG.URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'saveGroups', classId: cid, data: payload, baseRev: base === null ? undefined : base, dev: DEV, force: true }) })
      .then(TG.parse).then(function (r) { if (!r || r.status !== 'success') throw new Error((r && r.message) || 'تعذّر الحفظ'); return r.data || {}; });
  }
  function readSrv(cid) {
    return TG.fetch(TG.URL + '?action=getGroups&classId=' + encodeURIComponent(cid) + '&nc=' + Date.now(), { cache: 'no-store' }).then(TG.parse).then(function (r) {
      if (!r || r.status !== 'success' || !r.data || typeof r.data !== 'object') throw new Error((r && r.message) || 'تعذّرت القراءة');
      return { raw: r.data.data || null, rev: typeof r.data.rev === 'number' ? r.data.rev : null, at: r.data.at || '', dev: r.data.dev || '' };
    });
  }
  // زر «حفظ في الشيت»: إن حفظ جهاز آخر بعد آخر تحميل هنا يُسأل المعلم أولًا، ثم يُحفظ ويُقرأ الشيت للتأكد
  function saveNow() {
    if (!S || inflight) return;
    var cid = CLS, g = gen, payload = JSON.stringify(S), seq = editSeq;
    if (payload.length > 45000) { alert('البيانات كبيرة جدًا على خانة الشيت. احذف بعض المهام القديمة ثم احفظ.'); return; }
    inflight = true; lastErr = ''; renderSync(); setSt('');
    readSrv(cid).then(function (srv) {
      if (g !== gen) throw new Error('x');
      if (srv.raw && srv.raw !== payload && srv.rev !== baseRev) {
        if (!confirm('⚠ تنبيه: في الشيت نسخة أحدث من التي فتحتها على هذا الجهاز.\n\n' +
          'نسخة الشيت: رقم ' + srv.rev + '، حُفظت ' + (hm(srv.at) || 'سابقًا') + ' من ' + devName(srv.dev) + ' — ' + members(srv.raw) + ' طالبًا في المجموعات (رمز ' + fp(srv.raw) + ').\n' +
          'نسخة هذا الجهاز: ' + members(payload) + ' طالبًا' + (dirty ? '، وفيها تعديلات لم تُحفظ' : '، بلا تعديلات جديدة') + '.\n\n' +
          'هل تريد استبدال نسخة الشيت بنسخة هذا الجهاز؟\n(المستبدَلة لا تضيع: تبقى في «🕘 النسخ السابقة»)')) throw new Error('cancel');
      }
      return post(cid, payload, srv.rev);
    }).then(function (d) {
      if (d.conflict) throw new Error('حفظ جهاز آخر في اللحظة نفسها؛ اضغط الحفظ مرة أخرى');
      // تحقق بالقراءة، مع إعادة المحاولة مرتين (قد تعيد الشبكة ردًّا قديمًا)، ورسالة تبيّن نوع الاختلاف إن استمر
      var tries = 0;
      function verify() {
        return readSrv(cid).then(function (chk) {
          if (chk.raw === payload) return chk;
          if (++tries < 3) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(verify);
          var a = chk.raw || '', i = 0; while (i < a.length && i < payload.length && a.charAt(i) === payload.charAt(i)) i++;
          var why = (typeof d.rev === 'number' && typeof chk.rev === 'number' && chk.rev < d.rev)
            ? 'الشيت حفظ النسخة ' + d.rev + ' لكن القراءة أعادت النسخة القديمة ' + chk.rev + ' (غالبًا ذاكرة مؤقتة في الشبكة أو المتصفح)'
            : !a ? 'القراءة أعادت خانة فارغة'
            : 'النسخة ' + chk.rev + (chk.dev && !isMe(chk.dev) ? ' من ' + devName(chk.dev) : '') + ' تختلف عند الحرف ' + i + ' من ' + payload.length +
              ' (المرسل: «' + payload.substr(Math.max(0, i - 15), 30) + '» المقروء: «' + a.substr(Math.max(0, i - 15), 30) + '»، الطول ' + a.length + ')';
          throw new Error('القراءة من الشيت بعد الحفظ لم تطابق: ' + why);
        });
      }
      return verify();
    }).then(function (chk) {
      if (g !== gen) return;
      inflight = false; baseRev = chk.rev; oldServer = chk.rev === null; newer = null;
      srvInfo = { at: chk.at || new Date().toISOString(), dev: chk.dev || DEV, h: fp(chk.raw) };
      if (seq === editSeq) dirty = false;
      setMeta(); renderSync(); setSt('✓ حُفظت في الشيت وتم التحقق منها');
    }).catch(function (e) {
      if (g !== gen) return;
      inflight = false;
      if (e.message === 'cancel') { renderSync(); setSt('أُلغي الحفظ'); return; }
      lastErr = '⚠ لم يتم الحفظ: ' + (e.message || 'تعذّر الاتصال'); renderSync();
      alert('لم يتم الحفظ في الشيت: ' + (e.message || 'تعذّر الاتصال') + '\nالتعديلات باقية على هذا الجهاز؛ أعد المحاولة.');
    });
  }
  // زر «تحديث من الشيت»: يعرض نسخة الشيت، ونسخة هذا الجهاز تُحفظ قبلها في «النسخ السابقة»
  function pullNow() {
    if (!S || inflight) return;
    if (dirty && !confirm('في هذا الجهاز تعديلات لم تُحفظ في الشيت. عرض نسخة الشيت سيضعها في «🕘 النسخ السابقة» (يمكنك استرجاعها). متابعة؟')) return;
    backupLocal(JSON.stringify(S), dirty ? 'تعديلات لم تُحفظ قبل «تحديث من الشيت»' : 'نسخة هذا الجهاز قبل «تحديث من الشيت»');
    dirty = false; setMeta(); load();
  }
  // فحص هادئ: لا يغيّر ما على الشاشة أبدًا، فقط ينبّه في الشريط إن حُفظت نسخة أحدث من جهاز آخر
  function checkFresh() {
    if (!S || !modal.classList.contains('open') || inflight) return;
    var cid = CLS, g = gen;
    readSrv(cid).then(function (srv) {
      if (g !== gen || inflight || srv.rev === null) return;
      newer = (srv.rev !== baseRev && srv.raw !== JSON.stringify(S)) ? srv : null;
      renderSync();
    }).catch(function () {});
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') checkFresh(); });
  window.addEventListener('focus', checkFresh);
  setInterval(checkFresh, 60000);

  // ===== التحميل =====
  function load() {
    if (tasksUi) tasksUi.reset();
    gen++;
    CLS = clsSel.value; S = null; roster = []; tool = null; sel = null;
    baseRev = null; dirty = false; inflight = false; lastErr = ''; srvInfo = { at: '', dev: '' }; oldServer = false; newer = null;
    $('gpLeadM').classList.remove('on'); $('gpSwap').classList.remove('on');
    $('gpBody').innerHTML = '<div class="gp-empty">جارٍ التحميل من الشيت…</div>'; setSt(''); renderSync();
    var pBoard = TG.fetch(TG.URL + '?action=getPeriodBoard&classId=' + encodeURIComponent(CLS) + '&period=' + $('gpPer').value).then(TG.parse)
      .then(function (r) { if (!r || r.status === 'error') throw new Error('x'); return r.data; }).catch(function () { return null; });
    var pGr = readSrv(CLS).then(function (s) { s.ok = true; return s; }).catch(function () { return { ok: false }; });
    var g0 = gen;
    Promise.all([pBoard, pGr]).then(function (a) {
      if (g0 !== gen) return;
      var board = a[0], srv = a[1], raw = null, local = null, meta = getMeta(), note = '';
      try { local = localStorage.getItem(LK()); } catch (e) {}
      if (srv.ok) {
        oldServer = srv.rev === null; srvInfo = { at: srv.at, dev: srv.dev, h: fp(srv.raw) };
        if (local && meta.dirty && local !== srv.raw) {
          // تعديلات هذا الجهاز التي لم تُحفظ تبقى معروضة كما هي حتى يحفظها المعلم أو يطلب نسخة الشيت
          raw = local; dirty = true; baseRev = typeof meta.rev === 'number' ? meta.rev : srv.rev;
          if (srv.rev !== null && srv.rev !== baseRev) newer = srv;
          note = 'هذه نسخة هذا الجهاز وفيها تعديلات لم تُحفظ في الشيت';
        } else if (srv.raw) {
          raw = srv.raw; baseRev = srv.rev;
          if (local && local !== srv.raw) backupLocal(local, 'نسخة هذا الجهاز قبل تحميل الشيت');
          try { localStorage.setItem(LK(), raw); } catch (e) {}
        } else {
          raw = local; baseRev = srv.rev; dirty = !!(local && members(local));
          if (dirty) note = 'الشيت فارغ لهذا الفصل؛ اضغط «حفظ في الشيت» لرفع نسخة هذا الجهاز';
        }
      } else {
        raw = local; baseRev = typeof meta.rev === 'number' ? meta.rev : null; dirty = !!meta.dirty;
        lastErr = '⚠ تعذّر الاتصال بالشيت: هذه نسخة هذا الجهاز وقد لا تكون الأحدث';
      }
      adopt(raw, board);
      setMeta();
      setSt(note || (board ? '' : 'تعذّر تحميل الدرجات: لن تُحسب المستويات'));
      renderSync();
    });
  }
  var lastBoard = null;
  // يعرض بيانات (نصًا) بعد ربطها بقائمة طلاب الفصل الحالية
  function adopt(raw, board) {
    if (board !== undefined) lastBoard = board; board = lastBoard;
    try { S = raw ? JSON.parse(raw) : null; } catch (e) { S = null; }
    if (!S || !S.groups) S = blank();
    var pv = prefs(); if (pv.view) S.view = pv.view; if (pv.cf !== undefined) S.showCoef = pv.cf;
    roster = [];
    if (board && board.students && board.weights) roster = board.students.map(function (s) { return { id: String(s.id), name: s.name, sc: origScore(s, board.weights) }; });
    var by = {}; roster.forEach(function (r) { by[r.id] = r; });
    if (!S.free) S.free = [];
    // من أُرشف (نُقل من المدرسة) يُحذف حتى من نسخة قديمة على هذا الجهاز؛ ونقاطه تبقى لمجموعته
    var arc = {}, hit = 0; ((board && board.archived) || []).forEach(function (id) { arc[String(id)] = 1; });
    var gone = function (m) { return !m.cu && arc[String(m.id)]; };
    S.groups.forEach(function (g) { g.m.forEach(function (m) { if (gone(m)) { g.pts = r2((g.pts || 0) + (m.pts || 0)); hit++; } }); g.m = g.m.filter(function (m) { return !gone(m); }); });
    S.free = S.free.filter(function (m) { if (gone(m)) { hit++; return false; } return true; });
    if (hit) { S.log = (S.log || []).filter(function (l) { return l.sid === undefined || !arc[String(l.sid)]; }); dirty = true; try { localStorage.setItem(LK(), JSON.stringify(S)); } catch (e) {} }
    var inUse = {};
    S.groups.forEach(function (g) { g.m.forEach(function (m) { if (!m.cu) inUse[m.id] = 1; if (!m.cu && by[m.id]) { m.sc = by[m.id].sc; m.name = by[m.id].name; } }); });
    S.free.forEach(function (m) { inUse[m.id] = 1; if (by[m.id]) { m.sc = by[m.id].sc; m.name = by[m.id].name; } });
    roster.forEach(function (r) { if (!inUse[r.id]) S.free.push({ id: r.id, name: r.name, sc: r.sc, ov: null, role: '' }); });
    syncUi(); render();
  }
  // طريقة العرض وإظهار المعامل تفضيل لهذا الجهاز فقط: تغييرها لا يحفظ في الشيت (حتى لا يكتب جهاز قديم فوق الأحدث بمجرد تبديل العرض)
  function prefs() { try { return JSON.parse(localStorage.getItem('tg_groups_prefs') || '{}') || {}; } catch (e) { return {}; } }
  function setPref(k, v) { var p = prefs(); p[k] = v; try { localStorage.setItem('tg_groups_prefs', JSON.stringify(p)); } catch (e) {} }

  // ===== النسخ السابقة =====
  function openHistory() {
    if (!S) return;
    var baks = getBaks();
    function row(label, sub, btnAttr) { return '<div style="display:flex;gap:8px;align-items:center;border-bottom:1px dashed var(--line);padding:6px 0"><div style="flex:1;font-size:12.5px;font-weight:700">' + label + '<div style="font-size:11px;color:var(--muted)">' + sub + '</div></div><button type="button" class="gp-btn" ' + btnAttr + '>استرجاع</button></div>'; }
    var h = '<div style="font-size:12px;color:var(--muted);font-weight:700;line-height:1.8">الاسترجاع يعرض النسخة هنا ويحفظها في الشيت مكان الحالية (والحالية تبقى في هذه القائمة).</div>' +
      '<div style="font-weight:800;margin-top:6px">على هذا الجهاز</div>' +
      (baks.length ? baks.map(function (b, i) { return row(hm(b.at) + ' — ' + members(b.data) + ' طالبًا في المجموعات', esc(b.why || ''), 'data-hl="' + i + '"'); }).join('') : '<div class="gp-none">لا توجد</div>') +
      '<div style="font-weight:800;margin-top:10px">في الشيت (ما كُتب فوقه من أجهزة أخرى)</div><div id="gpHistSrv"><div class="gp-none">جارٍ التحميل…</div></div>';
    openEd('🕘 النسخ السابقة', h, []);
    var cid = CLS, g = gen;
    TG.fetch(TG.URL + '?action=getGroupsHistory&classId=' + encodeURIComponent(cid)).then(TG.parse).then(function (r) {
      if (g !== gen || !$('gpHistSrv')) return;
      if (!r || r.status !== 'success') throw new Error((r && r.message) || '');
      var l = (r.data && r.data.list) || [];
      $('gpHistSrv').innerHTML = l.length ? l.map(function (x) { return row(hm(x.at) + ' — نسخة ' + x.rev + ' — ' + x.members + ' طالبًا في ' + x.groups + ' مجموعات', 'من ' + esc(devName(x.dev)), 'data-hs="' + x.row + '"'); }).join('') : '<div class="gp-none">لا توجد</div>';
    }).catch(function (e) { if ($('gpHistSrv')) $('gpHistSrv').innerHTML = '<div class="gp-none">غير متاحة (' + esc(e.message || 'تحتاج نشر Code.gs الجديد') + ')</div>'; });
  }
  function restoreRaw(raw) {
    if (!raw || !confirm('استرجاع هذه النسخة وحفظها في الشيت مكان الحالية؟ (الحالية تبقى في النسخ السابقة)')) return;
    backupLocal(JSON.stringify(S), 'قبل الاسترجاع');
    closeEd(); adopt(raw); save(); setSt('استُرجعت النسخة على هذا الجهاز — اضغط «💾 حفظ في الشيت» لاعتمادها');
  }
  $('gpEdB').addEventListener('click', function (e) {
    var b = e.target.closest('[data-hl],[data-hs]'); if (!b || !S) return;
    if (b.hasAttribute('data-hl')) { var x = getBaks()[parseInt(b.getAttribute('data-hl'), 10)]; if (x) restoreRaw(x.data); return; }
    var cid = CLS; b.disabled = true;
    TG.fetch(TG.URL + '?action=getGroupsHistory&classId=' + encodeURIComponent(cid) + '&row=' + b.getAttribute('data-hs')).then(TG.parse).then(function (r) {
      if (!r || r.status !== 'success' || !r.data || !r.data.data) throw new Error((r && r.message) || 'تعذّرت القراءة');
      if (cid === CLS) restoreRaw(r.data.data);
    }).catch(function (er) { b.disabled = false; alert(er.message); });
  });
  function syncUi() {
    nSel.value = String(S.n); $('gpShowCf').checked = !!S.showCoef;
    [].forEach.call($('gpTabs').children, function (b) { b.classList.toggle('on', b.getAttribute('data-v') === S.view); });
  }

  // ===== العرض =====
  function memberRow(gi, mi, m) {
    var lv = level(m), ld = m.role && m.role === S.cfg.roles[0];
    return '<div class="gp-m' + (ld ? ' ld' : '') + (isSel(gi, mi) ? ' gp-sel' : '') + '" data-a="em" data-g="' + gi + '" data-i="' + mi + '"><span class="gp-ri">' + roleIcon(m.role) + '</span><span class="gp-mn">' + esc(dn(m.name)) + '</span>' +
      (m.role ? '<span class="gp-rl">' + esc(m.role) + '</span>' : '') +
      (m.pts ? '<span class="gp-mp">' + fmt(m.pts) + '</span>' : '') +
      (S.showCoef ? '<span class="gp-cf l' + lv + '" title="' + LEVELS[lv - 1] + '">×' + coef(m) + '</span>' : '') + '</div>';
  }
  function pinBtn(gi, g, extra) {
    return '<button type="button" class="gp-pin' + (g.pin ? ' on' : '') + '" data-a="pin" data-g="' + gi + '" title="' + (g.pin ? 'مثبّتة: لا يشملها التوزيع التلقائي (اضغط لإلغاء التثبيت)' : 'تثبيت المجموعة حتى لا يشملها التوزيع التلقائي') + '"' + (extra ? ' style="' + extra + '"' : '') + '>📌</button>';
  }
  function delBtn(gi, extra) {
    return '<button type="button" class="gp-del" data-a="delg" data-g="' + gi + '" title="حذف المجموعة وإرجاع طلابها إلى «الطلاب المتبقون»"' + (extra ? ' style="' + extra + '"' : '') + '>🗑</button>';
  }
  // «المتبقون»: الطلاب الذين لا مجموعة لهم بعد
  function freeCard() {
    if (!S.free.length) return '';
    return '<div class="gp-card gp-free"><div class="gp-ch" style="background:#e5e7eb;color:#374151" data-a="eg" data-g="-1"><span class="gp-gn">الطلاب المتبقون</span><span class="gp-pts">' + S.free.length + '<small>طالب</small></span></div>' +
      '<div class="gp-cb">' + S.free.map(function (m, mi) { return memberRow(-1, mi, m); }).join('') + '</div></div>';
  }
  function vCards() {
    return '<div class="gp-grid">' + freeCard() + S.groups.map(function (g, gi) {
      var c = COLORS[g.c % 7];
      return '<div class="gp-card' + (g.pin ? ' pinned' : '') + '"><div class="gp-ch" style="background:' + c[0] + ';color:' + c[1] + '" data-a="eg" data-g="' + gi + '"><span class="gp-gn">' + esc(g.name) + ' ' + pinBtn(gi, g) + delBtn(gi) + '</span><span class="gp-pts">' + fmt(total(g)) + '<small>نقطة</small></span></div>' +
        '<div class="gp-cb">' + (g.m.length ? g.m.map(function (m, mi) { return memberRow(gi, mi, m); }).join('') : '<div class="gp-none">لا يوجد أعضاء</div>') + '</div></div>';
    }).join('') + '</div>';
  }
  function vTables() {
    return '<div class="gp-tbls">' + (S.free.length ? '<div class="gp-tb" style="width:250px;height:auto">' + freeCard() + '</div>' : '') + S.groups.map(function (g, gi) {
      var c = COLORS[g.c % 7], n = g.m.length, R = n > 6 ? 104 : 98;
      var h = '<div class="gp-tb">' + pinBtn(gi, g, 'position:absolute;left:4px;top:4px;z-index:3') + delBtn(gi, 'position:absolute;left:28px;top:4px;z-index:3') + '<div class="gp-ctr" data-a="eg" data-g="' + gi + '" style="background:' + c[0] + ';color:' + c[1] + '">' + esc(g.name) + '<b>' + fmt(total(g)) + '</b></div>';
      g.m.forEach(function (m, mi) {
        var a = -Math.PI / 2 + mi * 2 * Math.PI / Math.max(n, 1), x = 125 + R * Math.cos(a) - 42, y = 125 + R * Math.sin(a) - 12, ld = m.role && m.role === S.cfg.roles[0];
        h += '<span class="gp-seat' + (ld ? ' ld' : '') + (isSel(gi, mi) ? ' gp-sel' : '') + '" data-a="em" data-g="' + gi + '" data-i="' + mi + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;' + (ld ? 'border-color:' + c[1] : '') + '" title="' + esc(m.name + (m.role ? ' — ' + m.role : '')) + '">' + (m.role ? roleIcon(m.role) + ' ' : '') + esc(dn(m.name)) + (m.pts ? ' <b>' + fmt(m.pts) + '</b>' : '') + '</span>';
      });
      return h + '</div>';
    }).join('') + '</div>';
  }
  function vPoints() {
    var h = '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><span style="font-size:12px;color:var(--muted);font-weight:700;flex:1">اضغط اسم الطالب وأدخل درجة إجابته: تُضرب في معامله وتُحسب له ولمجموعته</span>' +
      '<button class="gp-btn" data-a="undo" type="button">↶ تراجع' + (S.log.length ? ' (' + S.log.length + ')' : '') + '</button></div>';
    return h + S.groups.map(function (g, gi) {
      var c = COLORS[g.c % 7];
      return '<div class="gp-pg"><div class="gp-ph"><span class="gp-gn" style="color:' + c[1] + '">' + esc(g.name) + '</span>' +
        '<button class="gp-btn" data-a="gm" data-g="' + gi + '" type="button">−1</button><span class="gp-pts" style="color:' + c[1] + '">' + fmt(total(g)) + '</span><button class="gp-btn" data-a="gp" data-g="' + gi + '" type="button">+1</button></div>' +
        g.m.map(function (m, mi) { return '<button class="gp-pb" data-a="pt" data-g="' + gi + '" data-i="' + mi + '" type="button">' + esc(dn(m.name)) + '<b>' + fmt(m.pts || 0) + '</b></button>'; }).join('') + '</div>';
    }).join('');
  }
  function render() {
    var b = $('gpBody');
    if (S.view === 'tasks' && tasksUi) { b.innerHTML = tasksUi.view(); return; }
    if (!S.groups.length && !S.free.length) {
      b.innerHTML = '<div class="gp-empty">لا توجد مجموعات لهذا الفصل بعد.<br>اختر عدد المجموعات ثم اضغط «توزيع تلقائي» (يوزّع الطلاب بالتوازن من درجات الفترة)، أو أضف مجموعات وأعضاء يدويًا.</div>';
      return;
    }
    var hint = '';
    if (!S.groups.length) hint = '<div class="gp-hint">لا توجد مجموعات بعد: الطلاب كلهم في «المتبقون». اختر عدد المجموعات ثم اضغط «توزيع تلقائي».</div>';
    if (S.view === 'points' && !S.groups.length) hint = '';
    if (S.view !== 'points') {
      if (tool === 'role') {
        hint = '<div class="gp-hint">🎭 وضع الأدوار اليدوي: اختر الدور ثم اضغط على الطالب فيأخذه مباشرة، ويُسحب من حامله السابق في المجموعة (وبضغطة ثانية على صاحب الدور يُلغى). اضغط «أدوار يدوي» مرة أخرى للخروج.<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">' +
          S.cfg.roles.map(function (r, i) { return '<button type="button" class="gp-btn' + (roleSel === i ? ' on' : '') + '" data-a="rs" data-i="' + i + '">' + roleIcon(r) + ' ' + esc(r) + '</button>'; }).join('') +
          '<button type="button" class="gp-btn' + (roleSel === -1 ? ' on' : '') + '" data-a="rs" data-i="-1">✖ بلا دور</button></div></div>';
      }
      else if (tool === 'swap') hint = '<div class="gp-hint">🔄 وضع تعديل الأفراد: اضغط على طالب ثم على طالب آخر ليتبدّلا (حتى بين مجموعتين). واضغط اسم مجموعة بعد اختيار طالب لنقله إليها.</div>';
    }
    b.innerHTML = hint + (S.view === 'tables' ? vTables() : S.view === 'points' ? vPoints() : vCards());
  }
  function isSel(gi, mi) { return tool === 'swap' && sel && sel.g === gi && sel.i === mi; }
  function setTool(t) {
    tool = (tool === t) ? null : t; sel = null;
    $('gpLeadM').classList.toggle('on', tool === 'role'); $('gpSwap').classList.toggle('on', tool === 'swap');
    if (S) render();
  }
  // الدور الواحد لا يكون إلا عند طالب واحد في المجموعة
  function pickRole(gi, mi) {
    if (!S.cfg.roles.length) { alert('لا توجد أدوار في القائمة. أضفها من «المعاملات والأدوار».'); return; }
    if (gi < 0) { alert('الأدوار تُعيَّن لمن هو داخل مجموعة. انقل الطالب إلى مجموعة أولًا.'); return; }
    var g = S.groups[gi], m = g.m[mi], r = roleSel >= 0 ? S.cfg.roles[roleSel] : '';
    if (!r) { m.role = ''; }
    else if (m.role === r) { m.role = ''; }
    else { g.m.forEach(function (x) { if (x.role === r) x.role = ''; }); m.role = r; }
    save(); render();
  }
  function swapPick(gi, mi) {
    if (!sel) { sel = { g: gi, i: mi }; render(); return; }
    if (sel.g === gi && sel.i === mi) { sel = null; render(); return; }
    var a = L(sel.g), b = L(gi), t = a[sel.i];
    a[sel.i] = b[mi]; b[mi] = t;
    if (sel.g !== gi) { oneLeader(sel.g, a[sel.i]); oneLeader(gi, b[mi]); }
    sel = null; save(); render();
  }
  function moveSel(gi) {
    if (!sel || sel.g === gi) return;
    var m = L(sel.g).splice(sel.i, 1)[0];
    L(gi).push(m); oneLeader(gi, m); sel = null; save(); render();
  }
  // إن صار الدور عند طالبين بعد النقل، يفقده القادم (الدور واحد في المجموعة). و«المتبقون» بلا أدوار.
  function oneLeader(gi, incoming) {
    if (!incoming) return;
    if (gi < 0) { incoming.role = ''; return; }
    if (incoming.role && L(gi).filter(function (x) { return x.role === incoming.role; }).length > 1) incoming.role = '';
  }

  // ===== التوزيع =====
  function distribute() {
    var n = parseInt(nSel.value, 10) || 6;
    while (S.groups.length < n) {
      var i = S.groups.length, used = S.groups.map(function (g) { return g.name; }), nm = NAMES.filter(function (x) { return used.indexOf(x) < 0; })[0] || ('مجموعة ' + (i + 1));
      S.groups.push({ id: 'g' + Date.now() + i, name: nm, c: i % 7, pts: 0, m: [] });
    }
    var targets = S.groups.filter(function (g) { return !g.pin; });
    if (!targets.length) { alert('كل المجموعات مثبّتة. ألغِ تثبيت مجموعة واحدة على الأقل ليشملها التوزيع.'); return; }
    // المثبّتة لا تُمسّ: يُوزَّع فقط «المتبقون» وأعضاء المجموعات غير المثبّتة
    var pool = S.free.slice(), k = targets.length;
    targets.forEach(function (g) { pool = pool.concat(g.m.filter(function (m) { return !m.cu; })); });
    if (!pool.length) { alert('لا يوجد طلاب ليُوزَّعوا (كلهم في مجموعات مثبّتة).'); return; }
    if (targets.some(function (g) { return g.m.length; }) && !confirm('سيُعاد توزيع المتبقين وأعضاء المجموعات غير المثبّتة فقط (' + k + ' مجموعات)، وتبقى المثبّتة كما هي. متابعة؟')) return;
    targets.forEach(function (g) { g.m = g.m.filter(function (m) { return m.cu; }); }); // الأعضاء المضافون يدويًا يبقون
    S.free = [];
    pool.forEach(function (m) { m.role = ''; m.rnd = Math.random(); });
    function key(m) { return (m.ov ? [0, 55, 40, 15][m.ov - 1] : (m.sc === null || m.sc === undefined ? 30 : m.sc)) + m.rnd * 0.01; }
    pool.sort(function (a, b) { return key(b) - key(a); });
    pool.forEach(function (m, idx) {
      var round = Math.floor(idx / k), pos = idx % k, g = (round % 2) ? k - 1 - pos : pos;
      delete m.rnd; targets[g].m.push(m);
    });
    S.n = Math.max(n, S.groups.length); S.log = [];
    syncUi(); save(); render();
  }
  // الأدوار الثلاثة الأولى في القائمة (القائد والمتحدث والمقرر) تُوزَّع على أعلى ثلاثة في كل مجموعة بحسب درجاتهم
  function assignRoles() {
    var top = S.cfg.roles.slice(0, 3);
    if (!top.length) { alert('لا توجد أدوار في القائمة. أضفها من «المعاملات والأدوار».'); return; }
    function rank(m) { return m.ov ? [0, 55, 40, 15][m.ov - 1] : (m.sc === null || m.sc === undefined ? -1 : m.sc); }
    S.groups.forEach(function (g) {
      if (g.pin) return; // المثبّتة تبقى بأدوارها
      g.m.forEach(function (m) { if (top.indexOf(m.role) >= 0) m.role = ''; });
      g.m.slice().sort(function (a, b) { return rank(b) - rank(a); }).slice(0, top.length).forEach(function (m, i) { m.role = top[i]; });
    });
    save(); render();
  }

  // ===== المحرر =====
  function openEd(title, body, buttons) {
    $('gpEdT').textContent = title; $('gpEdB').innerHTML = body;
    var bh = '';
    buttons.forEach(function (b, i) { bh += '<button type="button" class="gp-btn ' + (b.cls || '') + '" data-b="' + i + '">' + b.t + '</button>'; });
    $('gpEdBtns').innerHTML = bh;
    edOk = buttons;
    ed.classList.add('open');
  }
  function closeEd() { ed.classList.remove('open'); edOk = null; scoreTarget = null; }
  function val(id) { return $(id).value; }
  function groupOptions(sel) { return '<option value="-1"' + (sel < 0 ? ' selected' : '') + '>الطلاب المتبقون (بلا مجموعة)</option>' + S.groups.map(function (g, i) { return '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join(''); }

  // لوحة رصد الدرجة: ضغطة على الرقم تحتسبه مباشرة. في وضع السبورة لا يظهر المعامل أمام الطلاب.
  function scoreMember(gi, mi, done) {
    var m = L(gi)[mi], board = $('gpBox').classList.contains('gp-wb');
    var keys = [0.5, 1, 2, 3, 4, 5, 10, -1].map(function (v) { return '<button type="button" data-sv="' + v + '"' + (v < 0 ? ' class="neg"' : '') + '>' + (v < 0 ? '−1' : v) + '</button>'; }).join('');
    openEd(m.name, (board ? '' : '<div style="font-size:12px;color:var(--muted);font-weight:700">معامله ×' + coef(m) + ' — رصيده ' + fmt(m.pts || 0) + ' نقطة</div>') +
      '<div class="gp-keys">' + keys + '</div>' +
      '<div class="gp-row"><input id="gpf-sc" type="number" step="0.25" placeholder="درجة أخرى"><button type="button" class="gp-btn pri" data-sv="custom" style="flex:0 0 90px">رصد</button></div>', []);
    scoreTarget = m; scoreDone = done || null;
  }
  function editMember(gi, mi) {
    var m = L(gi)[mi];
    var roles = '<option value="">بدون دور</option>' + S.cfg.roles.map(function (r) { return '<option' + (m.role === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('');
    var lv = '<option value="">تلقائي (' + LEVELS[level({ sc: m.sc, ov: null }) - 1] + ')</option>' + LEVELS.map(function (t, i) { return '<option value="' + (i + 1) + '"' + (m.ov === i + 1 ? ' selected' : '') + '>' + t + ' ×' + S.cfg.coef[i] + '</option>'; }).join('');
    var info = m.sc !== null && m.sc !== undefined ? 'درجته الأصلية ' + fmt(m.sc) + ' من 60' : 'لا توجد درجة له';
    openEd(m.name, (m.cu ? '<label>الاسم<input id="gpf-name" value="' + esc(m.name) + '"></label>' : '<div style="font-size:12px;color:var(--muted);font-weight:700">' + info + '</div>') +
      '<label>الدور<select id="gpf-role">' + roles + '</select></label>' +
      '<label>المستوى (يحدد المعامل)<select id="gpf-lv">' + lv + '</select></label>' +
      '<label>المجموعة<select id="gpf-g">' + groupOptions(gi) + '</select></label>' +
      '<label>نقاط الطالب المحتسبة (للتصحيح)<input id="gpf-mp" type="number" step="0.5" value="' + (m.pts || 0) + '"></label>',
      [{ t: 'حفظ', cls: 'pri', f: function () {
        if (m.cu && val('gpf-name').trim()) m.name = val('gpf-name').trim();
        m.role = val('gpf-role'); m.ov = val('gpf-lv') ? parseInt(val('gpf-lv'), 10) : null;
        m.pts = parseFloat(val('gpf-mp')) || 0;
        var ng = parseInt(val('gpf-g'), 10);
        if (ng !== gi) { L(gi).splice(mi, 1); L(ng).push(m); oneLeader(ng, m); }
        closeEd(); save(); render();
      } }].concat(m.cu ? [{ t: 'حذف العضو', cls: 'dng', f: function () { L(gi).splice(mi, 1); closeEd(); save(); render(); } }]
        : (gi >= 0 ? [{ t: 'إلى المتبقين', cls: '', f: function () { L(gi).splice(mi, 1); m.role = ''; S.free.push(m); closeEd(); save(); render(); } }] : [])));
  }
  function editGroup(gi) {
    var g = S.groups[gi];
    var colors = COLOR_NAMES.map(function (t, i) { return '<option value="' + i + '"' + (g.c % 7 === i ? ' selected' : '') + '>' + t + '</option>'; }).join('');
    openEd('المجموعة', '<label>الاسم<input id="gpf-name" value="' + esc(g.name) + '"></label>' +
      '<div class="gp-row"><label>اللون<select id="gpf-c">' + colors + '</select></label><label>نقاط إضافية للمجموعة<input id="gpf-p" type="number" step="0.5" value="' + g.pts + '"></label></div>' +
      '<label>إضافة عضو بالاسم (من خارج الفصل أو يدويًا)<input id="gpf-new" placeholder="اتركه فارغًا إن لم ترد الإضافة"></label>',
      [{ t: 'حفظ', cls: 'pri', f: function () {
        g.name = val('gpf-name').trim() || g.name; g.c = parseInt(val('gpf-c'), 10) || 0; g.pts = parseFloat(val('gpf-p')) || 0;
        var nn = val('gpf-new').trim();
        if (nn) g.m.push({ id: 'c' + Date.now(), name: nn, sc: null, ov: null, role: '', cu: true });
        closeEd(); save(); render();
      } }, { t: 'حذف المجموعة', cls: 'dng', f: function () { deleteGroup(gi); } }]);
  }
  // ===== استيراد مجموعات من نص =====
  // الصيغة: «# اسم المجموعة» ثم سطر لكل طالب «الاسم | الدور». يمكن وضع أكثر من فصل في النص، كل فصل يبدأ بسطر «===»،
  // فيُختار تلقائيًا الجزء الذي تطابق أسماؤه طلاب الفصل المفتوح. الأسماء تُطابق تقريبيًا (همزات، ة/ه، مسافات، أخطاء بسيطة).
  function arN(s) { return String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ''); }
  function lev(a, b) {
    var p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = p[0]; p[0] = i;
      for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); prev = t; }
    }
    return p[b.length];
  }
  function sim(a, b) { a = arN(a); b = arN(b); if (!a || !b) return 0; return a === b ? 1 : 1 - lev(a, b) / Math.max(a.length, b.length); }
  function parseSets(txt) {
    var sets = [], cur = null, g = null;
    String(txt || '').split(/\r?\n/).forEach(function (line) {
      var l = line.trim(); if (!l) return;
      if (/^={2,}/.test(l)) { cur = null; g = null; return; }
      if (!cur) { cur = { groups: [] }; sets.push(cur); }
      if (l.charAt(0) === '#') { g = { name: l.replace(/^#+/, '').trim() || ('مجموعة ' + (cur.groups.length + 1)), m: [] }; cur.groups.push(g); return; }
      if (!g) { g = { name: 'مجموعة ' + (cur.groups.length + 1), m: [] }; cur.groups.push(g); }
      var p = l.split('|'); g.m.push({ name: p[0].trim(), role: (p[1] || '').trim() });
    });
    return sets.filter(function (s) { return s.groups.length; });
  }
  // مطابقة جشعة: أعلى تشابه أولًا، ولا يُستعمل طالب مرتين. الحد الأدنى 0.6
  function matchSet(set) {
    var pairs = [];
    set.groups.forEach(function (g, gi) { g.m.forEach(function (p, pi) {
      roster.forEach(function (r, ri) { var s = Math.max(sim(p.name, r.name), sim(p.name, dn(r.name))); if (s >= 0.6) pairs.push({ gi: gi, pi: pi, ri: ri, s: s }); });
    }); });
    pairs.sort(function (a, b) { return b.s - a.s; });
    var usedP = {}, usedR = {}, res = [];
    pairs.forEach(function (x) { var k = x.gi + ':' + x.pi; if (usedP[k] || usedR[x.ri]) return; usedP[k] = usedR[x.ri] = 1; res.push(x); });
    var miss = [];
    set.groups.forEach(function (g, gi) { g.m.forEach(function (p, pi) { if (!usedP[gi + ':' + pi]) miss.push(p.name + ' (' + g.name + ')'); }); });
    return { set: set, pairs: res, miss: miss, usedR: usedR };
  }
  function openImport(txt) {
    openEd('📥 استيراد مجموعات',
      '<div style="font-size:12px;color:var(--muted);font-weight:700;line-height:1.8">الصق النص أو اختر ملفه. لكل مجموعة سطر «# اسم المجموعة» ثم سطر لكل طالب، ويمكن إضافة الدور بعد «|» مثل: معاذ السطري | قائد. ويُطابَق كل اسم مع طلاب هذا الفصل.</div>' +
      '<label>ملف نصي<input id="gpf-file" type="file" accept=".txt,text/plain"></label>' +
      '<label>النص<textarea id="gpf-imp" rows="10" style="direction:rtl"></textarea></label>',
      [{ t: 'معاينة', cls: 'pri', f: function () { previewImport(val('gpf-imp')); } }]);
    $('gpf-imp').value = txt || '';
  }
  function previewImport(txt) {
    if (!roster.length) { alert('لم تُحمَّل قائمة طلاب هذا الفصل، فلا يمكن مطابقة الأسماء. أعد فتح النافذة.'); return; }
    var sets = parseSets(txt);
    if (!sets.length) { alert('لم أجد مجموعات في النص.'); return; }
    var best = sets.map(matchSet).sort(function (a, b) { return b.pairs.length - a.pairs.length; })[0];
    if (!best.pairs.length) { alert('لا يطابق أي اسم في النص طلابَ هذا الفصل. تأكد من الفصل المختار.'); return; }
    var total = best.set.groups.reduce(function (t, g) { return t + g.m.length; }, 0), left = roster.length - best.pairs.length;
    var unsure = best.pairs.filter(function (x) { return x.s < 1; });
    var h = '<div style="font-weight:800">طابق ' + best.pairs.length + ' من ' + total + ' اسمًا، في ' + best.set.groups.length + ' مجموعات.</div>';
    if (unsure.length) h += '<div style="font-size:12px;font-weight:700;color:#92400e">مطابقة تقريبية (راجعها):<br>' + unsure.map(function (x) {
      return esc(best.set.groups[x.gi].m[x.pi].name) + ' ← ' + esc(roster[x.ri].name) + ' (' + Math.round(x.s * 100) + '٪)';
    }).join('<br>') + '</div>';
    if (best.miss.length) h += '<div style="font-size:12px;font-weight:700;color:#b91c1c">لم يُعثر عليهم في الفصل (لن يُضافوا):<br>' + best.miss.map(esc).join('<br>') + '</div>';
    h += '<div style="font-size:12px;font-weight:700;color:var(--muted)">' + (left > 0 ? left + ' طالبًا من الفصل ليسوا في النص سيبقون في «الطلاب المتبقون».' : 'كل طلاب الفصل موزعون.') + '</div>';
    h += '<div class="gp-hint" style="margin:0">التطبيق يستبدل مجموعات هذا الفصل الحالية، ويُصفّر نقاط المجموعات.</div>';
    openEd('📥 معاينة الاستيراد', h, [
      { t: 'تطبيق', cls: 'pri', f: function () { applyImport(best); } },
      { t: 'رجوع', f: function () { openImport(txt); } }]);
  }
  function applyImport(mt) {
    var by = {}; mt.pairs.forEach(function (x) { by[x.gi + ':' + x.pi] = roster[x.ri]; });
    var t0 = Date.now();
    S.groups = mt.set.groups.map(function (g, gi) {
      var ni = NAMES.indexOf(g.name);
      return { id: 'g' + t0 + gi, name: g.name, c: (ni >= 0 ? ni : gi) % 7, pts: 0, m: g.m.map(function (p, pi) {
        var r = by[gi + ':' + pi]; if (!r) return null;
        return { id: r.id, name: r.name, sc: r.sc, ov: null, role: S.cfg.roles.indexOf(p.role) >= 0 ? p.role : '' };
      }).filter(Boolean) };
    });
    S.free = roster.filter(function (r, ri) { return !mt.usedR[ri]; }).map(function (r) { return { id: r.id, name: r.name, sc: r.sc, ov: null, role: '' }; });
    S.n = S.groups.length; S.log = [];
    closeEd(); syncUi(); save(); render();
  }

  // حذف المجموعة: يعود طلابها إلى «الطلاب المتبقون» (ويُحذف من أُضيف يدويًا من خارج الفصل)
  function deleteGroup(gi) {
    var g = S.groups[gi]; if (!g) return;
    if (!confirm('حذف مجموعة «' + g.name + '»؟ يعود طلابها (' + g.m.filter(function (m) { return !m.cu; }).length + ') إلى «الطلاب المتبقون».')) return;
    g.m.forEach(function (m) { if (!m.cu) { m.role = ''; S.free.push(m); } });
    S.groups.splice(gi, 1); S.n = Math.max(S.groups.length, 1);
    S.log = S.log.filter(function (l) { return l.sid !== undefined; }); // سجلّ نقاط المجموعات مرتبط بترتيبها
    closeEd(); save(); syncUi(); render();
  }

  function editCfg() {
    var c = S.cfg;
    openEd('المعاملات والأدوار',
      '<div style="font-size:12px;color:var(--muted);font-weight:700;line-height:1.8">حدود المستويات من 60: يكون الطالب «متميزًا» عند الحد الأول فأكثر، و«جيدًا» عند الثاني، و«يحتاج دعمًا» عند الثالث، وما دونه «دعم كبير».</div>' +
      '<div class="gp-row"><label>متميز من<input id="gpf-c0" type="number" value="' + c.cut[0] + '"></label><label>جيد من<input id="gpf-c1" type="number" value="' + c.cut[1] + '"></label><label>دعم من<input id="gpf-c2" type="number" value="' + c.cut[2] + '"></label></div>' +
      '<div class="gp-row"><label>معامل متميز<input id="gpf-k0" type="number" step="0.5" value="' + c.coef[0] + '"></label><label>جيد<input id="gpf-k1" type="number" step="0.5" value="' + c.coef[1] + '"></label><label>دعم<input id="gpf-k2" type="number" step="0.5" value="' + c.coef[2] + '"></label><label>دعم كبير<input id="gpf-k3" type="number" step="0.5" value="' + c.coef[3] + '"></label></div>' +
      '<label>الأدوار (كل دور في سطر؛ الأول هو القائد، احذفه إن لم تردّ قائدًا)<textarea id="gpf-roles" rows="6">' + esc(c.roles.join('\n')) + '</textarea></label>',
      [{ t: 'حفظ', cls: 'pri', f: function () {
        var cut = [0, 1, 2].map(function (i) { return parseFloat(val('gpf-c' + i)); }), cf = [0, 1, 2, 3].map(function (i) { return parseFloat(val('gpf-k' + i)); });
        if (cut.concat(cf).some(function (x) { return !isFinite(x); }) || !(cut[0] > cut[1] && cut[1] > cut[2])) { alert('تأكد أن الحدود مرتبة تنازليًا وأن كل الخانات أرقام.'); return; }
        c.cut = cut; c.coef = cf;
        c.roles = val('gpf-roles').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        S.groups.forEach(function (g) { g.m.forEach(function (m) { if (m.role && c.roles.indexOf(m.role) < 0) m.role = ''; }); });
        closeEd(); save(); render();
      } }, { t: 'تصفير كل النقاط', cls: 'dng', f: function () {
        if (!confirm('تصفير نقاط جميع الطلاب والمجموعات في هذا الفصل؟ لا يمكن التراجع.')) return;
        S.groups.forEach(function (g) { g.pts = 0; });
        allMembers().forEach(function (m) { delete m.pts; delete m.raw; });
        S.log = []; closeEd(); save(); render();
      } }]);
  }

  // ===== الأحداث =====
  $('gpBody').addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t || !S) return;
    var a = t.getAttribute('data-a'), gi = parseInt(t.getAttribute('data-g'), 10), mi = parseInt(t.getAttribute('data-i'), 10);
    if (a.indexOf('t-') === 0) { if (tasksUi) tasksUi.click(a, t); return; }
    var inPts = S.view === 'points';
    if ($('gpBox').classList.contains('gp-wb') && !inPts) { if (a === 'em' && scoring) scoreMember(gi, mi); return; }
    if (a === 'rs') { roleSel = mi; render(); }
    else if (a === 'em') { if (tool === 'role') pickRole(gi, mi); else if (tool === 'swap') swapPick(gi, mi); else editMember(gi, mi); }
    else if (a === 'delg') deleteGroup(gi);
    else if (a === 'pin') { var pg = S.groups[gi]; pg.pin = !pg.pin; save(); render(); }
    else if (a === 'eg') { if (tool === 'swap' && !inPts) moveSel(gi); else if (tool !== 'role' && gi >= 0) editGroup(gi); }
    else if (a === 'pt') scoreMember(gi, mi);
    else if (a === 'gp') { S.groups[gi].pts += 1; S.log.push({ g: gi, p: 1 }); save(); render(); }
    else if (a === 'gm') { S.groups[gi].pts -= 1; S.log.push({ g: gi, p: -1 }); save(); render(); }
    else if (a === 'undo') undo();
  });
  $('gpEdB').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sv]'); if (!b || !scoreTarget) return;
    var v = b.getAttribute('data-sv'), raw = parseFloat(v === 'custom' ? val('gpf-sc') : v);
    if (!isFinite(raw) || !raw) { $('gpf-sc').focus(); return; }
    var m = scoreTarget, done = scoreDone; closeEd(); addScore(m, raw); if (done) done();
  });
  function setScoring(on) { scoring = on; $('gpScore').classList.toggle('on', on); $('gpBox').classList.toggle('gp-entry', on); }
  $('gpScore').addEventListener('click', function () { setScoring(!scoring); });
  $('gpUndoB').addEventListener('click', function () { if (S) undo(); });
  $('gpBody').addEventListener('change', function (e) { if (S && S.view === 'tasks' && tasksUi) tasksUi.change(e.target); });
  $('gpEdBtns').addEventListener('click', function (e) {
    var b = e.target.closest('[data-b]'); if (!b || !edOk) return;
    var f = edOk[parseInt(b.getAttribute('data-b'), 10)]; if (f && f.f) f.f();
  });
  $('gpEdX').addEventListener('click', closeEd);
  ed.addEventListener('click', function (e) { if (e.target === ed) closeEd(); });
  $('gpTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-v]'); if (!b || !S) return;
    S.view = b.getAttribute('data-v'); setPref('view', S.view); syncUi(); render();
  });
  $('gpShowCf').addEventListener('change', function () { if (!S) return; S.showCoef = this.checked; setPref('cf', S.showCoef); render(); });
  $('gpSaveNow').addEventListener('click', saveNow);
  $('gpPull').addEventListener('click', pullNow);
  $('gpHist').addEventListener('click', openHistory);
  $('gpDist').addEventListener('click', function () { if (S) distribute(); });
  $('gpLead').addEventListener('click', function () { if (S) assignRoles(); });
  $('gpLeadM').addEventListener('click', function () { if (S) setTool('role'); });
  $('gpSwap').addEventListener('click', function () { if (S) setTool('swap'); });
  $('gpAdd').addEventListener('click', function () {
    if (!S) return;
    var i = S.groups.length;
    S.groups.push({ id: 'g' + Date.now(), name: NAMES[i % NAMES.length], c: i % 7, pts: 0, m: [] });
    S.n = S.groups.length; syncUi(); save(); render();
  });
  $('gpCfg').addEventListener('click', function () { if (S) editCfg(); });
  $('gpImp').addEventListener('click', function () { if (S) openImport(''); });
  $('gpEdB').addEventListener('change', function (e) {
    if (e.target.id !== 'gpf-file' || !e.target.files[0]) return;
    var fr = new FileReader();
    fr.onload = function () { $('gpf-imp').value = String(fr.result || ''); };
    fr.readAsText(e.target.files[0], 'utf-8');
  });
  $('gpWb').addEventListener('click', function () {
    if (!S) return;
    tool = null; sel = null; $('gpLeadM').classList.remove('on'); $('gpSwap').classList.remove('on');
    $('gpBox').classList.add('gp-wb'); setScoring(true); render();
  });
  $('gpWbOff').addEventListener('click', function () { $('gpBox').classList.remove('gp-wb'); });
  clsSel.addEventListener('change', load);
  $('gpPer').addEventListener('change', load);
  nSel.addEventListener('change', function () { if (S) S.n = parseInt(nSel.value, 10); });
  function close() {
    if (S && dirty && !inflight && confirm('في هذا الجهاز تعديلات لم تُحفظ في الشيت. حفظها الآن؟\n(«إلغاء» يغلق النافذة وتبقى التعديلات على هذا الجهاز فقط)')) saveNow();
    modal.classList.remove('open'); $('gpBox').classList.remove('gp-wb');
  }
  window.addEventListener('beforeunload', function (e) { if (S && (dirty || inflight || sending)) { e.preventDefault(); e.returnValue = ''; } });
  $('gpClose').addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });

  // يضيف المهمة إلى مجموعات كل فصل آخر. لا يُكتب على فصل إلا بعد قراءة بياناته من الشيت بنجاح.
  // الإرسال مرتين لا يكرّر المهمة: الفصل الذي فيه المهمة نفسها (bid) يُتخطى.
  var sending = false, SEND_TIMEOUT_MS = 60000;
  // سجلّ على هذا الجهاز بالفصول التي تأكد وصول المهمة إليها، ليظهر على بطاقة المهمة
  function sentTo(task) { try { return JSON.parse(localStorage.getItem('tg_groups_sent') || '{}')[task.bid || task.id] || {}; } catch (e) { return {}; } }
  function markSent(bid, name) {
    try {
      var all = JSON.parse(localStorage.getItem('tg_groups_sent') || '{}'); if (!all[bid]) all[bid] = {};
      all[bid][name] = 1;
      var ks = Object.keys(all); while (ks.length > 60) delete all[ks.shift()];
      localStorage.setItem('tg_groups_sent', JSON.stringify(all));
    } catch (e) {}
  }
  function sendAll(task) {
    if (sending) return;
    var others = [].map.call(clsSel.options, function (o) { return { id: o.value, name: o.textContent }; }).filter(function (c) { return c.id !== CLS; });
    if (!others.length) return;
    if (!confirm('إرسال «' + task.title + '» إلى جميع مجموعات: ' + others.map(function (c) { return c.name; }).join('، ') + '؟')) return;
    sending = true;
    if (!task.bid) { task.bid = task.id; save(); }
    var copy = JSON.stringify({ bid: task.bid, title: task.title, type: task.type, due: task.due, items: task.items, hidden: !!task.hidden });
    var res = others.map(function () { return { k: '', t: 'في الانتظار' }; });
    function draw() {
      var done = res.filter(function (r) { return r.k === 'ok' || r.k === 'bad'; }).length, bad = res.filter(function (r) { return r.k === 'bad'; }).length, end = !sending;
      $('gpSndT').textContent = !end ? '📤 جارٍ إرسال المهمة…' : bad ? '⚠ لم يكتمل الإرسال' : '✅ تم الإرسال';
      $('gpSndM').textContent = !end ? 'انتظر حتى تنتهي كل الفصول (' + done + ' من ' + others.length + '). لا تغلق الصفحة.'
        : (bad ? 'وصلت المهمة إلى ' + (others.length - bad) + ' من ' + others.length + '. يمكنك الإرسال مرة أخرى، ولن تتكرر في الفصول التي وصلتها.' : '«' + task.title + '» موجودة الآن في كل الفصول' + (task.hidden ? '، وهي مخفية عن الطلاب.' : '، وهي ظاهرة للطلاب.')) +
          (dirty ? ' هذا الفصل: على هذا الجهاز فقط حتى تضغط «💾 حفظ في الشيت».' : '');
      $('gpSndP').style.width = Math.round(100 * done / others.length) + '%';
      $('gpSndL').innerHTML = others.map(function (c, i) {
        var r = res[i];
        return '<div class="gp-sr ' + r.k + '"><i>' + (r.k === 'run' ? '<b class="gp-spin"></b>' : r.k === 'ok' ? '✓' : r.k === 'bad' ? '✕' : '•') + '</i>' + esc(c.name) + '<span>' + esc(r.t) + '</span></div>';
      }).join('');
      $('gpSndX').disabled = !end; $('gpSndX').style.opacity = end ? '' : '.5';
      $('gpSndX').textContent = end ? 'حسنًا' : 'جارٍ الإرسال…';
    }
    // tries: إن حفظ جهاز آخر الفصلَ بين القراءة والكتابة يرفض الخادم، فنعيد القراءة ونضيف المهمة على الأحدث
    // st.dead: انتهت مهلة هذا الفصل، فلا تُبدأ كتابة جديدة بعدها
    function one(c, tries, st) {
      return TG.fetch(TG.URL + '?action=getGroups&classId=' + encodeURIComponent(c.id)).then(TG.parse).then(function (r) {
        if (!r || r.status !== 'success' || !r.data) throw new Error((r && r.message) || 'تعذّرت القراءة');
        var raw = r.data.data, rev = typeof r.data.rev === 'number' ? r.data.rev : undefined, data = raw ? JSON.parse(raw) : null;
        if (!data || !data.groups || !data.groups.length) throw new Error('لا توجد له مجموعات محفوظة في الشيت. افتح الفصل ووزّع مجموعاته أولًا');
        if (!data.tasks) data.tasks = [];
        if (data.tasks.some(function (x) { return x.bid === task.bid; })) return 'المهمة موجودة فيه من قبل، ولم تتكرر';
        var t = JSON.parse(copy); t.id = t.bid + '-' + c.id; t.g = {};
        var nv = 0; // كل مجموعة نموذج مختلف (أ، ب، ج، د ثم يتكرر)
        data.groups.forEach(function (g) { if (g.m && g.m.length) t.g[g.id] = { st: 0, done: [], v: nv++ % 4 }; });
        if (!Object.keys(t.g).length) throw new Error('مجموعاته بلا أعضاء');
        data.tasks.push(t);
        var payload = JSON.stringify(data);
        if (payload.length > 45000) throw new Error('بيانات الفصل كبيرة جدًا، احذف بعض مهامه القديمة');
        if (st.dead) throw new Error('انتهت المهلة');
        return TG.fetch(TG.URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'saveGroups', classId: c.id, data: payload, baseRev: rev, dev: DEV }) }).then(TG.parse).then(function (w) {
          if (!w || w.status !== 'success') throw new Error((w && w.message) || 'تعذّر الحفظ');
          if (w.data && w.data.conflict) {
            if (tries < 2 && !st.dead) return one(c, tries + 1, st);
            throw new Error('الفصل يُعدَّل الآن من جهاز آخر، أعد المحاولة');
          }
          // نسخة الجهاز لذلك الفصل تُحدَّث، إلا إن كان فيها تعديل لم يُرسل (فيُحسم عند فتحه: الشيت الأحدث يغلب)
          if (!getMeta(c.id).dirty) try {
            localStorage.setItem('tg_groups_' + c.id, payload);
            localStorage.setItem(MK(c.id), JSON.stringify({ rev: w.data && typeof w.data.rev === 'number' ? w.data.rev : null, dirty: false }));
          } catch (e) {}
          return 'أُرسلت إلى ' + Object.keys(t.g).length + ' مجموعات';
        });
      });
    }
    function step(c, i) {
      var st = { dead: false }, timer;
      res[i] = { k: 'run', t: 'جارٍ الإرسال…' }; draw();
      return Promise.race([one(c, 0, st), new Promise(function (_, no) {
        timer = setTimeout(function () { st.dead = true; no(new Error('تأخر الرد. أرسل مرة أخرى للتأكد، ولن تتكرر المهمة')); }, SEND_TIMEOUT_MS);
      })]).then(function (t) { res[i] = { k: 'ok', t: t }; markSent(task.bid, c.name); },
        function (e) { res[i] = { k: 'bad', t: e.message || 'خطأ' }; }).then(function () { clearTimeout(timer); draw(); });
    }
    draw(); snd.classList.add('open');
    others.reduce(function (p, c, i) { return p.then(function () { return step(c, i); }); }, Promise.resolve()).then(function () {
      sending = false; draw(); render();
    });
  }
  $('gpSndX').addEventListener('click', function () { if (!sending) snd.classList.remove('open'); });

  if (window.GroupTasks) tasksUi = window.GroupTasks({
    state: function () { return S; }, save: save, render: render, esc: esc, dn: dn, level: level, sendAll: sendAll,
    sentTo: function (t) { var m = sentTo(t); return [].filter.call(clsSel.options, function (o) { return o.value !== CLS && m[o.textContent]; }).map(function (o) { return o.textContent; }); },
    color: function (g) { return COLORS[g.c % 7]; }, score: scoreMember
  });

  $('groupsBtn').addEventListener('click', function () {
    clsSel.value = TG.classSel.value;
    $('gpPer').value = TG.getMode() === 'fin' ? '2' : '1';
    modal.classList.add('open');
    load();
  });
};
