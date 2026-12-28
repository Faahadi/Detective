// السلم الإداري (تلقائي من رتب الديسكورد) وصفحة الإدارة — By Fahad
function hierarchyPage() {
  const tree = DB.ranks.map((rk, idx) => {
    const members = DB.members.filter(x => x.level === rk.level);
    return `
      <div class="tree-level">
        ${idx > 0 ? '<div class="tree-connector" aria-hidden="true"></div>' : ''}
        <div class="tree-level-label" dir="ltr">${esc(rk.title)}</div>
        <div class="tree-nodes ${members.length > 1 ? 'has-multiple' : ''}">
          ${members.length
            ? members.map(mb => `
                <a class="tree-node ${rk.tier}" href="#profile/${mb.id}">
                  ${avatar(mb, 'tree-avatar')}
                  <div class="tree-node-name" dir="auto">${esc(mb.name)}</div>
                  <span class="tree-node-rank" dir="ltr">@${esc(mb.username)}</span>
                </a>`).join('')
            : `<div class="tree-node ${rk.tier}" style="opacity:.72;border-style:dashed;">
                <span class="tree-node-empty">${t('rankVacant')}</span></div>`}
        </div>
      </div>`;
  }).join('');

  return `
  <div class="page-header">
    <div>
      <div class="breadcrumbs"><a class="crumb-link" href="#home">${t('navHome')}</a><span>/</span><span>${t('navHierarchy')}</span></div>
      <h2 class="page-title">${t('hierarchyTitle')}</h2>
    </div>
  </div>
  <div class="panel-card">
    <div class="panel-header">
      <h3><i class="fa-solid fa-sitemap" aria-hidden="true"></i> ${t('hierarchyTreeTitle')}</h3>
      <span class="panel-tag">${DB.members.length}</span>
    </div>
    <div class="org-tree">${tree}</div>
  </div>`;
}

const row = (title, meta, side = '') => `
  <div class="tk-log-row">
    <div class="tk-log-main"><strong>${title}</strong><span class="tk-log-meta">${meta}</span></div>
    <div class="header-actions">${side}</div>
  </div>`;
const emptyBox = (icon, key) => `<div class="empty-state"><i class="fa-solid ${icon}"></i><span>${t(key)}</span></div>`;
const stat = (icon, label, value) => `
  <div class="stat-mini-card">
    <span class="stat-mini-label"><i class="fa-solid ${icon}" aria-hidden="true"></i> ${label}</span>
    <strong class="stat-mini-val">${value}</strong>
  </div>`;

const PERM_LIST = ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'];
const rankName = l => DB.ranks.find(r => r.level === l)?.title || t('noRank');
const RANK_PERMS = [...PERM_LIST, 'tickets', 'allTickets', 'oversee'];
const rankPerms = l => DB.ranks.find(r => r.level === l)?.perms.filter(p => PERM_LIST.includes(p)) || [];
const lowest = () => DB.ranks[DB.ranks.length - 1]?.level || 0;
let editingRank = null;
let editingX = '';
const SECTOR_NAMES = { detective: 'مكتب التحقيقات', ia: 'الشؤون الداخلية', academy: 'الأكاديمية', lspd: 'LSPD', squad: 'السكواد' };
const sectorBoxes = selected => `<div class="form-group"><label>الأقسام اللي تشوفها</label>
  ${Object.entries(SECTOR_NAMES).map(([k, v]) => `<label class="perm"><input type="checkbox" name="sectors" value="${k}" ${selected.includes(k) ? 'checked' : ''}> ${v}</label>`).join('')}</div>`;
// قائمة رتب الديسكورد: تختار منها بدل ما تنسخ الآيدي
const rolePicker = () => `<div class="form-group"><label>اختر من رتب الديسكورد</label><select class="discordPick" dir="ltr"><option value="">—</option></select></div>`;

