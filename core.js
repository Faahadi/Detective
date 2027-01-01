// الأساسيات: الاتصال بالسيرفر، الحالة، القوائم، الصور — By Fahad
const $ = s => document.querySelector(s);
const LOGO = 'logo.jpg?v=6';
let DB = { v: 0, accounts: [], trash: [], me: null, ranks: [], members: [], reports: [], cases: [], tickets: [], audit: [], backups: [] };

const load = k => ({ reports: DB.reports, db_cases: DB.cases, db_tickets: DB.tickets }[k] || []);
const me = () => DB.me;
const can = p => !!DB.me?.perms?.[p];
const canEdit = it => !!it?.canEdit;

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fancy = n => `<span class="fancy">${esc(n)}</span>`;
const fmt = iso => {
  const d = new Date(iso);
  return isNaN(d) ? esc(iso) : d.toLocaleString(getLang() === 'en' ? 'en-US' : 'ar-SA', { dateStyle: 'medium', timeStyle: 'short' });
};
const initials = name => {
  const parts = String(name || 'DB').trim().split(/\s+/).filter(Boolean);
  return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : String(name || 'DB').slice(0, 2).toUpperCase();
};
const avatar = (p, cls = 'pf-avatar') => p.avatar
  ? `<img class="${cls}" src="${esc(p.avatar)}" alt="">`
  : `<div class="${cls}">${esc(initials(p.name))}</div>`;

