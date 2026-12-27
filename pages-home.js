// ---------- بطاقة التقرير ----------
const reportCard = (r, opts = {}) => `
  <div class="item-card">
    <div class="item-card-top">
      <span class="tag"><i class="fa-solid fa-folder-open" aria-hidden="true"></i> ${esc(r.type)}</span>
      <span class="item-date">${fmt(r.date)}</span>
      ${r.no ? `<span class="item-date" dir="ltr">${esc(r.no)}</span>` : ''}
      <span class="tag tag-muted">${statusName(r.status)}</span>
    </div>
    <h3>${fancy(r.investigator)}</h3>
    <p>${esc((r.details || '').slice(0, 120))}${(r.details || '').length > 120 ? '...' : ''}</p>
    ${r.detailsImgs?.[0] ? `<img class="th" src="${esc(r.detailsImgs[0])}" alt="">` : ''}
    <div class="item-actions">
      <a class="btn btn-primary btn-xs" href="#view/${r.id}">
        <i class="fa-solid fa-file-pdf" aria-hidden="true"></i>
        <span>${t('viewPdf')}</span>
      </a>
      ${canEdit(r) ? `
        <a class="btn btn-outline btn-xs" href="#edit/${r.id}">
          <i class="fa-solid fa-pen" aria-hidden="true"></i>
          <span>${t('edit')}</span>
        </a>
        ` : ''}
      ${r.canDelete ? `
        <button type="button" class="btn btn-danger btn-xs" data-del="${r.id}">
          <i class="fa-solid fa-trash" aria-hidden="true"></i>
          <span>${t('del')}</span>
        </button>` : ''}
      ${opts.homeAdmin ? `
        <button type="button" class="btn btn-outline btn-xs" data-unfeature="${r.id}">
          <i class="fa-solid fa-eye-slash" aria-hidden="true"></i>
          <span>${t('homeRemoveFeatured')}</span>
        </button>` : ''}
    </div>
  </div>`;

