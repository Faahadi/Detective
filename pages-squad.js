// ---------- قسم السكواد ----------
DEPTS.squad = { title: 'السكواد', icon: 'fa-users' };

const SQUAD_RULES = ['الالتزام بأنظمة وتعليمات السكواد.', 'عدم التحزّب.', 'ألا تقل رتبته عن Officer.',
  'المشاركة في التقارير المرفوعة من قبل السكواد.', 'الالتزام بحضور اجتماعات السكواد.', 'حق لكل عضو الانضمام إلى سكواد واحد فقط.',
  'المحافظة على مستوى النشاط والمشاركة في المهام الميدانية.', 'الالتزام بتنفيذ توجيهات مسؤول السكواد ونائبه.',
  'الالتزام بالتسلسل الإداري المخصص للسكوادات.', 'التعاون مع أعضاء السكواد.'];

const SQUAD_AUTHORITIES = [
  ['Lieutenant', ['يتمتع بكافة الصلاحيات الميدانية المخولة له، ويحق له اتخاذ ما يراه مناسباً من إجراءات وقرارات ميدانية.']],
  ['Staff Sergeant', ['الإشراف على مسؤولي السكوادات ونوابهم.', 'اعتماد تشكيل وإعادة هيكلة السكوادات.', 'اعتماد تعيين وإعفاء مسؤولي السكواد ونوابهم.',
    'توثيق الملاحظات ومتابعة المساءلة.', 'اعتماد مكافآت الأعضاء المتميزين.', 'منح صلاحيات الونقات وفق الشروط المعتمدة.']],
  ['First Sergeant', ['الإشراف المباشر على الوحدات ميدانياً.', 'إقامة صف دوام والتحقق من الجاهزية.', 'توجيه الوحدات وتوزيعها.',
    'اتخاذ قرار مداهمة موقع التفاوض عند وجود المبررات.', 'رفع الملاحظات والمخالفات إلى الجهات المختصة.', 'منح صلاحيات الونقات وفق الشروط المعتمدة.']],
  ['Sergeant', ['استلام مسؤولية أحد السكوادات بعد الاعتماد.', 'الإشراف الإداري والميداني على الأعضاء.', 'توزيع المهام ومتابعة تنفيذها.',
    'متابعة الحضور والجاهزية.', 'تدريب وتأهيل الأعضاء الجدد.', 'رفع احتياجات السكواد ومقترحات التطوير.', 'متابعة المخالفات ورفعها للجهات المختصة.',
    'التوصية بالعقوبات والخصومات.']],
  ['Senior Lead Officer', ['قيادة أعضاء السكواد أثناء المهام الميدانية.', 'توزيع المهام وفق توجيهات المسؤول.', 'متابعة جاهزية الأعضاء والمركبات.',
    'رفع الملاحظات والتوصيات لمسؤول السكواد.', 'استلام المسؤولية مؤقتاً عند التكليف.', 'متابعة المخالفات ورفعها للمسؤول.', 'رفع احتياجات السكواد.',
    'إقامة الاجتماعات بعد موافقة مسؤول السكواد.', 'استلام التقارير.']],
  ['Squad Member', ['تنفيذ المهام الموكلة إليه.', 'الالتزام بالحضور والزي الرسمي.', 'التعاون مع أعضاء السكواد.',
    'المشاركة في الدوريات والمهام الميدانية.', 'الإبلاغ عن المخالفات والمشاكل.', 'رفع التقارير.']]
];

