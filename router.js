// التوجيه والتحديث التلقائي — By Fahad
function bindDeleteButtons() {
  $('#app').querySelectorAll('[data-del]').forEach(b => {
    b.onclick = async () => {
      if (confirm(t('confirmDelReport')) &&
        await act('DELETE', `/api/reports/${b.dataset.del}`, null, 'toastDeleted')) route();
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

  // عضو الشؤون الداخلية أو الأكاديمية فقط: ما يفتح غير صفحة قسمه
  if (me()?.deptOnly && !deptRoles(page).length) page = me().callup[0].dept;

  renderChrome(page);

  const pages = {
    home,
    login,
    profile: () => profilePage(arg),
    reports,
    tickets: ticketsPage,
    hierarchy: hierarchyPage,
    admin,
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
