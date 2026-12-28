// ---------- قسم التذاكر ولوقات التذاكر (للمسجلين فقط) ----------
let activeTicketsTab = 'list';
let selectedTicketId = null;

function ticketStatusBadge(st) {
  if (st === 'closed') return `<span class="tag tag-muted"><i class="fa-solid fa-lock"></i> ${t('ticketStatusClosed')}</span>`;
  if (st === 'review') return `<span class="tag tag-amber"><i class="fa-solid fa-clock"></i> ${t('ticketStatusReview')}</span>`;
  return `<span class="tag tag-green"><i class="fa-solid fa-circle-dot"></i> ${t('ticketStatusOpen')}</span>`;
}

function ticketPrioBadge(pr) {
  if (pr === 'urgent') return `<span class="tag tag-red">${t('prioUrgent')}</span>`;
  if (pr === 'high') return `<span class="tag tag-amber">${t('prioHigh')}</span>`;
  return `<span class="tag">${t('prioNormal')}</span>`;
}

function ticketsPage() {
  const m = me();
  const adminMode = can('logs');
  if (!adminMode && activeTicketsTab === 'logs') activeTicketsTab = 'list';

  const recipients = DB.ranks.filter(r => r.perms.includes('tickets')).reverse();
  const allTickets = load('db_tickets');
  // السيرفر يرسل فقط التذاكر المسموح لك تشوفها
  const visibleTickets = allTickets;

  const selected = selectedTicketId ? visibleTickets.find(x => x.id === selectedTicketId) : null;

  // لوقات التذاكر للإدارة فقط
  const allLogs = [];
  if (adminMode) {
    visibleTickets.forEach(tk => {
      (tk.logs || []).forEach(lg => {
        allLogs.push({
          ticketId: tk.code,
          ticketSubject: tk.subject,
          recipient: tk.recipient,
          status: tk.status,
          ...lg
        });
      });
    });
    allLogs.reverse();
  }

  return `
  <div class="page-header">
    <div>
      <div class="breadcrumbs">
        <a class="crumb-link" href="#home">${t('navHome')}</a>
        <span>/</span>
        <span>${t('navTickets')}</span>
      </div>
      <h2 class="page-title">${t('ticketsTitle')}</h2>
    </div>
  </div>

  ${adminMode ? `
  <div class="pf-tabs" role="tablist">
    <button type="button" class="pf-tab ${activeTicketsTab === 'list' ? 'active' : ''}" data-tktab="list">
      <i class="fa-solid fa-ticket" aria-hidden="true"></i>
      <span>${t('ticketsTabActive')} (${visibleTickets.length})</span>
    </button>
    <button type="button" class="pf-tab ${activeTicketsTab === 'logs' ? 'active' : ''}" data-tktab="logs">
      <i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i>
      <span>${t('ticketsTabLogs')} (${allLogs.length})</span>
    </button>
  </div>` : ''}

  ${activeTicketsTab === 'list' ? `
    <div class="workspace-grid">
      <div class="panel-card">
        <div class="panel-header">
          <h3><i class="fa-solid fa-plus-circle" aria-hidden="true"></i> ${t('openTicketTitle')}</h3>
        </div>
        <form id="ticketForm" class="styled-form">
          <div class="form-group">
            <label>${t('ticketTo')}</label>
            <select name="toLevel" dir="ltr" required>
              ${recipients.map(r => `<option value="${r.level}">${esc(r.title)}</option>`).join('')}
            </select>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label>${t('ticketSubject')}</label>
              <input type="text" name="subject" required placeholder="${t('ticketSubjectPh')}" />
            </div>
            <div class="form-group">
              <label>${t('ticketPriority')}</label>
              <select name="priority">
                <option value="normal">${t('prioNormal')}</option>
                <option value="high">${t('prioHigh')}</option>
                <option value="urgent">${t('prioUrgent')}</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>${t('ticketBody')}</label>
            <textarea name="body" required></textarea>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary btn-full">
              <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
              <span>${t('ticketSubmit')}</span>
            </button>
          </div>
        </form>
      </div>

      <div class="panel-card">
        <div class="panel-header">
          <h3><i class="fa-solid fa-inbox" aria-hidden="true"></i> ${t('ticketsListTitle')}</h3>
          <span class="panel-tag">${visibleTickets.length}</span>
        </div>
        ${visibleTickets.length
          ? `<div class="tk-log-list">${visibleTickets.slice().reverse().map(tk => `
              <div class="item-card" style="padding:14px;cursor:pointer;${selected && selected.id === tk.id ? 'border-color:var(--accent-bright);box-shadow:0 0 0 1px var(--accent-bright);' : ''}" data-opentk="${tk.id}">
                <div class="item-card-top">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                    <span class="tag tag-muted" dir="ltr">${esc(tk.code)}</span>
                    ${ticketStatusBadge(tk.status)}
                    ${ticketPrioBadge(tk.priority)}
                  </div>
                  <span class="item-date">${fmt(tk.createdAt)}</span>
                </div>
                <h3 style="font-size:1.02rem;">${esc(tk.subject)}</h3>
                <div class="tk-log-meta">
                  <strong>${t('ticketRecipientLabel')}:</strong> <span dir="ltr">${esc(tk.recipient)}</span> •
                  <strong>${t('ticketCreatedBy')}:</strong> ${esc(tk.ownerName)}
                </div>
              </div>`).join('')}</div>`
          : `<div class="empty-state"><i class="fa-solid fa-ticket" aria-hidden="true"></i><span>${t('noTickets')}</span></div>`}
      </div>
    </div>

    ${selected ? `
      <div class="panel-card" style="margin-top:20px;" id="ticketDetailPanel">
        <div class="panel-header">
          <div>
            <h3><i class="fa-solid fa-comments" aria-hidden="true"></i> <span dir="ltr">${esc(selected.code)}</span> — ${esc(selected.subject)}</h3>
            <div class="tk-log-meta" style="margin-top:4px;">
              ${t('ticketRecipientLabel')}: <strong dir="ltr">${esc(selected.recipient)}</strong> • ${t('ticketCreatedBy')}: <strong>${esc(selected.ownerName)}</strong>
            </div>
          </div>
          <div class="header-actions">
            ${ticketStatusBadge(selected.status)}
            ${selected.canManage ? `<button type="button" class="btn btn-danger btn-xs" id="tkDeleteBtn">حذف التذكرة والروم</button>` : ''}
            ${selected.status !== 'closed'
              ? `${selected.canManage ? `<button type="button" class="btn btn-outline btn-xs" id="tkReviewBtn">${t('ticketStatusReview')}</button>` : ''}
                 ${selected.canClose ? `<button type="button" class="btn btn-danger btn-xs" id="tkCloseBtn"><i class="fa-solid fa-lock"></i> ${t('ticketClose')}</button>` : ''}`
              : selected.canManage ? `<button type="button" class="btn btn-primary btn-xs" id="tkReopenBtn"><i class="fa-solid fa-lock-open"></i> ${t('ticketReopen')}</button>` : ''}
          </div>
        </div>

        <div class="tk-thread">
          ${(selected.messages || []).map(msg => `
            <div class="tk-msg ${msg.isAdmin ? 'is-staff' : ''}">
              <div class="tk-msg-head">
                <strong>${esc(msg.sender)}</strong>
                <span class="item-date">${fmt(msg.time)}</span>
              </div>
              <p class="tk-msg-body">${esc(msg.text)}</p>
            </div>`).join('')}
        </div>

        ${selected.status !== 'closed' ? `
          <form id="tkReplyForm" class="styled-form" style="margin-top:10px;">
            <div class="form-group">
              <textarea name="reply" required placeholder="${t('ticketReplyPh')}" style="min-height:80px;"></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-sm"><i class="fa-solid fa-reply"></i> ${t('ticketSendReply')}</button>
            </div>
          </form>` : ''}

        ${adminMode ? `
        <div style="margin-top:22px;padding-top:14px;border-top:1px dashed var(--border-subtle);">
          <h4 style="margin:0 0 10px;color:var(--accent-bright);font-size:.95rem;">
            <i class="fa-solid fa-clock-rotate-left"></i> ${t('ticketViewLogs')}
          </h4>
          <div class="tk-log-list">
            ${(selected.logs || []).slice().reverse().map(lg => `
              <div class="tk-log-row">
                <div class="tk-log-main">
                  <strong>${t(lg.action)}</strong>
                  <span class="tk-log-meta">${esc(lg.actor)} ${lg.note ? '— ' + esc(lg.note) : ''}</span>
                </div>
                <span class="item-date">${fmt(lg.time)}</span>
              </div>`).join('')}
          </div>
        </div>` : ''}
      </div>` : ''}
  ` : `
    <div class="panel-card">
      <div class="panel-header">
        <h3><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> ${t('ticketLogsArchive')}</h3>
        <input type="search" id="tkLogsSearch" class="compact-input search-bar" placeholder="${t('ticketLogsSearchPh')}" />
      </div>
      <div id="tkLogsContainer">
        ${renderTicketLogsRows(allLogs)}
      </div>
    </div>
  `}`;
}

