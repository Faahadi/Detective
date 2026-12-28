// ---------- التقارير (كل محقق يرى تقاريره فقط، والإدارة ترى الكل) ----------
function reports() {
  statusFilter = '';
  const R = load('reports').filter(r => r.owner === me().id || can('viewAll')).reverse();
  return `
  <div class="page-header">
    <div>
      <div class="breadcrumbs">
        <a class="crumb-link" href="#home">${t('navHome')}</a>
        <span>/</span>
        <span>${t('navReports')}</span>
      </div>
      <h2 class="page-title">${can('viewAll') ? t('reportsTitle') : t('myReportsTitle')}</h2>
    </div>
    <div class="header-actions">
      <select id="statusSelect" class="compact-input status-select">
        <option value="">${t('allStatuses')}</option>
        ${Object.keys(STATUS).map(s => `<option value="${s}">${statusName(s)}</option>`).join('')}
      </select>
      <input type="search" id="reportSearchInput" class="compact-input search-bar" placeholder="${t('searchReportsPh')}" />
      <a class="btn btn-primary btn-sm" href="#new">
        <i class="fa-solid fa-plus" aria-hidden="true"></i>
        <span>${t('newReportBtn')}</span>
      </a>
    </div>
  </div>
  ${load('reports').some(r => r.canReview && r.review === 'pending') ? `
  <div class="panel-card" style="margin-bottom:16px">
    <div class="panel-header"><h3>بانتظار تحققك</h3></div>
    <div class="tk-log-list">${load('reports').filter(r => r.canReview && r.review === 'pending').map(r => `
      <a class="tk-log-row" href="#view/${esc(r.id)}"><span><strong dir="ltr">${esc(r.no)}</strong> — ${esc(r.type)}</span><span class="tk-log-meta">${esc(r.ownerName)}</span></a>`).join('')}</div>
  </div>` : ''}
  <div class="panel-card">
    <div id="reportsListWrap">
      ${R.length
        ? `<div class="cards-grid">${R.map(r => reportCard(r)).join('')}</div>`
        : `<div class="empty-state"><i class="fa-solid fa-file-lines" aria-hidden="true"></i><span>${t('noReports')}</span></div>`}
    </div>
  </div>`;
}
function bindReportsSearch() {
  const inp = $('#reportSearchInput');
  if (!inp) return;
  const draw = () => {
    const R = filteredReports();
    $('#reportsListWrap').innerHTML = R.length
      ? `<div class="cards-grid">${R.map(r => reportCard(r)).join('')}</div>`
      : `<div class="empty-state"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span>${t('noReports')}</span></div>`;
    bindDeleteButtons();
  };
  inp.oninput = draw;
  $('#statusSelect').onchange = e => { statusFilter = e.target.value; draw(); };
}

const STATUS = { open: 'caseStatusOpen', referred: 'caseStatusReferred', closed: 'caseStatusClosed' };
const statusName = s => t(STATUS[s] || STATUS.open);
let statusFilter = '';

// مسودة التقرير الجديد محفوظة في جهازك لين تضغط حفظ
const draftKey = () => 'db_draft_' + me().id;
function readDraft() { try { return JSON.parse(localStorage.getItem(draftKey())) || {}; } catch { return {}; } }
const clearDraft = () => { try { localStorage.removeItem(draftKey()); } catch {} };

function filteredReports() {
  const q = ($('#reportSearchInput')?.value || '').trim().toLowerCase();
  return load('reports').filter(r => r.owner === me().id || can('viewAll')).reverse().filter(r =>
    (!statusFilter || (r.status || 'open') === statusFilter) &&
    (!q || [r.no, r.type, r.investigator, r.details, r.people, r.result].some(v => String(v || '').toLowerCase().includes(q))));
}