function toast(msg) {
  const box = $('#toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// ---------- الاتصال بالبيانات (data.js) ----------
const TOKEN_KEY = 'db_token';
let token = '';
try { token = localStorage.getItem(TOKEN_KEY) || ''; } catch {}
const setToken = v => {
  token = v;
  try { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); } catch {}
};

// يحول طلبات الواجهة إلى عمليات قاعدة البيانات
function request(method, url, body) {
  if (url === '/auth/logout') return rpc('db_logout', { tok: token }).then(() => setToken(''));
  const [, , group, id = '', sub] = url.split('/');
  const kind = { reports: 'report', cases: 'case', tickets: 'ticket', accounts: 'account', trash: 'trash', ranks: 'rank', roles: 'xrole' }[group];
  const op = sub || (method === 'DELETE' ? 'delete' : method === 'PUT' ? 'edit'
    : ['accounts', 'ranks', 'roles'].includes(group) ? 'save' : group === 'trash' ? 'restore' : 'create');
  return rpc('db_action', { tok: token, act: `${kind}.${op}`, target: decodeURIComponent(id), body: body || {} });
}

const EMPTY = () => ({ me: null, ranks: [], members: [], reports: [], cases: [], tickets: [], audit: [], accounts: [], trash: [] });
// يرجع true إذا تغيرت البيانات
async function refresh(force) {
  try {
    if (!token) throw new Error('login');
    if (!force && DB.me && (await rpc('db_version', { tok: token })).v === DB.v) return false;
    DB = await rpc('db_bootstrap', { tok: token });
    return true;
  } catch (e) {
    if (e.message !== 'login') { toast(errText(e.message)); return false; }
    const had = !!DB.me;
    setToken('');
    DB = EMPTY();
    return had;
  }
}

// تنفيذ عملية ثم تحديث البيانات
async function act(method, url, body, msg = 'toastSaved') {
  try {
    const out = await request(method, url, body);
    if (url === '/auth/logout') save(DISCORD_KEY, '');
    await refresh(true);
    if (msg) toast(t(msg));
    if (out?.botError) toast('انحفظ، لكن ما وصل للديسكورد: ' + out.botError.split('|')[1]);
    return out;
  } catch (e) {
    toast(errText({ forbidden: 'errForbidden', login: 'errSession', missing: 'errMissing' }[e.message] || e.message));
    if (e.message === 'login' || e.message === 'forbidden') { await refresh(true); route(); }
    return null;
  }
}

// ---------- القائمة الجانبية والشريط العلوي ----------
function renderChrome(activePage) {
  const m = me();
  const railLink = (hash, icon, label) => {
    const isActive = activePage === hash ||
      (hash === 'reports' && ['edit', 'view'].includes(activePage));
    return `<a href="#${hash}" class="rail-btn ${isActive ? 'active' : ''}">
      <span><i class="fa-solid ${icon}" aria-hidden="true"></i></span><em>${label}</em></a>`;
  };

  // كل قسم له قائمته
  const sector = m && activePage !== 'sectors' ? currentSector() : '';
  const switcher = m ? railLink('sectors', 'fa-table-cells-large', 'العامة') : '';
  const adminLink = m && can('logs') ? railLink('admin', 'fa-gear', t('navAdmin')) : '';
  $('#railMainGroup').innerHTML = !m ? '' : switcher + (sector === 'detective'
    ? railLink('home', 'fa-house', t('navHome')) +
      railLink('profile', 'fa-user-shield', t('navProfile')) +
      railLink('dguide', 'fa-book', 'البروتوكول') +
      railLink('gangs', 'fa-people-group', 'العصابات') + railLink('funds', 'fa-sack-dollar', 'الصندوق') +
      railLink('reports', 'fa-file-lines', t('navReports')) +
      railLink('new', 'fa-file-circle-plus', t('navNewReport')) +
      railLink('tickets', 'fa-ticket', t('navTickets')) +
      railLink('hierarchy', 'fa-sitemap', t('navHierarchy')) + adminLink
    : sector ? (DEPTS[sector] ? railLink(sector, DEPTS[sector].icon, DEPTS[sector].title) : '') +
      railLink('tickets', 'fa-ticket', t('navTickets')) + (sector === 'ia' ? railLink('strikes', 'fa-triangle-exclamation', 'السترايك') : '') + (['lspd', 'ia'].includes(sector) ? railLink('leave', 'fa-calendar-days', 'الإجازات') : '') + (sector === 'academy' ? railLink('exam', 'fa-clipboard-check', 'الاختبار') : '') + (sector === 'academy' ? railLink('cadet', 'fa-list-check', 'تحديات الكاديت') : '') + railLink('roster', 'fa-table', 'الجدول') + railLink('tree', 'fa-sitemap', t('navHierarchy')) + adminLink : '');

  $('#railBottomGroup').innerHTML = m
    ? `<button type="button" class="rail-btn rail-logout" id="railLogoutBtn">
        <span><i class="fa-solid fa-power-off" aria-hidden="true"></i></span><em>${t('navLogout')}</em></button>`
    : `<a href="#login" class="rail-btn active">
        <span><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i></span><em>${t('navLogin')}</em></a>`;

  $('#topbarAuthArea').innerHTML = m
    ? `<a href="#profile" class="topbar-user-pill">
        ${m.avatar ? `<img class="topbar-avatar" src="${esc(m.avatar)}" alt="">` : '<span class="topbar-user-dot"></span>'}
        <span>${esc(m.name)}</span>
        <span class="topbar-role-badge" dir="ltr">${esc(m.rank)}</span></a>`
    : '';

  const lo = $('#railLogoutBtn');
  if (lo) lo.onclick = async () => {
    await act('POST', '/auth/logout', null, 'toastLoggedOut');
    location.hash = '#login';
    route();
  };
}

// ---------- تسجيل الدخول ----------
const DISCORD_KEY = 'db_discord';
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '');
const save = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
const saved = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
let loginError = '';
// رسالة الخطأ ومعها التفاصيل (للتشخيص)
function errText(code) {
  const [key, detail] = String(code).split('|');
  return t(key) + (detail ? ` [${detail}]` : '');
}

function startDiscord() {
  const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
  sessionStorage.setItem('db_state', state);
  location.href = discordUrl(redirectUri(), state);
}