function renderTicketLogsRows(logs) {
  if (!logs.length) {
    return `<div class="empty-state"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i><span>${t('noTicketLogs')}</span></div>`;
  }
  return `<div class="tk-log-list">${logs.map(lg => `
    <div class="tk-log-row">
      <div class="tk-log-main">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="tag tag-muted" dir="ltr">${esc(lg.ticketId)}</span>
          <strong>${t(lg.action)}</strong>
          ${ticketStatusBadge(lg.status)}
        </div>
        <span class="tk-log-meta">
          ${esc(lg.ticketSubject)} • ${esc(lg.actor)} • <span dir="ltr">${esc(lg.recipient)}</span>
          ${lg.note ? ' — ' + esc(lg.note) : ''}
        </span>
      </div>
      <span class="item-date">${fmt(lg.time)}</span>
    </div>`).join('')}</div>`;
}

function bindTickets() {
  const m = me();
  if (!m) return;

  document.querySelectorAll('[data-tktab]').forEach(btn => {
    btn.onclick = () => {
      activeTicketsTab = btn.dataset.tktab;
      route();
    };
  });

  const tf = $('#ticketForm');
  if (tf) {
    tf.onsubmit = async e => {
      e.preventDefault();
      const out = await act('POST', '/api/tickets', Object.fromEntries(new FormData(e.target)), 'toastTicketCreated');
      if (out) { selectedTicketId = out.id; route(); }
    };
  }

  document.querySelectorAll('[data-opentk]').forEach(el => {
    el.onclick = () => {
      selectedTicketId = el.dataset.opentk;
      route();
      setTimeout(() => $('#ticketDetailPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    };
  });

  const rf = $('#tkReplyForm');
  if (rf && selectedTicketId) {
    rf.onsubmit = async e => {
      e.preventDefault();
      const text = new FormData(e.target).get('reply').trim();
      if (text && await act('POST', `/api/tickets/${selectedTicketId}/reply`, { text }, 'toastReplyAdded')) route();
    };
  }

  const updateTkStatus = async status => {
    if (await act('POST', `/api/tickets/${selectedTicketId}/status`, { status })) route();
  };

  if ($('#tkCloseBtn')) $('#tkCloseBtn').onclick = () => updateTkStatus('closed');
  if ($('#tkReopenBtn')) $('#tkReopenBtn').onclick = () => updateTkStatus('open');
  if ($('#tkReviewBtn')) $('#tkReviewBtn').onclick = () => updateTkStatus('review');

  if ($('#tkDeleteBtn')) $('#tkDeleteBtn').onclick = async () => {
    if (confirm('تحذف التذكرة وروم الديسكورد؟') && await act('DELETE', '/api/tickets/' + selectedTicketId, null, 'toastDeleted')) {
      selectedTicketId = null;
      route();
    }
  };

  const logSearch = $('#tkLogsSearch');
  if (logSearch) {
    logSearch.oninput = () => {
      const q = logSearch.value.trim().toLowerCase();
      const visibleTickets = load('db_tickets');
      const logs = [];
      visibleTickets.forEach(tk => {
        (tk.logs || []).forEach(lg => {
          logs.push({ ticketId: tk.code, ticketSubject: tk.subject, recipient: tk.recipient, status: tk.status, ...lg });
        });
      });
      const filtered = logs.reverse().filter(lg =>
        !q ||
        lg.ticketId.toLowerCase().includes(q) ||
        lg.ticketSubject.toLowerCase().includes(q) ||
        lg.actor.toLowerCase().includes(q) ||
        t(lg.action).toLowerCase().includes(q) ||
        lg.recipient.toLowerCase().includes(q) ||
        (lg.note || '').toLowerCase().includes(q)
      );
      $('#tkLogsContainer').innerHTML = renderTicketLogsRows(filtered);
    };
  }
}
