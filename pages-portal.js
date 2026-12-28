// ---------- محتوى الصفحة الرئيسية والقوانين (يتعدل من الموقع) ----------
const blocks = s => (s || '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
const card = (title, body) => `<div class="panel-card" style="margin-bottom:16px"><div class="panel-header"><h3>${title}</h3></div>${body || '<p class="tk-log-meta">ما فيه شي للحين</p>'}</div>`;
const posts = s => blocks(s).map(b => { const [h, ...rest] = b.split('\n'); return `<div style="margin-bottom:12px"><strong>${esc(h)}</strong><p style="white-space:pre-wrap;margin:4px 0">${esc(rest.join('\n'))}</p></div>`; }).join('');
// الأسطر اللي فيها Tab تصير جدول، والباقي عناوين
const tables = s => {
  let html = '', rows = [];
  const flush = () => { if (rows.length) html += `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">${rows.map((r, i) => `<tr style="border-bottom:1px solid var(--border-subtle)">${r.map(c => `<${i ? 'td' : 'th'} style="padding:8px">${esc(c)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table></div>`; rows = []; };
  (s || '').split('\n').forEach(l => { if (l.includes('\t')) rows.push(l.split('\t')); else if (l.trim()) { flush(); html += l.trim().length < 50 && !/[.:،]$/.test(l.trim()) ? `<h3 style="margin:16px 0 8px" dir="auto">${esc(l)}</h3>` : `<p style="margin:4px 0;line-height:1.9" dir="auto">${esc(l)}</p>`; } });
  flush();
  return html;
};
const streams = s => (s || '').split('\n').map(l => l.trim().split(/[\s:]+/)).filter(([p, n]) => /^(kick|twitch)$/i.test(p) && /^\w{2,30}$/.test(n || '')).map(([p, n]) => {
  const src = p.toLowerCase() === 'kick' ? `https://player.kick.com/${n}?autoplay=false&muted=true` : `https://player.twitch.tv/?channel=${n}&parent=${location.hostname}&autoplay=false&muted=true`;
  return `<div><iframe src="${src}" title="${n}" loading="lazy" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;border-radius:10px"></iframe><div class="tk-log-meta" dir="ltr">${n} • ${esc(p)}</div></div>`;
}).join('');
const EDIT_HINT = { news: 'الأخبار (كل خبر: العنوان بسطر وتحته النص، وبينها سطر فاضي)', faq: 'الأسئلة الشائعة (السؤال ثم الجواب)', team: 'الفريق (كل منصب واسمه، وبينها سطر فاضي)',
  events: 'التقويم (تاريخ وحدث)', streamers: 'البث (سطر لكل قناة: kick الاسم أو twitch الاسم)', radio: 'أكواد الراديو (الصق الجدول)', fines: 'المخالفات (الصق الجداول)', rules: 'قوانين الشرطة (عنوان قصير بسطر، وتحته النص)', promotions: 'الترقيات' };
const tabRow = s => s.split('|').join('\t');
const DEFAULTS = {
  radio: ['Wave Protocols — بروتوكولات الموجة', tabRow('Term|المعنى'),
    ...'Off Duty|الشرطي مشغول / خارج الخدمة;Officer Down|شرطي مسقط;Shot Fire|إطلاق نار;Suspect|المشتبه;Jail Break|هروب من السجن;Checking|جاري التحقق من الحالة;Scanning the area|مسح البصمات;Responding|متوجه إلى الحالة;Radio Check|التأكد من إشارة الراديو;Dispatch|مركز العمليات;Copy That|استلمت البلاغ;Your Twenty|أين موقعك;Requesting Pickup|وحدة نقل;Need Backup|طلب دعم;Available Unit|وحدة شاغرة;Stand by|انتظار الرد;Same Traffic|متوجه إلى نفس الحالة'.split(';').map(tabRow),
    'Codes — الأكواد', tabRow('Code|المعنى'),
    ...'Code 0|حدث خارج عن إرادتك / قلتش / تلفيت;Code 1|التوجه للموقع دون أنوار أو صفارات;Code 2|تشغيل الأنوار فقط;Code 3|تشغيل الصفارات والأنوار;Code 4|الموقع آمن;Code 5|الموقع خطر;Code 6|جاري تفتيش الموقع'.split(';').map(tabRow),
    'Numeric Codes — الأكواد الرقمية', tabRow('Key|المعنى'),
    ...'0-2|الإشارة واضحة;0-3|Radio check;0-5|بريك / غفوة;0-6|كرر البلاغ;0-7|تسجيل خروج;0-8|تسجيل دخول;10-0|إلغاء آخر بلاغ;10-1|مطاردة مركبة;10-2|استجابة سلبية / غير صحيح;10-3|استيقاف مروري;10-4|علم / صحيح;10-5|سطو + اسم السرقة;10-10|تم الانتهاء من الحالة;10-30|استيقاف جنائي;10-50|صدم مركبة;10-99|حالة مشبوهة'.split(';').map(tabRow)].join('\n'),
  promotions: ['نظام احتساب النقاط', 'يكسب العسكري نقطة واحدة مقابل كل ساعة مباشرة، وتُحتسب كل ربع ساعة = 0.25 نقطة.',
    'التعامل الإلزامي مع الحالات', 'التوجه لموقع الحالة فور وقوعها على موجة خاصة بها.', 'بعد القبض: تصوير المجرم وأخذ بصمته، وصورة للمباشرين من الموجة المحددة.', 'إرسال البيانات إلى MDT، ثم صورة بعد إكمالها لروم التقارير مع ملاحظة كاملة عن الحالة.',
    'ساعات العمل الإلزامية', ...'Rank|ساعات التواجد|ساعات الدسباتش|النقاط|متطلبات أخرى;Solo Cadet|15|5|-|اجتياز فترة الاستجداد + Patrol Course;Officer I|35|15|100|-;Officer II|55|25|300|Airship Wing or Motorcycle;Officer III|70|40|500|-;Senior Officer|إثبات جدارة|-|1100|Be in section;Senior Lead Officer|إثبات جدارة|-|-|موافقة إدارة الشرطة + Be in section;Sergeant|إثبات جدارة|-|1900|موافقة إدارة الشرطة + Watch Commander;First Sergeant|إثبات جدارة|-|2400|موافقة إدارة الشرطة + Watch Commander;Staff Sergeant|إثبات جدارة|-|3000|موافقة إدارة الشرطة + Watch Commander'.split(';').map(tabRow)].join('\n')
};

async function drawContent(keys) {
  const box = $('#ctBox');
  let d;
  try { d = await rpc('db_action', { tok: token, act: 'content.get' }); } catch (e) { toast(errText(e.message)); return; }
  if (!box || !d.content) return;
  const c = { ...d.content };
  for (const k in DEFAULTS) c[k] ||= DEFAULTS[k];
  const view = {
    news: () => card('آخر الأخبار', posts(c.news)), faq: () => card('الأسئلة الشائعة', posts(c.faq)), team: () => card('الفريق', posts(c.team)),
    events: () => card('التقويم', posts(c.events)), streamers: () => card('البث المباشر', `<div class="cards-grid">${streams(c.streamers)}</div>`),
    radio: () => card('Radio Protocols', tables(c.radio)), fines: () => card('المخالفات والعقوبات', tables(c.fines)),
    rules: () => card('قوانين الشرطة', tables(c.rules)), promotions: () => card('الترقيات', tables(c.promotions))
  };
  box.innerHTML = keys.map(k => view[k]()).join('') + (d.canEdit ? `<details class="panel-card styled-form"><summary>تعديل المحتوى</summary>
    ${keys.map(k => `<div class="form-group"><label>${EDIT_HINT[k]}</label><textarea data-ct="${k}">${esc(c[k] || '')}</textarea><button type="button" class="btn btn-primary btn-xs" data-save="${k}">حفظ</button></div>`).join('')}</details>` : '');
  box.querySelectorAll('[data-save]').forEach(b => {
    b.onclick = async () => {
      try { await rpc('db_action', { tok: token, act: 'content.save', body: { key: b.dataset.save, text: box.querySelector(`[data-ct="${b.dataset.save}"]`).value } }); toast('تم'); drawContent(keys); }
      catch (e) { toast(errText(e.message)); }
    };
  });
}
const myTickets = () => card('آخر تذاكرك', load('db_tickets').slice(-4).reverse().map(t => `<a class="tk-log-row" href="#tickets"><span dir="ltr">${esc(t.code)}</span><span>${esc(t.subject)}</span></a>`).join(''));
const HOME_KEYS = ['news', 'events', 'streamers', 'team', 'faq'];
