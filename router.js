// التوجيه والتحديث التلقائي — By Fahad
function bindDeleteButtons() {
  $('#app').querySelectorAll('[data-del]').forEach(b => {
    b.onclick = async () => {
      if (confirm(t('confirmDelReport')) &&
        await act('DELETE', `/api/reports/${b.dataset.del}`, null, 'toastDeleted')) route();
    };
  });
}

// ---------- الأقسام الثلاثة ----------
const SECTORS = { detective: { title: 'مكتب التحقيقات', icon: 'fa-magnifying-glass' }, ...DEPTS,
  lspd: { title: 'LSPD', icon: 'fa-building-shield' } };
const mySectors = () => (me()?.sectors || []).filter(s => SECTORS[s]);
// أول صفحة لكل قسم
const sectorHome = s => s === 'detective' ? 'home' : s === 'lspd' ? 'tickets' : s;
const currentSector = () => {
  const list = mySectors(), saved = sessionStorage.getItem('db_sector');
  return list.includes(saved) ? saved : '';
};

// الصفحة الرئيسية: ملف العسكري وأقسامه
function sectorsPage() {
  const m = me();
  return `
  <div class="panel-card" style="margin-bottom:20px;display:flex;gap:18px;align-items:center;flex-wrap:wrap;padding:28px">
    ${avatar(m)}
    <div>
      <h2 class="page-title" dir="auto">${esc(m.name)}</h2>
      <div class="tk-log-meta" dir="ltr">@${esc(m.username)}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${(m.titles?.length ? m.titles : [m.rank]).map(x => `<span class="tag" dir="ltr">${esc(x)}</span>`).join('')}</div>
    </div>
  </div>
  <p><a class="btn btn-outline btn-sm" href="#roster">جدول الشرطة</a> <a class="btn btn-outline btn-sm" href="#tickets">التذاكر</a> <a class="btn btn-outline btn-sm" href="#radio">أكواد الراديو</a> <a class="btn btn-outline btn-sm" href="#fines">المخالفات</a> <a class="btn btn-outline btn-sm" href="#rules">القوانين</a> <a class="btn btn-outline btn-sm" href="#promotions">الترقيات</a>
    ${mySectors().includes('ia') ? '<a class="btn btn-outline btn-sm" href="#leave" onclick="sessionStorage.setItem(\'db_sector\', \'ia\')">طلبات الإجازات</a>' : ''}
    <span class="tk-log-meta">${new Date().toLocaleDateString('ar-SA', { dateStyle: 'full' })}</span></p>
  <h3>الأقسام</h3>
  <div class="cards-grid">${mySectors().map(s => `
    <button type="button" class="panel-card" data-sector="${s}" style="cursor:pointer;text-align:center;font:inherit;color:inherit;padding:40px 16px">
      <i class="fa-solid ${SECTORS[s].icon}" style="font-size:2.4rem" aria-hidden="true"></i>
      <h3 style="margin:14px 0 0">${SECTORS[s].title}</h3>
    </button>`).join('')}</div>
  <div id="ctBox"></div>`;
}

// ---------- السلم الهرمي لكل قسم ----------
function treePage() {
  return `
  <div class="page-header"><div><h2 class="page-title">السلم الإداري — ${SECTORS[currentSector()]?.title || ''}</h2></div></div>
  <div id="treeBox"><div class="empty-state"><span>...</span></div></div>`;
}
async function bindTree() {
  let out;
  try { out = await rpc('db_action', { tok: token, act: 'tree.get', body: { sector: currentSector() } }); } catch (e) { out = { botError: e.message }; }
  const box = $('#treeBox');
  if (!box) return;
  if (out.botError) { box.innerHTML = `<div class="empty-state"><span>تعذر جلب الأعضاء: ${esc(out.botError.split('|').pop())}</span></div>`; return; }
  box.innerHTML = (out.groups || []).map(g => `
    <div class="panel-card" style="margin-bottom:16px">
      ${g.name ? `<div class="panel-header"><h3 dir="auto">${esc(g.name)}</h3></div>` : ''}
      <div class="org-tree">${g.levels.map((l, i) => `
        <div class="tree-level">
          ${i ? '<div class="tree-connector" aria-hidden="true"></div>' : ''}
          <div class="tree-level-label" dir="ltr">${esc(l.title)}</div>
          <div class="tree-nodes ${l.members.length > 1 ? 'has-multiple' : ''}">${l.members.length
            ? l.members.map(x => `<div class="tree-node"><div class="tree-node-name" dir="auto">${esc(x.name)}</div></div>`).join('')
            : `<div class="tree-node" style="opacity:.72;border-style:dashed"><span class="tree-node-empty">${t('rankVacant')}</span></div>`}</div>
        </div>`).join('')}</div>
    </div>`).join('');
}

function bindSectors() {
  document.querySelectorAll('[data-sector]').forEach(b => {
    b.onclick = () => {
      const s = b.dataset.sector;
      sessionStorage.setItem('db_sector', s);
      location.hash = '#' + sectorHome(s);
    };
  });
}