function xrolesPanel() {
  const x = (DB.xroles || []).find(r => r.id === editingX);
  const list = (DB.xroles || []).map(r => row(
    `<span dir="ltr">${esc(r.title)}</span>`,
    r.sectors.map(s => SECTOR_NAMES[s]).join(' • ') + (r.tickets ? ' • يستلم تذاكر' : ''),
    `<button type="button" class="btn btn-outline btn-xs" data-editx="${esc(r.id)}">${t('edit')}</button>
     <button type="button" class="btn btn-danger btn-xs" data-delx="${esc(r.id)}">${t('del')}</button>`
  )).join('');
  return `
  <div class="workspace-grid" style="margin-bottom:20px;">
    <div class="panel-card">
      <div class="panel-header"><h3>${x ? 'تعديل رتبة قسم' : 'إضافة رتبة قسم'}</h3></div>
      <form id="xf" class="styled-form" autocomplete="off">
        ${rolePicker()}
        <div class="form-group"><label>${t('rankTitleLabel')}</label><input type="text" name="title" dir="ltr" required value="${esc(x?.title || '')}" /></div>
        <div class="form-group"><label>${t('rankRole')}</label><input type="text" name="roleId" dir="ltr" inputmode="numeric" required value="${esc(x?.id || '')}" /></div>
        ${sectorBoxes(x?.sectors || [])}
        <label class="perm"><input type="checkbox" name="tickets" ${x?.tickets ? 'checked' : ''}> يستلم تذاكر (تطلع في قائمة المستلمين)</label>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">${t('save')}</button>
          ${x ? `<button type="button" class="btn btn-outline" id="cancelX">${t('cancel')}</button>` : ''}
        </div>
      </form>
    </div>
    <div class="panel-card">
      <div class="panel-header"><h3>رتب الأقسام</h3><span class="panel-tag">${(DB.xroles || []).length}</span></div>
      <div class="tk-log-list">${list}</div>
    </div>
  </div>`;
}

let discordRoles = null;
async function bindRolePickers() {
  const picks = document.querySelectorAll('.discordPick');
  if (!picks.length) return;
  try { discordRoles ||= (await rpc('db_action', { tok: token, act: 'discord.roles' })).roles || []; } catch { return; }
  picks.forEach(sel => {
    sel.innerHTML = '<option value="">—</option>' + discordRoles.map(r => `<option value="${esc(r.id)}">${esc(r.title)}</option>`).join('');
    sel.onchange = () => {
      const r = discordRoles.find(x => x.id === sel.value);
      if (!r) return;
      const form = sel.closest('form');
      form.elements.roleId.value = r.id;
      if (!form.elements.title.value) form.elements.title.value = r.title;
    };
  });
}

function bindXroles() {
  const form = $('#xf');
  if (form) form.onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(form);
    const url = '/api/roles' + (editingX ? '/' + editingX : '');
    if (await act('POST', url, { ...Object.fromEntries(f), sectors: f.getAll('sectors'), tickets: f.has('tickets') })) { editingX = ''; route(); }
  };
  if ($('#cancelX')) $('#cancelX').onclick = () => { editingX = ''; route(); };
  document.querySelectorAll('[data-editx]').forEach(b => { b.onclick = () => { editingX = b.dataset.editx; route(); }; });
  document.querySelectorAll('[data-delx]').forEach(b => {
    b.onclick = async () => {
      if (confirm(t('confirmDelRank')) && await act('DELETE', '/api/roles/' + b.dataset.delx, null, 'toastDeleted')) { editingX = ''; route(); }
    };
  });
}
let editingAccount = '';