// الرجوع من ديسكورد: التوكن يجي بعد علامة #
async function finishDiscord() {
  const q = new URLSearchParams(location.hash.slice(1) || location.search);
  const access = q.get('access_token');
  if (!access && !q.get('error')) return recheckRole();
  const valid = q.get('state') && q.get('state') === sessionStorage.getItem('db_state');
  sessionStorage.removeItem('db_state');
  history.replaceState(null, '', location.pathname + '#home');
  if (!access || !valid) { loginError = 'errDiscordCancel'; return; }
  try {
    setToken((await rpc('db_discord', { access })).token);
    save(DISCORD_KEY, access);
  } catch (e) { loginError = e.message; }
}

// إعادة فحص الرتبة كل 5 دقائق: إذا انسحبت يطلع من الموقع
async function recheckRole() {
  const access = saved(DISCORD_KEY);
  if (!access || !token.includes('|d:')) return;
  try {
    setToken((await rpc('db_discord', { access })).token);
  } catch (e) {
    if (e.message.startsWith('errServer')) return;
    loginError = e.message;
    setToken('');
    save(DISCORD_KEY, '');
    DB = EMPTY();
    route();
  }
}

function login() {
  return `
  <div class="login-section-wrap">
    <div class="login-card">
      <div class="login-logo-wrap"><img src="${LOGO}" alt="Detective Bureau" class="login-logo-img" /></div>
      <h2 class="login-title">${t('loginTitle')}</h2>
      <p class="login-sub">${t('loginSub')}</p>
      <button type="button" class="btn btn-discord btn-full" id="discordBtn">
        <i class="fa-brands fa-discord" aria-hidden="true"></i><span>${t('discordLogin')}</span></button>
      ${loginError ? `<div class="login-error show" style="margin-top:12px">${esc(errText(loginError))}</div>` : ''}
      <div class="login-or">${t('orPassword')}</div>
      <form id="lf" class="styled-form">
        <div class="form-group"><label>${t('username')}</label>
          <input type="text" name="u" dir="ltr" required autocomplete="username" autocapitalize="off" spellcheck="false" /></div>
        <div class="form-group"><label>${t('password')}</label>
          <input type="password" name="p" dir="ltr" required autocomplete="current-password" /></div>
        <div id="err" class="login-error"></div>
        <button type="submit" class="btn btn-primary btn-full">${t('enter')}</button>
      </form>
    </div>
  </div>`;
}
function bindLogin() {
  $('#discordBtn').onclick = startDiscord;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    try {
      setToken((await rpc('db_login', { p_user: f.get('u'), p_pass: f.get('p') })).token);
      await refresh(true);
      toast(t('toastLoggedIn'));
      location.hash = '#home';
      route();
    } catch (err) {
      $('#err').textContent = errText(err.message);
      $('#err').classList.add('show');
      btn.disabled = false;
    }
  };
}

// ---------- الصور ----------
function readImg(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1000 / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = im.width * k;
      c.height = im.height * k;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.75));
    };
    im.onerror = rej;
    im.src = url;
  });
}
function imgField(id, list) {
  const draw = () => {
    $('#pv-' + id).innerHTML = list.map((s, i) =>
      `<div class="pv"><img src="${esc(s)}" alt=""><span class="x" data-i="${i}">×</span></div>`).join('');
    document.querySelectorAll(`#pv-${id} .x`).forEach(x => {
      x.onclick = () => { list.splice(+x.dataset.i, 1); draw(); };
    });
  };
  $('#in-' + id).onchange = async e => {
    for (const f of e.target.files) {
      if (list.length >= 12) break;
      try { list.push(await readImg(f)); } catch {}
    }
    e.target.value = '';
    draw();
  };
  draw();
}
const imgHtml = id => `
  <div class="file-drop">
    <input type="file" id="in-${id}" accept="image/*" multiple>
    <div class="previews" id="pv-${id}"></div>
  </div>`;
