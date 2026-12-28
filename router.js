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
const SECTORS = { detective: { title: 'مكتب التحقيقات', icon: 'fa-magnifying-glass' }, ...DEPTS };
const mySectors = () => !me() ? [] : Object.keys(SECTORS).filter(s => s === 'detective' ? !me().deptOnly : deptRoles(s).length);
const currentSector = () => {
  const list = mySectors(), saved = sessionStorage.getItem('db_sector');
  return list.includes(saved) ? saved : list.length === 1 ? list[0] : '';
};

function sectorsPage() {
  return `
  <div class="page-header"><div><h2 class="page-title">اختر القسم</h2></div></div>
  <div class="cards-grid">${mySectors().map(s => `
    <button type="button" class="panel-card" data-sector="${s}" style="cursor:pointer;text-align:center;font:inherit;color:inherit;padding:40px 16px">
      <i class="fa-solid ${SECTORS[s].icon}" style="font-size:2.4rem" aria-hidden="true"></i>
      <h3 style="margin:14px 0 0">${SECTORS[s].title}</h3>
    </button>`).join('')}</div>`;
}
function bindSectors() {
  document.querySelectorAll('[data-sector]').forEach(b => {
    b.onclick = () => {
      const s = b.dataset.sector;
      sessionStorage.setItem('db_sector', s);
      location.hash = s === 'detective' ? '#home' : '#' + s;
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
    if (page === 'home' && list.length > 1 && !currentSector()) page = 'sectors';
    if (page === 'sectors' && list.length < 2) page = 'home';
    if (me().deptOnly && page !== 'sectors' && !list.includes(page)) page = currentSector() || list[0];
    if (page === 'home' && currentSector() && currentSector() !== 'detective') page = currentSector();
    // فتح صفحة من قسم ثاني يحولك له
    const sector = list.includes(page) ? page : ['sectors', 'admin', 'login'].includes(page) ? '' : 'detective';
    if (list.includes(sector)) sessionStorage.setItem('db_sector', sector);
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
    sectors: sectorsPage,
    ia: () => deptRoles('ia').length ? callupPage('ia') : home(),
    academy: () => deptRoles('academy').length ? callupPage('academy') : home(),
    new: () => reportForm(),
    newHome: () => can('publish') ? reportForm(null, true) : home(),
    edit: () => {
      const r = load('reports').find(x => x.id === arg);
      return canEdit(r) ? reportForm(arg) : home();
    },
    view: () => view(arg)
  };
  if (!pages[page]) page = 'home';
  $('#app').innerHTML = pages[page]();

  if (page === 'login') bindLogin();
  if (page === 'home') bindHome();
  if (page === 'profile') bindProfile(arg);
  if (page === 'reports') bindReportsSearch();
  if (page === 'tickets') bindTickets();
  if (page === 'admin') bindAdmin();
  if (page === 'sectors') bindSectors();
  if (page === 'ia' || page === 'academy') bindCallup();
  if (['new', 'newHome', 'edit'].includes(page) && $('#rf')) bindReport();
  bindDeleteButtons();
  if (keepScroll !== true) scrollTo(0, 0);
}

addEventListener('hashchange', () => route());
finishDiscord().then(() => refresh(true)).then(() => route());
setInterval(recheckRole, 5 * 60 * 1000);

// تحديث بالخلفية بدون مقاطعة الكتابة أو مسح نموذج مفتوح
const busy = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) ||
  [...document.querySelectorAll('#app input, #app textarea')].some(el => el.type !== 'file' && el.value !== el.defaultValue) ||
  /^#(new|newHome|edit|ia|academy)/.test(location.hash);
async function autoSync() {
  if (document.visibilityState !== 'visible' || busy()) return;
  if (await refresh() && !busy()) route(true);
}
addEventListener('focus', autoSync);
setInterval(autoSync, 25000);