// ---------- الصفحة الرئيسية (أحدث التحقيقات للإدارة فقط للإضافة والنشر) ----------
function home() {
  const R = load('reports');
  const featuredReports = R.filter(r => r.featured === true);
  const unfeaturedReports = R.filter(r => r.featured !== true);
  const C = load('db_cases');
  const m = me();
  const adminMode = can('publish');

  const actionsHtml = `
      <a class="btn btn-primary" href="#profile"><i class="fa-solid fa-user-shield" aria-hidden="true"></i><span>${t('profileTitle')}</span></a>
      <a class="btn btn-outline" href="#new"><i class="fa-solid fa-file-circle-plus" aria-hidden="true"></i><span>${t('newReportBtn')}</span></a>
      <a class="btn btn-outline" href="#tickets"><i class="fa-solid fa-ticket" aria-hidden="true"></i><span>${t('ticketsTitle')}</span></a>
      <a class="btn btn-outline" href="#hierarchy"><i class="fa-solid fa-sitemap" aria-hidden="true"></i><span>${t('hierarchyTitle')}</span></a>
      ${can('logs') ? `<a class="btn btn-outline" href="#admin"><i class="fa-solid fa-gear" aria-hidden="true"></i><span>${t('adminTitle')}</span></a>` : ''}`;

  return `
  <div class="welcome-stage">
    <div class="welcome-top">
      <div class="hero-tile">
        <div class="hero-bg" aria-hidden="true">
          <img class="hero-img hero-img-night" src="assets/detective-night.jpg?v=5" alt="" />
          <img class="hero-img hero-img-day" src="assets/detective-day.jpg?v=5" alt="" />
        </div>
        <div class="hero-shade" aria-hidden="true"></div>
        <span class="dispatch">
          <i class="dispatch-dot" aria-hidden="true"></i>
          <span>${t('dispatchMsg')}</span>
        </span>
        <div class="hero-content">
          <div class="welcome-logo-frame">
            <img src="${LOGO}" alt="Detective Bureau" class="welcome-logo" />
          </div>
          <div class="hero-text">
            <h1 class="welcome-title">${t('welcome')}</h1>
            <p class="welcome-subtitle">${t('subtitle')}</p>
          </div>
        </div>
      </div>

      <div class="welcome-actions">
        ${actionsHtml}
      </div>
    </div>

    <div class="welcome-stats-strip">
      <div class="stat-mini-card">
        <span class="stat-mini-label"><i class="fa-solid fa-file-lines" aria-hidden="true"></i> ${t('statReport')}</span>
        <strong class="stat-mini-val">${R.length}</strong>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-label"><i class="fa-solid fa-briefcase" aria-hidden="true"></i> ${t('statCases')}</span>
        <strong class="stat-mini-val">${C.length}</strong>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-label"><i class="fa-solid fa-sitemap" aria-hidden="true"></i> ${t('statHierarchy')}</span>
        <strong class="stat-mini-val">${DB.members.length}</strong>
      </div>
      <div class="stat-mini-card">
        <span class="stat-mini-label"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> ${t('statStatus')}</span>
        <strong class="stat-mini-val" style="font-size:1.3rem;">${esc(m.name)}</strong>
      </div>
    </div>

    <section class="panel-card" id="homeReportsPanel">
      <div class="panel-header">
        <h3><i class="fa-solid fa-folder-open" aria-hidden="true"></i> ${t('recentInvestigations')}</h3>
        ${adminMode ? `<a class="btn btn-primary btn-xs" href="#newHome"><i class="fa-solid fa-plus" aria-hidden="true"></i> ${t('newReportBtn')}</a>` : `<span class="panel-tag">${featuredReports.length}</span>`}
      </div>
      ${adminMode ? `
        <form id="homeFeatureForm" class="header-actions" style="margin-bottom:16px;">
          <select name="reportId" class="compact-input" style="flex:1;min-width:240px;" required>
            <option value="">${unfeaturedReports.length ? t('homePickReportPh') : t('homeNoUnfeatured')}</option>
            ${unfeaturedReports.slice().reverse().map(r => `<option value="${r.id}">${esc(r.investigator)} — ${esc(r.type)} (${fmt(r.date)})</option>`).join('')}
          </select>
          <button type="submit" class="btn btn-primary btn-sm" ${unfeaturedReports.length ? '' : 'disabled'}>
            <i class="fa-solid fa-bullhorn" aria-hidden="true"></i>
            <span>${t('homePublishBtn')}</span>
          </button>
        </form>` : ''}
      ${featuredReports.length
        ? `<div class="cards-grid">${featuredReports.slice().reverse().map(r => reportCard(r, { homeAdmin: adminMode })).join('')}</div>`
        : `<div class="empty-state"><i class="fa-solid fa-folder-open" aria-hidden="true"></i><span>${t('noInvestigations')}</span></div>`}
    </section>
  </div>`;
}

function bindHome() {
  const feature = async (id, featured) => {
    if (await act('POST', `/api/reports/${id}/feature`, { featured })) route();
  };
  const ff = $('#homeFeatureForm');
  if (ff) ff.onsubmit = e => {
    e.preventDefault();
    const id = new FormData(e.target).get('reportId');
    if (id) feature(id, true);
  };
  document.querySelectorAll('[data-unfeature]').forEach(btn => {
    btn.onclick = () => feature(btn.dataset.unfeature, false);
  });
}

// ---------- الملف الشخصي + ملف القضايا المستلمة + التحقيقات التي أجراها ----------
let activeProfileTab = 'cases';
let editingCaseId = null;

// الملف الشخصي مربوط بآيدي الديسكورد
function resolveProfilePerson(targetKey) {
  const id = decodeURIComponent(targetKey || '') || me().id;
  const p = id === me().id ? me() : DB.members.find(x => x.id === id);
  return p ? { ...p, key: p.id, isSelf: p.id === me().id } : null;
}

function caseStatusTag(st) {
  if (st === 'closed') return `<span class="tag tag-green"><i class="fa-solid fa-circle-check"></i> ${t('caseStatusClosed')}</span>`;
  if (st === 'referred') return `<span class="tag tag-amber"><i class="fa-solid fa-share"></i> ${t('caseStatusReferred')}</span>`;
  return `<span class="tag"><i class="fa-solid fa-magnifying-glass"></i> ${t('caseStatusOpen')}</span>`;
}