function route(keepScroll) {
  applyLang();
  if (location.hash.startsWith('#access_token')) return;
  const [p, ...rest] = (location.hash.slice(1) || 'home').split('/');
  const arg = rest.join('/');
  let page = p;
  if (!me()) page = 'login';
  else if (p === 'login' || (p === 'admin' && !can('logs'))) page = 'home';

  if (me()) {
    const list = mySectors();
    // اللي عنده أكثر من قسم يختار أول، واللي عنده قسم واحد يدخله على طول
    if (page === 'home' && !currentSector()) page = 'sectors';
    if (page === 'home' && currentSector()) page = sectorHome(currentSector());
    // التذاكر والإدارة مشتركة بين الأقسام
    const shared = ['sectors', 'tickets', 'admin', 'login', 'tree', 'leave', 'strikes', 'exam', 'cadet', 'roster', 'radio', 'fines', 'rules', 'promotions', 'guide', 'dashboard', 'live', 'leaders', 'profile'].includes(page);
    const sector = shared ? currentSector() || (['tickets', 'admin', 'tree', 'leave', 'strikes', 'exam', 'cadet', 'roster', 'profile'].includes(page) ? list[0] : '') : list.includes(page) ? page : 'detective';
    if (!shared && !list.includes(sector)) page = 'sectors';
    else if (sector) sessionStorage.setItem('db_sector', sector);
    if (page === 'sectors') sessionStorage.removeItem('db_sector');
  } else sessionStorage.removeItem('db_sector');

  renderChrome(page);

  const pages = {
    home,
    login,
    profile: () => profilePage(arg),
    reports,
    tickets: ticketsPage,
    hierarchy: hierarchyPage,
    admin,
    tree: treePage,
    leave: leavePage,
    strikes: () => mySectors().includes('ia') ? strikesPage() : home(),
    dguide: dguidePage,
    funds: fundsPage,
    gangs: gangsPage,
    guide: guidePage,
    dashboard: dashboardPage,
    live: () => '<div id="ctBox"></div>',
    leaders: leadersPage,
    radio: () => '<div id="ctBox"></div>',
    fines: () => '<div id="ctBox"></div>',
    rules: () => '<div id="ctBox"></div>',
    promotions: () => '<div id="ctBox"></div>',
    exam: () => mySectors().includes('academy') ? examPage() : home(),
    cadet: () => mySectors().includes('academy') ? cadetPage() : home(),
    roster: rosterPage,
    squad: squadPage,
    sectors: dashHomePage,
    ia: () => callupPage('ia'),
    academy: () => callupPage('academy'),
    new: () => reportForm(),
    newHome: () => can('publish') ? reportForm(null, true) : home(),
    edit: () => {
      const r = load('reports').find(x => x.id === arg);
      return canEdit(r) ? reportForm(arg) : home();
    },
    view: () => view(arg)
  };
  if (!pages[page]) page = 'home';
  $('#app').innerHTML = (PORTAL_TABS.some(([id]) => id === page) ? portalNav(page) : '') + pages[page]();

  if (page === 'login') bindLogin();
  if (page === 'home') bindHome();
  if (page === 'profile') bindProfile(arg);
  if (page === 'reports') bindReportsSearch();
  if (page === 'tickets') bindTickets();
  if (page === 'admin') bindAdmin();
  if (page === 'sectors') { bindSectors(); bindDashHome(); drawContent(HOME_KEYS); }
  if (['radio', 'fines', 'rules', 'promotions'].includes(page)) drawContent([page]);
  if (page === 'tree') bindTree();
  if (page === 'leave') bindLeave();
  if (page === 'strikes') bindStrikes();
  if (page === 'dguide') bindDguide();
  if (page === 'funds') bindFunds();
  if (page === 'gangs') bindGangs();
  if (page === 'dashboard') bindDashboard();
  if (page === 'leaders') bindLeaders();
  if (page === 'live') drawContent(['streamers']);
  if (page === 'exam') bindExam();
  if (page === 'cadet') bindCadet();
  if (page === 'roster') bindRoster();
  if (page === 'squad') bindSquad();
  if (page === 'ia' || page === 'academy') bindCallup();
  if (['new', 'newHome', 'edit'].includes(page) && $('#rf')) bindReport();
  applyBrand(page);
  document.body.classList.toggle('enter', document.body.dataset.page !== page);
  document.body.dataset.page = page;
  bindDeleteButtons();
  if (keepScroll !== true) scrollTo(0, 0);
}

addEventListener('hashchange', () => route());
// نعرض آخر بيانات فوراً قبل ما يرد السيرفر
try { const cached = JSON.parse(sessionStorage.getItem('db_cache')); if (token && cached?.me && !location.hash.includes('access_token')) { DB = cached; route(); } } catch {}
addEventListener('pagehide', () => { try { token && DB.me ? sessionStorage.setItem('db_cache', JSON.stringify(DB)) : sessionStorage.removeItem('db_cache'); } catch {} });
finishDiscord().then(() => refresh(true)).then(() => route());
setInterval(recheckRole, 5 * 60 * 1000);

// تحديث بالخلفية بدون مقاطعة الكتابة أو مسح نموذج مفتوح
const busy = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) ||
  [...document.querySelectorAll('#app input, #app textarea')].some(el => el.type !== 'file' && el.value !== el.defaultValue) ||
  /^#(new|newHome|edit|ia|academy|squad|leave|strikes|funds|gangs|exam|cadet|roster|radio|fines|sectors|rules|promotions|guide|dashboard|live|leaders)/.test(location.hash);
async function autoSync() {
  if (document.visibilityState !== 'visible' || busy()) return;
  if (await refresh() && !busy()) route(true);
}
addEventListener('focus', autoSync);
setInterval(autoSync, 60000);