function accountsPanel() {
  const acc = DB.accounts.find(a => a.u === editingAccount);
  const level = acc ? acc.level : lowest();
  const perms = acc ? acc.perms : rankPerms(level);
  const list = DB.accounts.map(a => row(
    `${esc(a.name)} <span dir="ltr">@${esc(a.u)}</span>`,
    `${a.owner ? t('ownerTag') : ''} <span dir="ltr">${esc(rankName(a.level))}</span> ${a.active ? '' : '• ' + t('disabled')}`,
    a.owner ? '' : `<button type="button" class="btn btn-outline btn-xs" data-editacc="${esc(a.u)}">${t('edit')}</button>
     ${`<button type="button" class="btn btn-danger btn-xs" data-delacc="${esc(a.u)}">${t('del')}</button>`}`
  )).join('');

  return `
  <div class="workspace-grid" style="margin-bottom:20px;">
    <div class="panel-card">
      <div class="panel-header"><h3><i class="fa-solid fa-user-plus"></i> ${acc ? t('editAccount') : t('addAccountTitle')}</h3></div>
      <form id="uf" class="styled-form" autocomplete="off">
        <div class="form-row-2">
          <div class="form-group"><label>${t('username')}</label>
            <input type="text" name="u" dir="ltr" required value="${esc(acc?.u || '')}" ${acc ? 'readonly' : ''} autocapitalize="off" /></div>
          <div class="form-group"><label>${t('characterName')}</label>
            <input type="text" name="name" required value="${esc(acc?.name || '')}" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-group"><label>${acc ? t('newPwOptional') : t('password')}</label>
            <input type="text" name="password" dir="ltr" minlength="8" autocomplete="off" /></div>
          <div class="form-group"><label>${t('hierarchyRank')}</label>
            <select name="level" id="accLevel" dir="ltr">
              ${[...DB.ranks.map(r => r.level).reverse(), 0].map(l => `<option value="${l}" ${l === level ? 'selected' : ''}>${esc(rankName(l))}</option>`).join('')}
            </select></div>
        </div>
        <div class="form-group"><label>${t('permsTitle')}</label>
          ${PERM_LIST.map(p => `<label class="perm"><input type="checkbox" name="perms" value="${p}" ${perms.includes(p) ? 'checked' : ''}> ${t('perm_' + p)}</label>`).join('')}
        </div>
        <div class="form-group"><label>${t('discordLater')}</label>
          <input type="text" name="discordId" dir="ltr" inputmode="numeric" value="${esc(acc?.discordId || '')}" /></div>
        <label class="perm"><input type="checkbox" name="active" ${!acc || acc.active ? 'checked' : ''} ${acc?.owner ? 'disabled' : ''}> ${t('activeAccount')}</label>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">${t('save')}</button>
          ${acc ? `<button type="button" class="btn btn-outline" id="cancelAcc">${t('cancel')}</button>` : ''}
        </div>
      </form>
    </div>
    <div class="panel-card">
      <div class="panel-header"><h3><i class="fa-solid fa-users"></i> ${t('currentAccounts')}</h3><span class="panel-tag">${DB.accounts.length}</span></div>
      <div class="tk-log-list">${list}</div>
    </div>
  </div>`;
}