let squadTab = 'home';
const squadList = items => `<ul style="margin:8px 0 0;padding-inline-start:20px;line-height:2">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;

function squadPage() {
  const tab = (id, icon, label) => `<button type="button" class="pf-tab ${squadTab === id ? 'active' : ''}" data-sqtab="${id}">
    <i class="fa-solid ${icon}" aria-hidden="true"></i><span>${label}</span></button>`;
  const body = squadTab === 'rules'
    ? `<div class="panel-card"><div class="panel-header"><h3>أنظمة السكواد</h3></div>${squadList(SQUAD_RULES)}</div>`
    : squadTab === 'home'
      ? `<div id="squadHome"><div class="empty-state"><span>...</span></div></div>`
      : squadTab === 'auth'
      ? `<div class="cards-grid">${SQUAD_AUTHORITIES.map(([rank, items]) => `<div class="panel-card"><h3 dir="ltr">${rank}</h3>${squadList(items)}</div>`).join('')}</div>
         <p class="tk-log-meta">Approved By: Police Presidency</p>`
      : `<div id="squadRoster"><div class="empty-state"><span>...</span></div></div>`;
  return `
  <div class="page-header"><div style="display:flex;align-items:center;gap:14px">
    <img src="squads-logo.png" alt="Squads" style="width:90px;height:90px">
    <h2 class="page-title">السكواد</h2></div></div>
  <div class="pf-tabs" role="tablist">${tab('home', 'fa-bullhorn', 'التعاميم والتقارير')}${tab('roster', 'fa-users', 'السكوادات')}${tab('auth', 'fa-ranking-star', 'الصلاحيات والمسؤوليات')}${tab('rules', 'fa-book', 'الأنظمة')}</div>
  ${body}`;
}

async function bindSquad() {
  document.querySelectorAll('[data-sqtab]').forEach(b => { b.onclick = () => { squadTab = b.dataset.sqtab; route(); }; });
  if (squadTab === 'home') return drawSquadHome();
  if (squadTab !== 'roster') return;
  let out;
  try { out = await rpc('db_action', { tok: token, act: 'squad.roster' }); } catch (e) { out = { squads: [], botError: e.message }; }
  const box = $('#squadRoster');
  if (!box) return;
  if (out.botError) { box.innerHTML = `<div class="empty-state"><span>تعذر جلب الأعضاء: ${esc(out.botError.split('|').pop())}</span></div>`; return; }
  const group = (label, list) => `<div style="margin-top:10px"><strong dir="ltr">${label} (${list.length})</strong>
    ${list.length ? list.map(m => `<div class="tk-log-row"><span dir="auto">${esc(m.name)}</span></div>`).join('') : '<div class="tk-log-meta">شاغر</div>'}</div>`;
  box.innerHTML = `<div class="cards-grid">${(out.squads || []).map(s => `<div class="panel-card"><h3 dir="ltr">${esc(s.name)}</h3>
    ${group('Leader', s.leader)}${group('Co Leader', s.co)}${group('Member', s.member)}</div>`).join('')}</div>`;
}

// ---------- التعاميم الأسبوعية ----------
const CHALLENGES = {
  'مهام السكواد': ['إجراء تفاوض لسرقة فيليكا أو أعلى إن وجد.', 'استلام 5 حالات جنائية (سرقة) وتسجيلها في النظام.', 'تصوير مقطع استيقاف جنائي بالنظام الجديد.',
    'تسجيل 20 تقرير MDT احترافي مع إرفاق أرقام التقارير.', 'استلام الديسباتش لمدة 20 ساعة خلال الأسبوع.', 'اختيار 5 أسئلة من الأسئلة الافتراضية وتمثيلها عملياً بشكل احترافي وموثق.'],
  'قيادة السكواد': ['تقديم تقرير أسبوعي شامل عن نشاط السكواد وأداء أعضائه.', 'متابعة الأعضاء غير النشطين والعمل على رفع مستوى مشاركتهم.', 'تقديم مبادرة تطويرية واحدة على الأقل تخص السكواد.',
    'تنظيم اجتماع أسبوعي لمناقشة الإيجابيات والسلبيات.', 'تقديم تقييم أسبوعي لأداء الأعضاء مع توضيح المتميزين وأصحاب الملاحظات.', 'تحقيق أعلى نسبة إنجاز للمهام الأسبوعية مع المحافظة على جودة العمل.'],
  'التميز الفردي': ['عسكري الأسبوع: الأكثر تميزاً في الأداء والانضباط والمباشرات والمشاركة.', 'عسكري الشهر: أفضل عسكري خلال الشهر في النشاط وجودة العمل والالتزام.',
    'الأكثر مباشرة للميدان مع مراعاة جودة الأداء.', 'أفضل عضو متعاون مع زملائه والأقسام الأخرى.', 'أفضل إنجاز إداري.', 'التميز الميداني في التعامل مع الحالات والمواقف.', 'أفضل موثق للتقارير والقضايا والأدلة.'],
  'التقارير الجنائية': ['إعداد تقرير احترافي عن مشتبه به ببياناته وسجله الجنائي.', 'إعداد ملف جنائي متكامل عن مجرم أو مطلوب بالأدلة والقضايا.', 'إعداد تقرير تحليل جنائي لقضية سابقة.',
    'إعداد قائمة بالمطلوبين وتحديث بياناتهم وحالة قضاياهم.', 'توثيق قضية جنائية من بدايتها حتى إغلاقها.', 'إعداد تقرير أسبوعي عن أبرز الحالات الجنائية.'],
  'الإدارية والمكتبية': ['أفضل عضو في الأكاديمية (التدريب والتقييم والاختبارات).', 'أفضل عضو في الشؤون الداخلية (متابعة القضايا وتوثيق المخالفات).', 'أفضل عضو في إدارة الونقات.',
    'أفضل عضو في إدارة MDT.', 'أفضل مسؤول إداري.', 'أفضل مبادرة تطويرية.']
};
const squadApi = (name, body) => rpc('db_action', { tok: token, act: 'squad.' + name, body });
const STATUS_SQ = { pending: ['tag-amber', 'بانتظار المراجعة'], approved: ['tag-green', 'معتمد'], rejected: ['tag-red', 'مرفوض'] };
let squadData = null, squadForm = null, squadImgs = [];

const sendFormHtml = d => `
  <div class="panel-card" style="margin-bottom:16px">
    <div class="panel-header"><h3>إرسال تعميم أسبوعي</h3></div>
    <form id="sqsend" class="styled-form">
      <div class="form-group"><label>لأي سكواد</label>${d.names.map(n => `<label class="perm"><input type="checkbox" name="squads" value="${n}" checked> <span dir="ltr">${n}</span></label>`).join('')}</div>
      <div class="form-row-2">
        <div class="form-group"><label>تاريخ البداية</label><input type="date" name="start" required></div>
        <div class="form-group"><label>تاريخ النهاية</label><input type="date" name="end" required></div>
      </div>
      <div class="form-group"><label>التحديات (من 3 إلى 5) — المختار: <strong id="sqCount">0</strong></label>
        <div style="max-height:300px;overflow:auto">${Object.entries(CHALLENGES).map(([group, list]) => `<strong>${group}</strong>
          ${list.map(x => `<label class="perm"><input type="checkbox" name="items" value="${esc(x)}"> ${esc(x)}</label>`).join('')}`).join('')}</div></div>
      <div class="form-group"><label>تحدي من عندك (اختياري)</label><input type="text" name="custom"></div>
      <div class="form-actions"><button type="submit" class="btn btn-primary">إرسال التعميم</button></div>
    </form>
  </div>`;

function squadHomeHtml(d) {
  const inSquad = c => d.mine.some(m => c.to.includes(m.name));
  const circulars = d.circulars.map(c => `
    <div class="panel-card" style="margin-bottom:12px">
      <div class="panel-header"><h3>التحديات الأسبوعية <span dir="ltr">${esc(c.start)} - ${esc(c.end)}</span></h3>
        <span class="panel-tag" dir="ltr">${esc(c.to.join(' • '))}</span></div>
      <p class="tk-log-meta">من: ${esc(c.from)}</p>
      ${c.items.map((x, i) => `<div class="tk-log-row"><span>${i + 1}. ${esc(x)}</span>
        ${inSquad(c) ? `<button type="button" class="btn btn-outline btn-xs" data-sqreport="${c.id}" data-item="${i}">رفع تقرير</button>` : ''}</div>`).join('')}
      ${squadForm?.circularId === c.id ? `
        <form class="styled-form" id="sqrep" style="margin-top:12px">
          <div class="form-group"><label>تقريرك عن: ${esc(c.items[squadForm.item])}</label><textarea name="text" required></textarea></div>
          <div class="form-group"><label>الإثباتات (لين 6 صور)</label>${imgHtml('sq')}</div>
          <div class="form-actions"><button type="submit" class="btn btn-primary btn-sm">إرسال للـ Co Leader</button></div>
        </form>` : ''}
    </div>`).join('');

  const reports = d.reports.map(r => `
    <div class="panel-card" style="margin-bottom:12px">
      <div class="panel-header"><h3>${esc(r.ownerName)} — <span dir="ltr">${esc(r.squad)}</span></h3>
        <span class="tag ${STATUS_SQ[r.status][0]}">${STATUS_SQ[r.status][1]}</span></div>
      <p class="tk-log-meta">${esc(r.challenge)} • ${fmt(r.time)}</p>
      <p style="white-space:pre-wrap">${esc(r.text)}</p>
      <div>${r.images.map(s => `<img src="${esc(s)}" alt="" style="max-width:220px;margin:4px;border-radius:8px">`).join('')}</div>
      ${r.reviewedBy ? `<p class="tk-log-meta">راجعه: ${esc(r.reviewedBy)}${r.note ? ' — ' + esc(r.note) : ''}</p>` : ''}
      ${r.canReview ? `<div class="form-actions">
        <button type="button" class="btn btn-primary btn-xs" data-sqrev="${r.id}" data-dec="approved">اعتماد</button>
        <button type="button" class="btn btn-danger btn-xs" data-sqrev="${r.id}" data-dec="rejected">رفض</button></div>` : ''}
    </div>`).join('');

  return (d.canSend ? sendFormHtml(d) : '') +
    (circulars || '<div class="empty-state"><span>ما فيه تعاميم</span></div>') +
    (reports || d.canReviewAny ? `<h3 style="margin:20px 0 10px">تقارير التحديات</h3>${reports || '<div class="empty-state"><span>ما وصلك تقارير للحين</span></div>'}` : '');
}

async function drawSquadHome() {
  squadForm = null;
  try { squadData = await squadApi('home'); } catch (e) { toast(errText(e.message)); return; }
  renderSquadHome();
}

function renderSquadHome() {
  const box = $('#squadHome');
  if (!box || !squadData?.circulars) return;
  box.innerHTML = squadHomeHtml(squadData);
  const run = async (fn, done) => {
    try {
      const out = await fn();
      if (out.botError) toast('انحفظ، لكن ما وصل للخاص: ' + out.botError.split('|').pop());
      else toast(done(out));
      await drawSquadHome();
    } catch (e) { toast(errText(e.message)); }
  };

  const send = $('#sqsend');
  if (send) {
    const picked = () => { const f = new FormData(send); return [...f.getAll('items'), f.get('custom').trim()].filter(Boolean); };
    send.oninput = () => { $('#sqCount').textContent = picked().length; };
    send.onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(send), items = picked();
      if (items.length < 3 || items.length > 5) return toast('اختر من 3 إلى 5 تحديات');
      if (!f.getAll('squads').length) return toast('اختر سكواد');
      send.querySelector('[type="submit"]').disabled = true;
      await run(() => squadApi('send', { squads: f.getAll('squads'), items, start: f.get('start'), end: f.get('end') }),
        o => `انرسل لـ ${o.sent} عضو${o.failed ? `، و${o.failed} خاصهم مقفل` : ''}`);
    };
  }

  box.querySelectorAll('[data-sqreport]').forEach(b => {
    b.onclick = () => { squadForm = { circularId: b.dataset.sqreport, item: Number(b.dataset.item) }; squadImgs = []; renderSquadHome(); $('#sqrep')?.scrollIntoView({ block: 'center' }); };
  });
  const rep = $('#sqrep');
  if (rep) {
    imgField('sq', squadImgs);
    rep.onsubmit = async e => {
      e.preventDefault();
      rep.querySelector('[type="submit"]').disabled = true;
      await run(() => squadApi('report', { ...squadForm, text: new FormData(rep).get('text'), images: squadImgs }), o => o.warn || 'انرسل التقرير');
    };
  }
  box.querySelectorAll('[data-sqrev]').forEach(b => {
    b.onclick = async () => {
      const note = b.dataset.dec === 'rejected' ? prompt('سبب الرفض') : '';
      if (note !== null) await run(() => squadApi('review', { id: b.dataset.sqrev, decision: b.dataset.dec, note }), () => 'تم');
    };
  });
}
