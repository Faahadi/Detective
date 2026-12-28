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

let squadTab = 'roster';
const squadList = items => `<ul style="margin:8px 0 0;padding-inline-start:20px;line-height:2">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;

function squadPage() {
  const tab = (id, icon, label) => `<button type="button" class="pf-tab ${squadTab === id ? 'active' : ''}" data-sqtab="${id}">
    <i class="fa-solid ${icon}" aria-hidden="true"></i><span>${label}</span></button>`;
  const body = squadTab === 'rules'
    ? `<div class="panel-card"><div class="panel-header"><h3>أنظمة السكواد</h3></div>${squadList(SQUAD_RULES)}</div>`
    : squadTab === 'auth'
      ? `<div class="cards-grid">${SQUAD_AUTHORITIES.map(([rank, items]) => `<div class="panel-card"><h3 dir="ltr">${rank}</h3>${squadList(items)}</div>`).join('')}</div>
         <p class="tk-log-meta">Approved By: Police Presidency</p>`
      : `<div id="squadRoster"><div class="empty-state"><span>...</span></div></div>`;
  return `
  <div class="page-header"><div style="display:flex;align-items:center;gap:14px">
    <img src="squads-logo.png" alt="Squads" style="width:90px;height:90px">
    <h2 class="page-title">السكواد</h2></div></div>
  <div class="pf-tabs" role="tablist">${tab('roster', 'fa-users', 'السكوادات')}${tab('auth', 'fa-ranking-star', 'الصلاحيات والمسؤوليات')}${tab('rules', 'fa-book', 'الأنظمة')}</div>
  ${body}`;
}

async function bindSquad() {
  document.querySelectorAll('[data-sqtab]').forEach(b => { b.onclick = () => { squadTab = b.dataset.sqtab; route(); }; });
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