function ranksPanel() {
  const rk = DB.ranks.find(r => r.level === editingRank);
  const list = DB.ranks.map(r => row(
    `<span dir="ltr">${esc(r.title)}</span>`,
    r.full ? t('rankFull') : r.perms.map(p => t('perm_' + p)).join(' • ') || '—',
    `<button type="button" class="btn btn-outline btn-xs" data-editrank="${r.level}">${t('edit')}</button>
     ${r.full ? '' : `<button type="button" class="btn btn-danger btn-xs" data-delrank="${r.level}">${t('del')}</button>`}`
  )).join('');
  return `
  <div class="workspace-grid" style="margin-bottom:20px;">
    <div class="panel-card">
      <div class="panel-header"><h3><i class="fa-solid fa-sitemap"></i> ${rk ? t('rankEdit') : t('rankAdd')}</h3></div>
      <form id="kf" class="styled-form" autocomplete="off">
        <div class="form-group"><label>${t('rankTitleLabel')}</label>
          <input type="text" name="title" dir="ltr" required value="${esc(rk?.title || '')}" /></div>
        ${rk ? '' : `<div class="form-group"><label>${t('rankBelow')}</label>
          <select name="below" dir="ltr">${DB.ranks.map(r => `<option value="${r.level}" ${r.level === lowest() ? 'selected' : ''}>${esc(r.title)}</option>`).join('')}</select></div>`}
        ${rk?.full ? `<p class="tk-log-meta">${t('rankFull')}</p>` : `
        ${rolePicker()}
        <div class="form-group"><label>${t('rankRole')}</label>
          <input type="text" name="roleId" dir="ltr" inputmode="numeric" value="${esc(rk?.roleId || '')}" /></div>
        ${sectorBoxes(rk ? rk.sectors || ['detective'] : ['detective'])}
        <div class="form-group"><label>${t('permsTitle')}</label>
          ${RANK_PERMS.map(p => `<label class="perm"><input type="checkbox" name="perms" value="${p}" ${rk?.perms.includes(p) ? 'checked' : ''}> ${t('perm_' + p)}</label>`).join('')}
        </div>`}
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">${t('save')}</button>
          ${rk ? `<button type="button" class="btn btn-outline" id="cancelRank">${t('cancel')}</button>` : ''}
        </div>
      </form>
    </div>
    <div class="panel-card">
      <div class="panel-header"><h3><i class="fa-solid fa-ranking-star"></i> ${t('ranksTitle')}</h3><span class="panel-tag">${DB.ranks.length}</span></div>
      <div class="tk-log-list">${list}</div>
    </div>
  </div>`;
}

function bindRanks() {
  const form = $('#kf');
  if (form) form.onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(form);
    const url = '/api/ranks' + (editingRank === null ? '' : '/' + editingRank);
    if (await act('POST', url, { ...Object.fromEntries(f), perms: f.getAll('perms'), sectors: f.getAll('sectors') })) { editingRank = null; route(); }
  };
  if ($('#cancelRank')) $('#cancelRank').onclick = () => { editingRank = null; route(); };
  document.querySelectorAll('[data-editrank]').forEach(b => {
    b.onclick = () => { editingRank = Number(b.dataset.editrank); route(); };
  });
  document.querySelectorAll('[data-delrank]').forEach(b => {
    b.onclick = async () => {
      if (confirm(t('confirmDelRank')) && await act('DELETE', '/api/ranks/' + b.dataset.delrank, null, 'toastDeleted')) {
        editingRank = null;
        route();
      }
    };
  });
}

function admin() {
  const logs = DB.audit.map(a => row(
    `${esc(a.actor)} — <span dir="ltr">${esc(a.action)}</span>`, esc(a.target),
    `<span class="item-date">${fmt(a.time)}</span>`
  )).join('');
  const trash = DB.trash.map(x => row(
    esc(x.title), fmt(x.time),
    `<button type="button" class="btn btn-primary btn-xs" data-restore="${esc(x.id)}">${t('backupRestoreBtn')}</button>`
  )).join('');

  return `
  <div class="page-header">
    <div>
      <div class="breadcrumbs"><a class="crumb-link" href="#home">${t('navHome')}</a><span>/</span><span>${t('navAdmin')}</span></div>
      <h2 class="page-title">${t('adminTitle')}</h2>
    </div>
    ${can('manage') ? `<div class="header-actions"><button type="button" class="btn btn-outline btn-sm" id="exportBtn">${t('backupExportBtn')}</button></div>` : ''}
  </div>
  <div class="welcome-stats-strip" style="margin-bottom:20px;">
    ${stat('fa-file-lines', t('statReport'), DB.reports.length)}
    ${stat('fa-briefcase', t('statCases'), DB.cases.length)}
    ${stat('fa-ticket', t('navTickets'), DB.tickets.length)}
    ${stat('fa-users', t('statAccount'), DB.members.length)}
  </div>
  ${can('manage') ? ranksPanel() + xrolesPanel() + accountsPanel() : ''}
  <div class="panel-card">
    <div class="panel-header"><h3><i class="fa-solid fa-clock-rotate-left"></i> ${t('auditTitle')}</h3></div>
    <div class="tk-log-list tk-thread">${logs || emptyBox('fa-clock-rotate-left', 'noTicketLogs')}</div>
  </div>
  ${can('manage') ? `
  <div class="panel-card" style="margin-top:20px;">
    <div class="panel-header"><h3><i class="fa-solid fa-trash-can-arrow-up"></i> ${t('trashTitle')}</h3></div>
    <div class="tk-log-list tk-thread">${trash || emptyBox('fa-trash-can', 'trashEmpty')}</div>
  </div>` : ''}`;
}