let draft, editing, creatingFeatured = false;
function reportForm(id, featuredFlag = false) {
  editing = id ? load('reports').find(r => r.id === id) : null;
  creatingFeatured = !editing && featuredFlag && can('publish');
  const r = editing || readDraft();
  draft = { detailsImgs: [...(r.detailsImgs || [])], resultImgs: [...(r.resultImgs || [])] };
  return `
  <div class="page-header">
    <div>
      <div class="breadcrumbs">
        <a class="crumb-link" href="#home">${t('navHome')}</a>
        <span>/</span>
        <a class="crumb-link" href="#reports">${t('navReports')}</a>
        <span>/</span>
        <span>${editing ? t('editReport') : t('newReport')}</span>
      </div>
      <h2 class="page-title">${editing ? t('editReport') : t('newReport')}</h2>
    </div>
  </div>
  <div class="panel-card">
    <form id="rf" class="styled-form">
      <div class="form-row-2">
        <div class="form-group">
          <label>${t('investigator')}</label>
          <input type="text" name="investigator" required value="${esc(r.investigator ?? me().name)}" />
        </div>
        <div class="form-group">
          <label>${t('reportType')}</label>
          <input type="text" name="type" required value="${esc(r.type)}" placeholder="${t('reportTypePh')}" />
        </div>
      </div>
      <div class="form-row-2">
        <div class="form-group">
          <label>${t('relatedPeople')}</label>
          <input type="text" name="people" value="${esc(r.people)}" />
        </div>
        <div class="form-group">
          <label>${t('caseStatus')}</label>
          <select name="status">
            ${Object.keys(STATUS).map(s => `<option value="${s}" ${s === (r.status || 'open') ? 'selected' : ''}>${statusName(s)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>${t('details')}</label>
        <textarea name="details" required>${esc(r.details)}</textarea>
      </div>
      <div class="form-group">
        <label>${t('detailsImgs')}</label>
        ${imgHtml('d')}
      </div>
      <div class="form-group">
        <label>${t('result')}</label>
        <textarea name="result" required>${esc(r.result)}</textarea>
      </div>
      <div class="form-group">
        <label>${t('resultImgs')}</label>
        ${imgHtml('r')}
      </div>
      <div class="form-actions">
        <button type="submit" class="btn btn-primary">
          <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
          <span>${t('saveReport')}</span>
        </button>
        <a class="btn btn-outline" href="#reports">${t('cancel')}</a>
      </div>
    </form>
  </div>`;
}
function bindReport() {
  imgField('d', draft.detailsImgs);
  imgField('r', draft.resultImgs);
  if (!editing) $('#rf').oninput = e => {
    const { investigator, type, people, status, details, result } = Object.fromEntries(new FormData(e.currentTarget));
    try { localStorage.setItem(draftKey(), JSON.stringify({ investigator, type, people, status, details, result })); } catch {}
  };
  $('#rf').onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    btn.disabled = true;
    const body = { ...Object.fromEntries(new FormData(e.target)), ...draft, featured: creatingFeatured };
    const out = editing
      ? await act('PUT', `/api/reports/${editing.id}`, body)
      : await act('POST', '/api/reports', body);
    btn.disabled = false;
    if (out) {
      if (!editing) { clearDraft(); await sendReportPdf(out.id); }
      location.hash = '#view/' + out.id;
    }
  };
}

// ---------- إرسال التقرير PDF لروم الديسكورد ----------
const loadScript = src => new Promise((res, rej) => {
  if (document.querySelector(`script[src="${src}"]`)) return res();
  const s = document.createElement('script');
  s.src = src;
  s.onload = res;
  s.onerror = () => { s.remove(); rej(new Error('script')); };
  document.head.appendChild(s);
});

// نصور التقرير مثل ما يظهر في الموقع (عشان العربي يطلع صح) ونقسمه صفحات A4
async function reportPdf(r) {
  await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
  await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;';
  box.innerHTML = docHtml(r);
  box.querySelectorAll('*').forEach(el => { el.style.letterSpacing = 'normal'; });
  document.body.appendChild(box);
  try {
    await document.fonts.ready;
    await Promise.all([...box.querySelectorAll('img')].map(im => im.decode().catch(() => {})));
    const canvas = await html2canvas(box.firstElementChild, { scale: 1.5, backgroundColor: '#ffffff' });
    const pdf = new jspdf.jsPDF({ unit: 'pt', format: 'a4' });
    const width = pdf.internal.pageSize.getWidth();
    const pageHeight = Math.floor(canvas.width * pdf.internal.pageSize.getHeight() / width);
    for (let y = 0; y < canvas.height - 60; y += pageHeight) {
      const page = document.createElement('canvas');
      page.width = canvas.width;
      page.height = Math.min(pageHeight, canvas.height - y);
      page.getContext('2d').drawImage(canvas, 0, -y);
      if (y) pdf.addPage();
      pdf.addImage(page.toDataURL('image/jpeg', 0.82), 'JPEG', 0, 0, width, page.height * width / page.width);
    }
    return pdf.output('datauristring').split(',')[1];
  } finally {
    box.remove();
  }
}

async function sendReportPdf(id) {
  const r = load('reports').find(x => x.id === id);
  if (!r) return;
  let pdf = '';
  try { pdf = await reportPdf(r); } catch (e) { console.error('PDF', e); toast('تعذر عمل الـ PDF، بينرسل التقرير نص'); }
  await act('POST', `/api/reports/${id}/send`, { pdf }, null);
}

// ---------- عرض التقرير وتصدير PDF ----------
// ختم باسم اللي رفع القضية، وتحته نتيجة التحقق
const reviewText = r => r.review === 'approved' ? `معتمد: ${r.reviewedBy}` : r.review === 'rejected' ? `مرفوض: ${r.reviewedBy}` : 'بانتظار التحقق';
function stampHtml(r) {
  const name = r.ownerName || DB.members.find(x => x.id === r.owner)?.name || r.owner || r.investigator;
  return `<div style="display:flex;justify-content:flex-end;margin:12px 0">
    <div style="width:190px;height:190px;border-radius:50%;border:5px double #1f3a8a;color:#1f3a8a;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;transform:rotate(-8deg);padding:12px;box-sizing:border-box;line-height:1.6">
      <small style="font-weight:700">مكتب التحقيقات • LSPD</small>
      <span style="font-size:.75rem">رفع القضية</span>
      <strong style="font-size:1.15rem">${esc(name)}</strong>
      ${r.rank ? `<span dir="ltr" style="font-size:.7rem">${esc(r.rank)}</span>` : ''}
      ${r.review ? `<span style="font-size:.72rem;font-weight:700">${esc(reviewText(r))}</span>` : ''}
    </div>
  </div>`;
}

async function reviewReport(id, decision) {
  const note = decision === 'rejected' ? prompt('سبب الرفض') : '';
  if (note === null) return;
  if (await act('POST', `/api/reports/${id}/review`, { decision, note })) route();
}

function docHtml(r) {
  const people = (r.people || '').split(/[,،]/).map(s => s.trim()).filter(Boolean);
  const imgs = a => a?.length ? `<div class="imgs">${a.map(s => `<img src="${esc(s)}" alt="">`).join('')}</div>` : '';
  return `<div class="doc">
    <div class="doc-head">
      <img src="${LOGO}" alt="Detective Bureau" />
      <div class="doc-head-center">
        <h1>${t('docTitle')}</h1>
        <div class="doc-sub">${t('docSub')}</div>
        ${r.no ? `<div class="doc-no" dir="ltr">${esc(r.no)}</div>` : ''}
      </div>
      <img src="${LOGO}" alt="LSPD" />
    </div>
    <div class="meta">
      <div class="box"><h4>${t('investigator')}</h4><div style="font-size:1.5rem">${fancy(r.investigator)}</div></div>
      <div class="box"><h4>${t('reportType')}</h4><p>${esc(r.type)}</p></div>
      ${people.length ? `<div class="box"><h4>${t('relatedPeopleShort')}</h4><div style="font-size:1.3rem">${people.map(fancy).join(' ، ')}</div></div>` : ''}
      <div class="box"><h4>${t('date')}</h4><p>${fmt(r.date)}</p></div>
      <div class="box"><h4>${t('caseStatus')}</h4><p>${statusName(r.status)}</p></div>
      ${r.rank ? `<div class="box"><h4>${t('hierarchyRank')}</h4><p dir="ltr">${esc(r.rank)}</p></div>` : ''}
    </div>
    <div class="box"><h4>${t('details')}</h4><p>${esc(r.details)}</p>${imgs(r.detailsImgs)}</div>
    <div class="box"><h4>${t('result')}</h4><p>${esc(r.result)}</p>${imgs(r.resultImgs)}</div>
    ${stampHtml(r)}
    <div class="sign">
      <div class="sig fancy" style="font-size:2.4rem">${esc(r.investigator)}</div>
      <small>${t('signature')}</small>
      <img class="lg" src="${LOGO}" alt="Detective Bureau" />
    </div>
  </div>`;
}
function view(id) {
  const r = load('reports').find(x => x.id === id);
  if (!r) return `<div class="empty-state"><i class="fa-solid fa-file-circle-xmark" aria-hidden="true"></i><span>${t('reportNotFound')}</span></div>`;
  window._cur = r;
  return `
  <div class="page-header noprint">
    <div>
      <div class="breadcrumbs">
        <a class="crumb-link" href="#home">${t('navHome')}</a>
        <span>/</span>
        <span>${t('docTitle')}</span>
      </div>
      <h2 class="page-title">${esc(r.type)}</h2>
    </div>
    <div class="header-actions">
      ${r.review ? `<span class="tag ${r.review === 'approved' ? 'tag-green' : r.review === 'rejected' ? 'tag-red' : 'tag-amber'}">${esc(reviewText(r))}</span>` : ''}
      ${r.canReview && r.review !== 'approved' ? `<button type="button" class="btn btn-primary btn-sm" onclick="reviewReport('${esc(r.id)}','approved')">اعتماد</button>` : ''}
      ${r.canReview && r.review !== 'rejected' ? `<button type="button" class="btn btn-danger btn-sm" onclick="reviewReport('${esc(r.id)}','rejected')">رفض</button>` : ''}
      <button type="button" class="btn btn-primary btn-sm" onclick="exportPdf()">
        <i class="fa-solid fa-file-pdf" aria-hidden="true"></i>
        <span>${t('exportPdf')}</span>
      </button>
      ${canEdit(r) ? `<a class="btn btn-outline btn-sm" href="#edit/${r.id}"><i class="fa-solid fa-pen" aria-hidden="true"></i> ${t('edit')}</a>` : ''}
      <a class="btn btn-outline btn-sm" href="#home">${t('back')}</a>
    </div>
  </div>
  ${r.reviewNote && r.review === 'rejected' ? `<div class="panel-card noprint" style="margin-bottom:12px">سبب الرفض: ${esc(r.reviewNote)}</div>` : ''}
  ${docHtml(r)}`;
}
function exportPdf() {
  $('#printArea').innerHTML = docHtml(window._cur);
  const old = document.title;
  document.title = window._cur.no || 'report-' + window._cur.type;
  setTimeout(() => {
    window.print();
    document.title = old;
  }, 200);
}