function profilePage(targetKey) {
  const person = resolveProfilePerson(targetKey);
  if (!person) return `<div class="empty-state"><i class="fa-solid fa-user-slash"></i><span>${t('memberNotFound')}</span></div>`;
  const m = me();
  const canManageCases = person.isSelf || can('assignCases');

  const allCases = load('db_cases');
  const personCases = allCases.filter(c => c.personId === person.key);

  const personReports = load('reports').filter(r => r.owner === person.key);

  const editObj = editingCaseId ? personCases.find(c => c.id === editingCaseId) : null;

  return `
  <div class="page-header">
    <div>
      <div class="breadcrumbs">
        <a class="crumb-link" href="#home">${t('navHome')}</a>
        <span>/</span>
        <span>${t('profileTitle')}</span>
      </div>
      <h2 class="page-title">${t('profileTitle')}</h2>
    </div>
    ${m ? `<div class="header-actions"><a class="btn btn-primary btn-sm" href="#new"><i class="fa-solid fa-file-circle-plus"></i> ${t('newReportBtn')}</a></div>` : ''}
  </div>

  <div class="pf-hero">
    <div class="pf-hero-glow" aria-hidden="true"></div>
    ${avatar(person)}
    <div class="pf-identity">
      <span class="pf-kicker" dir="ltr">LSPD • DETECTIVE BUREAU FILE</span>
      <h2 class="pf-name">${esc(person.name)}</h2>
      <div class="pf-chips">
        <span class="tag"><i class="fa-solid fa-shield-halved"></i> ${esc(person.rank)}</span>
        ${person.username ? `<span class="tag tag-muted" dir="ltr">@${esc(person.username)}</span>` : ''}
        <span class="tag tag-green"><i class="fa-solid fa-briefcase"></i> ${t('statMyCases')}: ${personCases.length}</span>
        <span class="tag"><i class="fa-solid fa-file-lines"></i> ${t('statMyReports')}: ${personReports.length}</span>
      </div>
    </div>
  </div>

  <div class="pf-tabs" role="tablist">
    <button type="button" class="pf-tab ${activeProfileTab === 'cases' ? 'active' : ''}" data-pftab="cases">
      <i class="fa-solid fa-briefcase" aria-hidden="true"></i>
      <span>${t('profileCasesTab')} (${personCases.length})</span>
    </button>
    <button type="button" class="pf-tab ${activeProfileTab === 'reports' ? 'active' : ''}" data-pftab="reports">
      <i class="fa-solid fa-file-lines" aria-hidden="true"></i>
      <span>${t('profileInvestigationsTab')} (${personReports.length})</span>
    </button>
  </div>

  ${activeProfileTab === 'cases' ? `
    <div class="${canManageCases || editObj ? 'workspace-grid' : ''}">
      ${canManageCases || editObj ? `
        <div class="panel-card">
          <div class="panel-header">
            <h3><i class="fa-solid fa-folder-plus" aria-hidden="true"></i> ${editObj ? t('editCaseTitle') : t('addCaseTitle')}</h3>
          </div>
          <form id="caseForm" class="styled-form">
            <div class="form-group">
              <label>${t('caseTitle')}</label>
              <input type="text" name="title" required value="${esc(editObj?.title || '')}" placeholder="${t('caseTitlePh')}" />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label>${t('caseCode')}</label>
                <input type="text" name="code" required value="${esc(editObj?.code || '')}" placeholder="${t('caseCodePh')}" />
              </div>
              <div class="form-group">
                <label>${t('caseStatus')}</label>
                <select name="status">
                  <option value="open" ${(!editObj || editObj.status === 'open') ? 'selected' : ''}>${t('caseStatusOpen')}</option>
                  <option value="referred" ${editObj?.status === 'referred' ? 'selected' : ''}>${t('caseStatusReferred')}</option>
                  <option value="closed" ${editObj?.status === 'closed' ? 'selected' : ''}>${t('caseStatusClosed')}</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>${t('caseSuspects')}</label>
              <input type="text" name="suspects" value="${esc(editObj?.suspects || '')}" />
            </div>
            <div class="form-group">
              <label>${t('caseNotes')}</label>
              <textarea name="notes">${esc(editObj?.notes || '')}</textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary">
                <i class="fa-solid fa-floppy-disk"></i>
                <span>${t('saveCase')}</span>
              </button>
              ${editObj ? `<button type="button" id="cancelEditCaseBtn" class="btn btn-outline">${t('cancel')}</button>` : ''}
            </div>
          </form>
        </div>` : ''}

      <div class="panel-card">
        <div class="panel-header">
          <h3><i class="fa-solid fa-briefcase" aria-hidden="true"></i> ${t('profileCasesTab')}</h3>
          <span class="panel-tag">${personCases.length}</span>
        </div>
        ${personCases.length
          ? `<div class="cards-grid">${personCases.slice().reverse().map(c => `
              <div class="item-card">
                <div class="item-card-top">
                  ${caseStatusTag(c.status)}
                  <span class="item-date">${fmt(c.date)}</span>
                </div>
                <h3>${esc(c.title)}</h3>
                <div class="item-date" style="color:var(--accent-bright);font-weight:800;">${esc(c.code)}</div>
                ${c.suspects ? `<p><strong>${t('relatedPeopleShort')}:</strong> ${esc(c.suspects)}</p>` : ''}
                ${c.notes ? `<p>${esc(c.notes)}</p>` : ''}
                <div class="item-actions">
                  ${c.canEdit ? `<button type="button" class="btn btn-outline btn-xs" data-editcase="${c.id}"><i class="fa-solid fa-pen"></i> ${t('edit')}</button>` : ''}
                  ${c.canDelete ? `<button type="button" class="btn btn-danger btn-xs" data-delcase="${c.id}"><i class="fa-solid fa-trash"></i> ${t('del')}</button>` : ''}
                </div>
              </div>`).join('')}</div>`
          : `<div class="empty-state"><i class="fa-solid fa-briefcase" aria-hidden="true"></i><span>${t('noCases')}</span></div>`}
      </div>
    </div>
  ` : `
    <div class="panel-card">
      <div class="panel-header">
        <h3><i class="fa-solid fa-file-lines" aria-hidden="true"></i> ${t('profileInvestigationsTab')}</h3>
        <span class="panel-tag">${personReports.length}</span>
      </div>
      ${personReports.length
        ? `<div class="cards-grid">${personReports.slice().reverse().map(r => reportCard(r)).join('')}</div>`
        : `<div class="empty-state"><i class="fa-solid fa-folder-open" aria-hidden="true"></i><span>${t('noInvestigations')}</span></div>`}
    </div>
  `}`;
}

function bindProfile(targetKey) {
  const person = resolveProfilePerson(targetKey);
  if (!person) return;

  document.querySelectorAll('[data-pftab]').forEach(btn => {
    btn.onclick = () => {
      activeProfileTab = btn.dataset.pftab;
      editingCaseId = null;
      route();
    };
  });

  const cf = $('#caseForm');
  if (cf) {
    cf.onsubmit = async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const ok = editingCaseId
        ? await act('PUT', `/api/cases/${editingCaseId}`, f)
        : await act('POST', '/api/cases', { ...f, personId: person.key });
      if (ok) { editingCaseId = null; route(); }
    };
  }

  const cancelBtn = $('#cancelEditCaseBtn');
  if (cancelBtn) {
    cancelBtn.onclick = () => {
      editingCaseId = null;
      route();
    };
  }

  document.querySelectorAll('[data-editcase]').forEach(b => {
    b.onclick = () => {
      editingCaseId = b.dataset.editcase;
      route();
    };
  });

  document.querySelectorAll('[data-delcase]').forEach(b => {
    b.onclick = async () => {
      if (confirm(t('confirmDelCase')) && await act('DELETE', `/api/cases/${b.dataset.delcase}`, null, 'toastDeleted')) route();
    };
  });
}
