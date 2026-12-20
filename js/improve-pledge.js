// وثيقة «اختبار التحسين أو إعادة الاختبار»: ورقة A4 لكل فصل بأسماء الطلاب، يختار الطالب ويوقّع.
// ImprovePledge.html({ pages:[{cls, names:[]}], period, small, full, header:[], logo, teacher, date }) ← مستند HTML كامل جاهز للطباعة.
(function(){
  "use strict";
  var MAX_ROWS = 32; // أقصى عدد أسماء في الورقة مع بقاء مساحة للتوقيع؛ ما زاد ينتقل إلى ورقة ثانية تتكرر فيها الشروط
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ar(n){ return String(n).replace(/\d/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }).replace('.', '٫'); }
  function num(v){ return Math.round(v * 100) / 100; }
  function marks(n){ return n === 1 ? 'درجة واحدة' : n === 2 ? 'درجتان' : n >= 3 && n <= 10 && n % 1 === 0 ? ar(n) + ' درجات' : ar(n) + ' درجة'; }

  function scale(max){
    var h = max / 2, a = '', b = '';
    for (var g = max; g >= 0; g--){
      var d = num(g - h);
      a += '<td>' + ar(g) + '</td>';
      b += '<td class="' + (d > 0 ? 'up' : d < 0 ? 'dn' : '') + '"><bdi dir="ltr">' + (d > 0 ? '+' : d < 0 ? '−' : '') + ar(Math.abs(d)) + '</bdi></td>';
    }
    return '<table class="sc"><tr><th>درجته</th>' + a + '</tr><tr><th>الأثر</th>' + b + '</tr></table>';
  }

  function page(o, cls, rows, from, part, parts){
    var h = o.small / 2, exam = 'اختبار ' + (String(o.period) === '2' ? 'الفترة الثانية' : 'الفترة الأولى');
    return '<section class="pg"><header><div class="hd">' + (o.header || []).map(esc).join('<br>') + '</div>'
      + '<div class="lg">' + (o.logo ? '<img src="' + esc(o.logo) + '">' : '') + '</div>'
      + '<div class="inf">المادة: الرياضيات<br>الفصل: <b>' + esc(cls) + '</b>' + (parts > 1 ? ' (ورقة ' + ar(part) + ' من ' + ar(parts) + ')' : '') + '<br>التاريخ: ' + (o.date ? esc(o.date) : '....................') + '</div></header>'
      + '<h1>وثيقة اختبار التحسين أو إعادة الاختبار</h1>'
      + '<p class="lead">لمن يرغب في رفع درجته في <b>' + exam + '</b>: اختر طريقة <b>واحدة فقط</b>، وضع علامة ✓ في خانتها أمام اسمك، ثم وقّع.</p>'
      + '<div class="opts"><div class="op"><h2>الأولى: اختبار تحسين <span>من ' + ar(o.small) + '</span></h2>'
      + '<p>درجتك السابقة <b>تبقى</b>، ويُضاف إليها أو يُخصم منها بقدر بُعدك عن النصف (' + ar(num(h)) + '):</p>' + scale(o.small)
      + '<p>أعلى إضافة ' + marks(num(h)) + '، ومن أخذ <b>أقل من النصف يُخصم عليه</b>.</p></div>'
      + '<div class="op"><h2>الثانية: إعادة الاختبار كاملاً <span>من ' + ar(o.full) + '</span></h2>'
      + '<p>اختبار كامل جديد <b>يلغي اختبارك السابق</b>.</p><p>تُعتمد درجة الاختبار الجديد وحدها، <b>سواء كانت أعلى من السابقة أو أقل</b>.</p></div></div>'
      + '<table class="st"><thead><tr><th class="n">م</th><th>اسم الطالب</th><th class="c">تحسين (من ' + ar(o.small) + ')</th><th class="c">إعادة كاملة (من ' + ar(o.full) + ')</th><th class="s">التوقيع</th></tr></thead><tbody>'
      + rows.map(function(n, i){ return '<tr><td>' + ar(from + i + 1) + '</td><td class="nm">' + esc(n) + '</td><td><i></i></td><td><i></i></td><td></td></tr>'; }).join('')
      + '</tbody></table>'
      + '<footer><div>بتوقيعي أقرّ بأنني قرأت الشروط وفهمتها وأوافق عليها. ومن لا يرغب يترك خانته فارغة.</div><div class="t">معلم المادة: ' + (o.teacher ? esc(o.teacher) : '........................') + '<br>التوقيع: ........................</div></footer></section>';
  }

  function html(o){
    var body = o.pages.map(function(p){
      var parts = Math.max(1, Math.ceil(p.names.length / MAX_ROWS)), per = Math.ceil(p.names.length / parts), out = '';
      for (var k = 0; k < parts; k++) out += page(o, p.cls, p.names.slice(k * per, (k + 1) * per), k * per, k + 1, parts);
      return out;
    }).join('');
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>وثيقة التحسين أو الإعادة</title>'
      + '<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet"><style>'
      + '@page{size:A4 portrait;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#000}'
      + 'body{font-family:Cairo,Tahoma,sans-serif;font-size:10.5pt;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
      + '.pg{width:210mm;height:296.5mm;padding:8mm 11mm;display:flex;flex-direction:column;overflow:hidden;break-after:page}.pg:last-child{break-after:auto}'
      + 'header{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;font-size:9pt;min-height:15mm}.lg img{height:15mm;max-width:40mm;object-fit:contain;display:block}.inf{justify-self:end}'
      + 'h1{margin:1mm 0 .5mm;text-align:center;font-size:16pt;line-height:1.35}p{margin:0}.lead{text-align:center;font-size:10pt;margin-bottom:1.5mm}'
      + '.opts{display:grid;grid-template-columns:1.25fr 1fr;gap:3mm;margin-bottom:2.5mm}.op{border:.4mm solid #000;border-radius:2mm;padding:1.2mm 2.5mm;font-size:9pt}'
      + 'h2{margin:0 0 .6mm;font-size:11pt;display:flex;justify-content:space-between}'
      + 'table{border-collapse:collapse;width:100%}.sc{margin:.8mm 0;font-size:9pt;line-height:1.3;table-layout:fixed}.sc th{width:13mm}.sc td,.sc th{border:.2mm solid #777;text-align:center;padding:.2mm}.sc .up{font-weight:800}.sc .dn{font-weight:800;background:#ddd}'
      + '.st{flex:none;table-layout:fixed}.st th,.st td{border:.25mm solid #000;text-align:center;padding:0 1.5mm}.st th{background:#e6e6e6;font-size:9pt;height:7mm}'
      + '.st td{height:var(--rh)}.st .nm{text-align:right;font-weight:600;white-space:nowrap;overflow:hidden}.n{width:9mm}.c{width:34mm}.s{width:42mm}.st i{display:inline-block;width:3.8mm;height:3.8mm;border:.35mm solid #000;border-radius:.6mm;vertical-align:middle}'
      + 'footer{margin-top:auto;padding-top:2mm;display:flex;justify-content:space-between;gap:6mm;font-size:9pt}footer .t{white-space:nowrap}'
      + '</style></head><body>' + body + '</body></html>';
  }

  // يوزّع ما بقي من الورقة على صفوف الأسماء (بحد أعلى 10 مم للصف). يُستدعى بعد تحميل الخط.
  function fit(doc){
    Array.prototype.forEach.call(doc.querySelectorAll('.pg'), function(pg){
      var st = pg.querySelector('.st'), n = st.tBodies[0].rows.length, mm = pg.offsetWidth / 210;
      if (!n) return;
      st.style.setProperty('--rh', '0');
      var used = 16 * mm;
      Array.prototype.forEach.call(pg.children, function(el){
        var cs = doc.defaultView.getComputedStyle(el);
        used += (el === st ? st.tHead.offsetHeight : el.offsetHeight) + (el.tagName === 'FOOTER' ? 0 : parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
      });
      st.style.setProperty('--rh', Math.min(10, (pg.offsetHeight - used) / mm / n - 0.1) + 'mm');
      st.style.fontSize = (pg.offsetHeight - used) / mm / n < 6.4 ? '9.5pt' : '';
      st.style.lineHeight = '1.2';
    });
  }
  window.ImprovePledge = { html: html, fit: fit };
})();