function bindAdmin() {
  bindRanks();
  bindXroles();
  bindRolePickers();
  const form = $('#uf');
  if (form) {
    $('#accLevel').onchange = e => form.querySelectorAll('[name=perms]').forEach(c => {
      c.checked = rankPerms(Number(e.target.value)).includes(c.value);
    });
    form.onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(form);
      const body = { ...Object.fromEntries(f), perms: f.getAll('perms'), active: f.has('active') || !!form.active.disabled };
      const url = '/api/accounts' + (editingAccount ? '/' + encodeURIComponent(editingAccount) : '');
      if (await act('POST', url, body)) { editingAccount = ''; route(); }
    };
    if ($('#cancelAcc')) $('#cancelAcc').onclick = () => { editingAccount = ''; route(); };
  }
  document.querySelectorAll('[data-editacc]').forEach(b => {
    b.onclick = () => { editingAccount = b.dataset.editacc; route(); };
  });
  document.querySelectorAll('[data-delacc]').forEach(b => {
    b.onclick = async () => {
      if (confirm(t('confirmDelAccount')) &&
        await act('DELETE', '/api/accounts/' + encodeURIComponent(b.dataset.delacc), null, 'toastDeleted')) route();
    };
  });
  document.querySelectorAll('[data-restore]').forEach(b => {
    b.onclick = async () => {
      if (await act('POST', '/api/trash/' + b.dataset.restore, {}, 'backupRestored')) route();
    };
  });
  const exp = $('#exportBtn');
  if (exp) exp.onclick = () => {
    const data = { reports: DB.reports, cases: DB.cases, tickets: DB.tickets, accounts: DB.accounts };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `Detective-Bureau-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
}

Object.assign(I18N.ar, { ranksTitle: 'الرتب', rankAdd: 'إضافة رتبة', rankEdit: 'تعديل رتبة', rankTitleLabel: 'اسم الرتبة',
  rankBelow: 'مكانها: تحت رتبة', rankRole: 'آيدي رتبة الديسكورد', rankFull: 'صلاحية كاملة', confirmDelRank: 'تحذف الرتبة؟',
  perm_tickets: 'استلام تذاكر رتبته ومن تحتها', perm_allTickets: 'كل التذاكر', badRank: 'تأكد من اسم الرتبة وآيدي الديسكورد',
  rankExists: 'الاسم أو آيدي الديسكورد مستخدم لرتبة ثانية', rankUsed: 'فيه حسابات على هذي الرتبة، انقلها أول' });
Object.assign(I18N.en, { ranksTitle: 'Ranks', rankAdd: 'Add rank', rankEdit: 'Edit rank', rankTitleLabel: 'Rank name',
  rankBelow: 'Place below', rankRole: 'Discord role ID', rankFull: 'Full access', confirmDelRank: 'Delete this rank?',
  perm_tickets: 'Handle tickets for own rank and below', perm_allTickets: 'All tickets', badRank: 'Check the rank name and role ID',
  rankExists: 'Name or role ID already used', rankUsed: 'Accounts still hold this rank, move them first' });
I18N.ar.perm_oversee = 'إشراف على كل الأقسام والسكوادات';
I18N.en.perm_oversee = 'Oversee all sections and squads';
