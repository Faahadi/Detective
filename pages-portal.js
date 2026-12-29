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
const section = (title, body) => `<section style="margin:40px 0"><h2 class="mt-title">${title}</h2>${body}</section>`;
// خبر: التاريخ (اختياري) ثم العنوان ثم النص
const newsCards = v => `<div class="mt-news">${blocks(v).map(b => {
  const l = b.split('\n'), date = /\d{4}/.test(l[0]) ? l.shift() : '';
  const [h, ...body] = l;
  return `<article class="mt-card"><small class="mt-date">${esc(date)}</small><h3 dir="auto">${esc(h)}</h3><p class="mt-body">${esc(body.join('\n'))}</p>
    <button type="button" class="mt-more" onclick="this.previousElementSibling.classList.toggle('open')">قراءة المزيد</button></article>`;
}).join('')}</div>`;
// خانة الفريق: آيدي الشخص ثم روابطه (x.com و kick.com)
const teamCards = (list, links) => `<div class="mt-team">${list.map(m => {
  const urls = ((links || '').split('\n').find(l => l.includes(m.id)) || '').match(/https:\/\/(?:www\.)?(?:x|kick)\.com\/[\w./-]+/g) || [];
  return `<div class="mt-card mt-person">
    ${m.avatar ? `<img class="mt-ava" src="${esc(m.avatar.replace('size=64', 'size=256'))}" alt="">` : `<div class="mt-ava">${esc(initials(m.name))}</div>`}
    <strong dir="auto">${esc(m.name)}</strong><span dir="ltr" title="${esc(m.title)}">${esc(m.title)}</span><small>LSPD</small>
    <div class="mt-social"><a href="https://discord.com/users/${esc(m.id)}" target="_blank" rel="noopener" aria-label="Discord"><i class="fa-brands fa-discord"></i></a>
      ${urls.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${u.includes('kick.com') ? '<b>K</b>' : '<b>𝕏</b>'}</a>`).join('')}</div></div>`;
}).join('') || '<p class="tk-log-meta">ما فيه أعضاء بهذي الرتب</p>'}</div>`;
document.head.insertAdjacentHTML('beforeend', `<style>
  .mt-title { text-align:center; font-size:2.2rem; margin:0 0 28px; }
  .mt-news { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:20px; }
  .mt-card { background:var(--bg-card,rgba(127,127,127,.07)); border:1px solid var(--border-subtle); border-radius:16px; padding:22px; }
  .mt-card:hover { border-color:var(--accent-bright,#9aa0a8); }
  .mt-date { color:var(--accent-bright,#9aa0a8); font-weight:700; text-transform:uppercase; direction:ltr; display:block; }
  .mt-card h3 { margin:8px 0; }
  .mt-body { opacity:.7; white-space:pre-wrap; line-height:1.7; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
  .mt-body.open { display:block; }
  .mt-more { background:none; border:0; padding:0; color:var(--accent-bright,#9aa0a8); cursor:pointer; font:inherit; }
  .mt-team { display:flex; gap:20px; overflow-x:auto; justify-content:safe center; padding-bottom:10px; }
  .mt-person { flex:0 0 220px; display:flex; flex-direction:column; align-items:center; text-align:center; }
  .mt-ava { width:96px; height:96px; border-radius:50%; object-fit:cover; border:4px solid rgba(150,155,165,.25); display:flex; align-items:center; justify-content:center; margin-bottom:18px; font-size:1.6rem; }
  .mt-person span { max-width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; opacity:.65; font-size:.85rem; }
  .mt-person small { opacity:.45; }
  .mt-social { display:flex; gap:10px; margin-top:12px; }
  .mt-social a { width:34px; height:34px; border-radius:50%; border:1px solid var(--border-subtle); display:flex; align-items:center; justify-content:center; color:inherit; text-decoration:none; }
</style>`);
const EDIT_HINT = { news: 'الأخبار (كل خبر: العنوان بسطر وتحته النص، وبينها سطر فاضي)', faq: 'الأسئلة الشائعة (السؤال ثم الجواب)', team: 'روابط الفريق (سطر لكل شخص: آيدي الديسكورد ثم رابط x ورابط kick)',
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

Object.assign(DEFAULTS, { fines: "🚗 المخالفات المرورية / Traffic\nالمخالفة\tمدة السجن\tالغرامة\tأخرى\nقطع الإشارة\t-\t50$\tعند التكرار سجن 10، ومصادرة عند السرعة\nتجاوز السرعة\t-\t50$\t-\nوقوف خاطئ\t-\t25$\t-\nعكس السير\t-\t-\t-\nالانعطاف الخاطئ\t-\t-\tمصادرة المركبة\nالقيادة المتهورة\t-\t-\tمصادرة المركبة\nعدم استخدام إنارة المركبة\t-\t10$\t-\nعدم حمل هوية\t5\t60$\tمصادرة المركبة\nعدم حمل رخصة قيادة\t5\t50$\t-\nالقيادة تحت تأثير المسكرات\t-\t100$\tمصادرة المركبة\nقيادة الدباب بلا التزام\t-\t-\tمصادرة الدباب\nالسباقات غير القانونية\t-\t100$\t-\nالهروب من الشرطة\t15\t150$\tعند التكرار حجز المركبة 3 ساعات\n✈️ الطيران العام / Aviation\nالمخالفة\tمدة السجن\tالغرامة\tأخرى\nتشغيل طائرة بدون ترخيص\t35\t500$\t-\nالطيران بين البنايات\t30\t500$\t-\nالهبوط في الأماكن الخطرة والعامة\t50\t1,000$\t-\nتعريض حياة الركاب للخطر\t30\t300$\t-\nالإقلاع الزائد عن الحاجة\t15\t-\t-\nالصيد بدون ترخيص\t10\t200$\t-\nالصيد الجائر\t15\t200$\t-\nالصيد في الأماكن المحظورة\t20\t100$\t-\nاستخدام سلاح الصيد بشكل خاطئ\t25\t500$\t-\n🟢 المخالفات العامة / General\nالمخالفة\tمدة السجن\tالغرامة\tأخرى\nالتسول\t20\t100$\t-\nمخالفة ذوق عام\t20\t50$\tمصادرة الجوال\nإزعاج المواطنين\t10\t250$\t-\nإزعاج السلطات\t25\t-\t-\nازدراء برجال الأمن\t10\t5,000$\t-\nعدم الانصياع لأوامر الشرطة\t15\t100$\t-\nبلاغ كاذب\t15\t100$\t-\nالتدخل بشؤون الشرطة\t15\t300$\t-\nإهانة رجل أمن\t15\t500$\t-\nمحاولة الرشوة\t10\t500$\tأخذ الرشوة وسجنه\nالرشوة\t-\t1,000$\tأخذ الرشوة وسجنه\nشهادة الزور\t10\t1,000$\t-\nالتزوير\t10\t1,000$\t-\nعدم الالتزام بأدوات السلامة\t10\t20$\t-\nالمقاومة أثناء الاعتقال\t15\t250$\t-\nعدم احترام المحامي\t30\t300$\t-\nالاشتباك باليد\t15\t50$\t-\nانتحال شخصية\t50\t1,000$\t-\n🔫 الأسلحة / Weapons\nالمخالفة\tمدة السجن\tالغرامة\tأخرى\nالاتجار بالسلاح درجة أولى\t60\t500$\tمصادرة السلاح\nالاتجار بالسلاح درجة ثانية\t90\t1,000$\tمصادرة السلاح\nالاتجار درجة ثالثة\t160\t1,900$\tمصادرة السلاح\nحيازة سلاح غير مرخص\t45\t500$\tمصادرة السلاح\nسلاح غير قانوني (ثقيل)\t60\t1,000$\tمصادرة السلاح\nإخراج سلاح\t20\t300$\t-\n🩸 القتل / Killing\nالمخالفة\tمدة السجن\tالغرامة\tأخرى\nإسقاط مواطن\t20\t500$\t-\nإسقاط بلا عمد\t15\t200$\t-\nمحاولة إسقاط مواطن\t15\t500$\t-\nإطلاق نار على شرطي\t25\t1,000$\t-\nمحاولة إصابة شرطي\t15\t1,000$\t-\n💊 الممنوعات / Contraband\nالمخالفة\tمدة السجن\tالغرامة\tأخرى\nترويج مخدرات درجة أولى\t20\t3,000$\t-\nترويج مخدرات درجة ثانية\t40\t5,000$\t-\nحيازة مخدرات\t60\t-\t-\nتجارة الممنوعات\t30\t2,000$\t-\nحيازة ممنوعات درجة أولى\t15\t100$\t-\nحيازة ممنوعات درجة ثانية\t30\t300$\t-\nحيازة ممنوعات درجة ثالثة\t45\t-\t-\n⚖️ الجنائية / Criminal\nالمخالفة\tمدة السجن\tالغرامة\tأخرى\nالدخول للمنشآت العسكرية\t10\t500$\t-\nإطلاق أعيرة نارية\t15\t200$\t-\nمحاولة اختطاف\t15\t500$\t-\nاختطاف مواطن\t15\t1,000$\t-\nاختطاف عسكري\t40\t2,000$\t-\nمحاولة الهروب (مجرم)\t5\t200$\t-\nمحاولة الهروب داخل/خارج السجن\t5\t500$\t-\nالهروب من السجن\t30\t1,000$\t-\nسرقة بطاقة شخص آخر\t5\t-\t-\nسرقة المواطنين\t10\t200$\t-\nسرقة الصراف ATM\t15\t2,500$\t-\nسرقة المنازل\t30\t5,000$\tحجز ساعة (300$)\nسرقة الشاحنات\t15\t6,500$\tحجز ساعة (300$)\nسرقة Ammu-Nation\t25\t-\tحجز ساعة (700$)\nسرقة Cash-Exchange\t50\t8,000$\tحجز ساعتين (900$)\nسرقة Cargo Ship\t30\t13,000$\tحجز 6 ساعات (1100$)\nسرقة Fleeca\t50\t25,000$\tحجز 6 ساعات (1800$)\nسرقة اليخت\t50\t25,000$\tحجز 6 ساعات (2500$)\nسرقة بنك Paleto\t50\t25,000$\tحجز 6 ساعات (4000$)\nسرقة المجوهرات\t50\t30,000$\tحجز 6 ساعات (4000$)\nسرقة البنك المركزي\t50\t30,000$\t-", rules: "الصدم الاحترافي\nيحق لك الصدم بعد 3 دقائق من المطاردة بإذن مسؤول الحالة (لا يشمل من لديه هروب آمن).\nيحق لك الصدم فوراً عند صدم مركبات الشرطة عمداً، أو المضايقة من تدخل خارجي وإهانة الشرطة.\nبين كل صدمة وصدمة 30 ثانية. يُمنع الصدم بالجبال والمحطات.\nقواعد التعامل مع المواطنين\nالتعامل بحدود العمل فقط وباحترافية ورسمية دون التطرق للأشياء الشخصية بلا سبب كافٍ.\nيحق أخذ الإجراء بعد وجود أدلة وأسباب كافية (تفتيش، قبض، حجز)، ولا كلبشة في الإيقاف المروري.\nبلاغ المواطن: تؤخذ الهوية ثم يستلم البلاغ داخل مكاتب القسم ويدون في الريبورت.\nالتفاوض\nتأكد أن المواطن هو المتفاوض، وعرّف بنفسك واذكر الشروط، وتمالك أعصابك فهناك رهينة أنت مسؤول عنها.\nيُمنع الدخول لمكان السرقة. اطلب إخراج الرهينة واسأل عن صحته وأكله وشربه، ونفّذ دون تصرف بطولي.\nحقوق المواطن\nيحق للمواطن طلب إعادة الحقوق مرتين كحد أقصى، وله التزام الصمت وتوكيل محامٍ، ويمنع إهانته أو استفزازه.\nتم القبض عليك من شرطة لوس سانتوس بتهمة (أعلى تهمة)، يحق لك التزام الصمت وأي شيء تقوله يستخدم ضدك بالمحكمة، ويحق لك توكيل محامٍ وإن لم تقدر توفر لك الولاية محامياً إن وجد.\nالهارب على الأقدام\n3 نطحات بين كل نطحة 10 ثوانٍ، وبعدها الكلبشة فوراً.\nتيزر فوري: الاعتداء عليك، الهروب داخل مبنى حكومي، إهانة صريحة، استخراج سلاح أبيض. والتدخل الخارجي للمرة الثانية.\nيمنع تيزرة حامل السلاح الناري أو أثناء المطر أو داخل الماء، ويمنع تدبيل النطحات.\nيحق لك إطلاق النار على من أخرج سلاحه الأبيض.\nشروط استخدام السلاح\nأخذ إذن من الدسباتش. دهس الشرطي. تهديد الشرطي. إشهار السلاح على الشرطي.\nأولويات البلاغات\nالخطف وقتل أفراد الشرطة، البنك المركزي، بوليتو، المجوهرات، المصرف، المنزل، البقالة، السيارة / 911.\nسحب بصمات المواطن\nارتباطه بتهمة جنائية، وجود بصماته بموقع جنائي، الاشتباه به، عدم حمله هوية.\nالخروج الآمن — Exit failures\nالتوجه للبحر، التدخل الخارجي، دخول الورشة أو تعديل المركبة، رفع السلاح على العساكر، تعريض المواطنين للخطر عمداً وبتكرار.\nعدم إدخال السلاح بعد 10 ثوانٍ من النزول والهروب على الأقدام (إطلاق نار فوري).\nعكس السير أكثر من 5 ثوانٍ، صعود الأرصفة، دخول أماكن ضيقة، التوجه لمكان مشبوه بإطلاق النار.\nالهروب الجوي — Air escape\nعدم الاقتراب من المباني، تعريض المواطنين للخطر، الطيران فوق المناطق الحكومية والعسكرية.\nرفع السلاح من المروحية، التدخل الخارجي، صدم مروحيات الشرطة عمداً، مرور 10 دقائق على المطاردة.\nالخروج الآمن على المركبة فقط.", news: "Sep 05, 2026\nمرحباً بكم في موقع الشرطة\nنرحب بكم في المنصة الرسمية لإدارة الشرطة. تابع آخر الأخبار والإعلانات من هذه الصفحة.\n\nSep 04, 2026\nفتح باب التقديم\nتم فتح باب التقديم للانضمام إلى صفوف الشرطة. يرجى مراجعة القوانين والأسئلة الشائعة قبل التقديم.\n\nSep 03, 2026\nدورة تدريبية جديدة\nسيتم إطلاق دورة تدريبية للمتقدمين قريباً. سيتم الإعلان عن الموعد والتفاصيل لاحقاً." });

async function drawContent(keys) {
  const box = $('#ctBox');
  let d;
  try { d = await rpc('db_action', { tok: token, act: 'content.get' }); } catch (e) { toast(errText(e.message)); return; }
  if (!box || !d.content) return;
  const c = { ...d.content };
  for (const k in DEFAULTS) c[k] ||= DEFAULTS[k];
  const view = {
    news: () => section('آخر الأخبار', newsCards(c.news)), faq: () => section('الأسئلة الشائعة', `<div style="max-width:760px;margin:auto">${blocks(c.faq).map(b => { const [q, ...ans] = b.split('\n');
      return `<details class="mt-card mt-faq" open><summary>${esc(q)}</summary><p>${esc(ans.join('\n'))}</p></details>`; }).join('')}</div>`), team: () => section('تعرّف على الفريق', teamCards(d.team || [], c.team)),
    events: () => card('التقويم', posts(c.events)), streamers: () => section('البث المباشر الآن', `<p class="mt-sub">بث مباشر لأعضاء القسم على تويتش أو كيك</p><div class="cards-grid">${streams(c.streamers) || '<div class="empty-state"><i class="fa-solid fa-video-slash"></i><span>لا يوجد أحد في بث مباشر حالياً</span></div>'}</div>`),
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
const HOME_KEYS = ['news', 'faq', 'team'];

DEFAULTS.faq = "ماهي حقوق المواطن اثناء القبض عليه ؟\nيجب عليه إحترام العسكري وإحترام الاوامر التي تصدر عليه , ويحق له طلب محامي قبل توجهه للقسم وفي خلاف ذالك يعد مخالفة\n\nهل يجب ان تكون السيرة الذاتية المرفقه في التقديم مكتوبه باللغة العربية ؟\nغير صحيح يكون على حسب شخصيتك داخل السيرفر بماذا تتميز بالعربية او الانجيلزيه\n\nيوجد بعض الاسئلة غير متوفرة بالقوانين كيف يمكنني الإجابة عليها ؟\nهذه الاسئلة تختبر فهمك ومدى استيعابك للقوانين الموضحه لك\n\nكم الحد الادنى للعمر المحدد للإنضمام للشرطة ؟\n+18\n\nهل يعتبر مشاهدة العسكري لشخص ب موقع جريمة يعتبر دليل لتثبيت التهمه ؟\nفي حال تم تصويرك وسحب أقوالك نعم , وتختلف من حالة لأخرى\n\nهل يجب إرفاق سيرة ذاتية في التقديم ؟\nصحيح\n\nهل يوجد طريقه اخرى للقبول في الشرطه مثل ترشيح اشخاص او طريقة غير التقديم الالكتروني مثل داخل الرول بلاي ؟\nغير صحيح لايوجد وفي حصل استثناء غير ذالك سيتم الإعلان عنه\n\nهل يوجد موعد محدد لإفتتاح التقديم ؟\nغير صحيح لايوجد وقت معين وفي حال تم فتحه سيتم الإعلان عنه";

// ---------- الشريط العلوي وصفحات الدليل ولوحة التحكم والمتصدرين ----------
const PORTAL_TABS = [['sectors', 'الرئيسية'], ['guide', 'الدليل'], ['dashboard', 'لوحة التحكم'], ['live', 'البث المباشر'], ['leaders', 'المتصدرون']];
const portalNav = page => `<nav class="mt-nav">${PORTAL_TABS.map(([id, label]) => `<a href="#${id}" class="${id === page ? 'active' : ''}">${label}</a>`).join('')}</nav>`;
const panel = (icon, title, body, href) => `<div class="mt-card"><div class="mt-head"><span><i class="fa-solid ${icon}"></i> <strong>${title}</strong></span>${href ? `<a href="#${href}">عرض الكل ←</a>` : ''}</div>${body}</div>`;
const empty = (icon, text) => `<div class="empty-state"><i class="fa-solid ${icon}"></i><span>${text}</span></div>`;

const guidePage = () => `<h2 class="mt-title">الدليل</h2><div class="mt-news">${[['rules', 'fa-gavel', 'القوانين'], ['fines', 'fa-money-bill', 'المخالفات'], ['radio', 'fa-walkie-talkie', 'أكواد الراديو'], ['promotions', 'fa-ranking-star', 'الترقيات']]
  .map(([h, i, l]) => `<a class="mt-card" href="#${h}" style="text-align:center;color:inherit;text-decoration:none"><i class="fa-solid ${i}" style="font-size:2rem"></i><h3>${l}</h3></a>`).join('')}</div>`;

// أسبوعين من بداية الأسبوع الحالي
function calendar(events) {
  const now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const cells = Array.from({ length: 14 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  return `<div class="mt-cal">${['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(d => `<small>${d}</small>`).join('')}
    ${cells.map(d => `<div class="${d.toDateString() === now.toDateString() ? 'today' : ''}">${d.getDate()}</div>`).join('')}</div>
    <div style="margin-top:10px">${posts(events) || '<p class="tk-log-meta">لا توجد مواعيد</p>'}</div>`;
}
const dashboardPage = () => `<h2 class="mt-title">لوحة التحكم</h2><div id="dashBox"></div><div id="ctBox"></div>`;
async function bindDashboard() {
  const d = await rpc('db_action', { tok: token, act: 'content.get' }).catch(() => null), box = $('#dashBox');
  if (!box) return;
  const tickets = load('db_tickets').slice(-4).reverse().map(t => `<a class="tk-log-row" href="#tickets"><span dir="ltr">${esc(t.code)}</span><span>${esc(t.subject)}</span></a>`).join('');
  box.innerHTML = panel('fa-clipboard', 'النماذج المتاحة', empty('fa-clipboard', 'لا توجد نماذج متاحة للتقديم حالياً.')) +
    `<div class="mt-two">${panel('fa-ticket', 'أحدث التذاكر', tickets || empty('fa-folder-open', 'لا توجد تذاكر بعد. <a href="#tickets">أنشئ أول تذكرة لك</a>'), 'tickets')}
      ${panel('fa-calendar-days', 'التقويم', calendar(d?.content?.events))}
      ${panel('fa-file-lines', 'أحدث النماذج', empty('fa-file', 'لم ترسل أي نموذج بعد.'))}
      ${panel('fa-gavel', 'أحدث القضايا المرفوعة ضدك', empty('fa-scale-balanced', 'لا توجد قضايا ضدك.'))}</div>`;
  drawContent(['events']);
}

const leadersPage = () => `<h2 class="mt-title">المتصدرون</h2><div id="ldBox"></div>`;
async function bindLeaders() {
  const d = await rpc('db_action', { tok: token, act: 'academy.roster' }).catch(() => null), box = $('#ldBox');
  if (!box) return;
  box.innerHTML = [...(d?.list || [])].sort((a, b) => (b.points || 0) - (a.points || 0)).slice(0, 20)
    .map((r, i) => `<div class="mt-card mt-head" style="margin-bottom:8px;padding:12px 18px"><span><strong>${i + 1}.</strong> ${esc(r.name)} <small class="tk-log-meta" dir="ltr">${esc(r.rank)}</small></span><strong>${r.points || 0}</strong></div>`)
    .join('') || empty('fa-trophy', 'استورد جدول الشرطة عشان يطلع الترتيب.');
}

document.head.insertAdjacentHTML('beforeend', `<style>
  #app .empty-state a { color:var(--accent-bright,#9aa0a8); }
  .mt-nav { display:flex; gap:22px; justify-content:center; flex-wrap:wrap; border-bottom:1px solid var(--border-subtle); margin-bottom:22px; }
  .mt-nav a { color:inherit; text-decoration:none; padding:10px 2px; opacity:.65; border-bottom:2px solid transparent; }
  .mt-nav a.active { opacity:1; border-color:var(--accent-bright,#9aa0a8); }
  .mt-sub { text-align:center; opacity:.65; margin-top:-16px; }
  .mt-faq { margin-bottom:12px; padding:16px 20px; }
  .mt-faq summary { cursor:pointer; font-weight:700; }
  .mt-faq p { opacity:.65; margin:10px 0 0; white-space:pre-wrap; }
  .mt-head { display:flex; justify-content:space-between; align-items:center; gap:10px; }
  .mt-head a { color:inherit; opacity:.65; text-decoration:none; }
  .mt-two { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:18px; margin-top:18px; }
  .mt-cal { display:grid; grid-template-columns:repeat(7,1fr); gap:5px; margin-top:12px; text-align:center; }
  .mt-cal div { border:1px solid var(--border-subtle); border-radius:8px; min-height:48px; padding:4px; font-size:.8rem; }
  .mt-cal .today { background:var(--accent-bright,#9aa0a8); color:#0b0b0c; font-weight:800; }
</style>`);

// ---------- الواجهة التفاعلية ----------
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
function heroScene() {
  const win = (x, y) => `<g class="win" data-win><rect x="${x}" y="${y}" width="62" height="58"/><path d="M${x + 31} ${y}v58M${x} ${y + 29}h62" stroke="#15161a" stroke-width="4"/></g>`;
  const car = x => `<g transform="translate(${x} 452)"><path d="M0 46V26l32-6 24-22h78l28 22 42 7v19z" fill="#101115"/><path d="M62 4h32v17H45zM101 4h28l20 17h-48z" fill="#4a4e57"/>
    <rect class="siren red" x="76" y="-10" width="18" height="7" rx="2"/><rect class="siren blue" x="96" y="-10" width="18" height="7" rx="2"/>
    <circle cx="45" cy="50" r="16" fill="#050506"/><circle cx="163" cy="50" r="16" fill="#050506"/><text x="105" y="40" fill="#e8e9ec" font-size="15" font-weight="800" text-anchor="middle">POLICE</text></g>`;
  return `<svg viewBox="0 0 1200 540" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="1200" height="540" class="sky"/><circle cx="190" cy="95" r="38" class="orb"/>
    <g class="stars">${range(50, i => `<circle cx="${(i * 239) % 1200}" cy="${(i * 97) % 230}" r="${1 + i % 2}"/>`)}</g>
    <g class="far" data-depth="8">${range(16, i => `<rect x="${i * 80 - 20}" y="${230 + (i * 53) % 110}" width="66" height="300"/>`)}</g>
    <g data-depth="3">
      <path d="M250 200h700v300H250z" class="wall"/><path d="M230 205l120-55h500l120 55z" fill="#202227"/>
      <path d="M560 150V70M542 90h36M548 105h24" stroke="#202227" stroke-width="5"/><circle class="siren red" cx="560" cy="68" r="5"/>
      ${range(4, i => win(285 + i * 82, 232) + win(285 + i * 82, 322))}${range(4, i => win(610 + i * 82, 232) + win(610 + i * 82, 322))}
      <rect x="460" y="392" width="280" height="20" fill="#17181c"/><rect x="530" y="412" width="140" height="88" class="door"/><path d="M600 412v88" stroke="#15161a" stroke-width="5"/>
      <text x="600" y="214" text-anchor="middle" fill="#f2f3f5" font-size="17" font-weight="800" letter-spacing="3">LOS SANTOS POLICE DEPARTMENT</text>
    </g>
    <rect y="498" width="1200" height="42" fill="#0b0c0e"/><g data-depth="-6">${car(120)}${car(870)}</g>
  </svg>`;
}
const heroHtml = () => `<header class="hero">${heroScene()}<div class="hero-text">
  <p class="hero-radio" id="heroRadio"></p><h1>شرطة <span>لوس سانتوس</span></h1><p>الموقع الرسمي لشرطة لوس سانتوس</p>
  <a class="btn btn-primary" href="#dashboard">الذهاب إلى لوحة التحكم</a></div></header>`;

const CALLS = ['دسباتش: جميع الوحدات، توجهوا إلى سرقة المصرف', 'دسباتش: مطاردة مركبة 10-1 في العامة', 'دسباتش: المكان آمن Code 4'];
let heroTimer;
function bindHero() {
  const hero = document.querySelector('.hero');
  clearInterval(heroTimer);
  if (!hero) return;
  let n = 0, call = 0;
  heroTimer = setInterval(() => {
    const line = $('#heroRadio');
    if (!line) return clearInterval(heroTimer);
    line.textContent = CALLS[call].slice(0, ++n) + '▌';
    if (n > CALLS[call].length + 40) { n = 0; call = (call + 1) % CALLS.length; }
  }, 60);
  hero.onpointermove = e => {
    const x = (e.clientX - hero.getBoundingClientRect().left) / hero.clientWidth - 0.5;
    hero.querySelectorAll('[data-depth]').forEach(g => { g.style.transform = `translateX(${x * g.dataset.depth * 2}px)`; });
  };
  hero.querySelectorAll('[data-win]').forEach((w, i) => {
    w.classList.toggle('off', i % 3 === 1);
    w.onclick = () => w.classList.toggle('off');
  });
}

document.head.insertAdjacentHTML('beforeend', `<style>
  .hero { position:relative; height:min(70vh,540px); min-height:380px; border-radius:18px; overflow:hidden; margin-bottom:24px; }
  .hero svg { width:100%; height:100%; display:block; }
  .hero .sky { fill:#121318; } .hero .far { fill:#1b1d23; } .hero .wall { fill:#3a3d45; } .hero .orb { fill:#d9dce2; } .hero .stars { fill:#c9ccd3; }
  .hero .door { fill:#b9bec8; } .hero .win { fill:#d5d9e0; cursor:pointer; transition:fill .3s; } .hero .win.off { fill:#23252b; }
  .hero [data-depth] { transition:transform .2s; }
  .hero .siren { animation:siren 1s steps(1) infinite; } .hero .red { fill:#c2414b; } .hero .blue { fill:#3f6fc4; animation-delay:.5s; }
  @keyframes siren { 50% { opacity:.15; } }
  :root[data-theme="light"] .hero .sky { fill:#d5d9df; } :root[data-theme="light"] .hero .far { fill:#a9aeb8; }
  :root[data-theme="light"] .hero .wall { fill:#6b6f78; } :root[data-theme="light"] .hero .orb { fill:#fff; } :root[data-theme="light"] .hero .stars { display:none; }
  .hero-text { position:absolute; top:6%; inset-inline-start:4%; color:#fff; text-shadow:0 2px 10px #000; pointer-events:none; }
  .hero-text h1 { font-size:clamp(1.8rem,4.5vw,3.4rem); margin:4px 0; } .hero-text h1 span { color:#aeb4be; } .hero-text p { margin:0 0 8px; }
  .hero-text a { pointer-events:auto; text-shadow:none; }
  .hero-radio { min-height:1.6em; font-size:.85rem; }
  @media (prefers-reduced-motion: reduce) { .hero .siren { animation:none; } }
</style>`);
