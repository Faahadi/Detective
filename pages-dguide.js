// ---------- دليل قسم التحقيقات (النص محفوظ في السيرفر) ----------
const dguidePage = () => '<div class="panel-card" id="dgBox"><p>...</p></div>';
async function bindDguide() {
  const d = await rpc('db_action', { tok: token, act: 'detective.guide' }).catch(e => { toast(errText(e.message)); return null; });
  if (!$('#dgBox') || !d?.text) return;
  $('#dgBox').innerHTML = tables(d.text) + (d.canEdit ? `<details class="styled-form"><summary>تعديل البروتوكول</summary><textarea id="dgText" style="min-height:300px">${esc(d.text)}</textarea><button type="button" class="btn btn-primary" id="dgSave">حفظ</button></details>` : '');
  if ($('#dgSave')) $('#dgSave').onclick = async () => {
    try { await rpc('db_action', { tok: token, act: 'detective.saveGuide', body: { text: $('#dgText').value } }); toast('تم'); route(); } catch (e) { toast(errText(e.message)); }
  };
}

// ---------- صندوق القسم: طلب مكافأة مخبر ينفتح كتذكرة ----------
const fundsPage = () => '<h2 class="page-title">صندوق القسم</h2><div id="fdBox"></div>';
async function bindFunds() {
  const d = await rpc('db_action', { tok: token, act: 'detective.guide' }).catch(() => null), box = $('#fdBox');
  if (!box) return;
  const tiers = d?.tiers || [];
  box.innerHTML = `<div class="cards-grid">${tiers.map(x => `<div class="panel-card"><h3>${esc(x.title)}</h3><b dir="ltr">${esc(x.range)}</b><p>${esc(x.desc)}</p></div>`).join('')}</div>
    <form id="fdf" class="panel-card styled-form" style="margin-top:16px">
      <div class="form-group"><label>الدرجة</label><select name="tier">${tiers.map(x => `<option>${esc(x.title)}</option>`).join('')}</select></div>
      <div class="form-group"><label>ترسل إلى</label><select name="to">${(DB.recipients || []).map(r => `<option value="${esc(r.value)}">${esc(r.title)}</option>`).join('')}</select></div>
      <div class="form-group"><label>المبلغ</label><input type="number" name="amount" min="1" required></div>
      <div class="form-group"><label>تفاصيل المعلومة</label><textarea name="details" required></textarea></div>
      <button type="submit" class="btn btn-primary">طلب المبلغ</button></form>`;
  $('#fdf').onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const out = await act('POST', '/api/tickets', { to: f.to, subject: `صندوق القسم — ${f.tier} — $${f.amount}`, body: f.details }, 'toastTicketCreated');
    if (out) location.hash = '#tickets';
  };
}

// ---------- خريطة العصابات ----------
const gangApi = (op, body) => rpc('db_action', { tok: token, act: 'gang.' + op, body });
const gangsPage = () => '<h2 class="page-title">خريطة العصابات</h2><div id="gnBox"></div>';
let gangEdit = null, gangPhotos = [];
async function bindGangs() {
  const d = await gangApi('list').catch(() => null), box = $('#gnBox');
  if (!d || !box) return;
  const list = d.list || [], g = list.find(x => x.id === gangEdit) || {};
  gangPhotos = [...(g.photos || [])];
  const field = (k, label) => `<div class="form-group"><label>${label}</label><input type="text" name="${k}" value="${esc(g[k] || '')}" ${k === 'name' ? 'required' : ''}></div>`;
  box.innerHTML = [...new Set(list.map(x => x.category || 'بدون تصنيف'))].map(c => `<h3>${esc(c)}</h3><div style="display:grid;gap:12px">${list.filter(x => (x.category || 'بدون تصنيف') === c).map(x => `
      <div class="panel-card"><div class="panel-header"><h3 dir="auto">${esc(x.name)}</h3>${x.approved ? '' : '<span class="tag tag-amber">بانتظار الاعتماد</span>'}</div>
        ${gangTree(x)}<p class="tk-log-meta" style="white-space:pre-wrap">${esc(x.notes)}</p>
        ${(x.photos || []).map(s => `<img src="${esc(s)}" alt="" style="max-width:110px;margin:3px">`).join('')}
        <p class="tk-log-meta">رفعها: ${esc(x.ownerName)}</p>
        ${d.boss || !x.approved ? `<button type="button" class="btn btn-outline btn-xs" data-gedit="${x.id}">تعديل</button>` : ''}
        ${d.boss ? `${x.approved ? '' : `<button type="button" class="btn btn-primary btn-xs" data-gok="${x.id}">اعتماد</button>`}<button type="button" class="btn btn-danger btn-xs" data-gdel="${x.id}">حذف</button>` : ''}
      </div>`).join('')}</div>`).join('') +
    `<form id="gnf" class="panel-card styled-form" style="margin-top:16px"><h3>${g.id ? 'تعديل ملف' : 'إضافة عصابة'}</h3>
      <div class="form-row-2">${field('name', 'اسم العصابة')}${field('category', 'التصنيف')}</div>
      <div class="form-row-2">${field('gangBoss', 'الزعيم')}${field('coBoss', 'النائب')}</div>
      <div class="form-group"><label>الأعضاء (سطر لكل عضو: الاسم، الدور، البصمة، المركبة)</label><textarea name="members">${esc(g.members || '')}</textarea></div>
      <div class="form-group"><label>ملاحظات</label><textarea name="notes">${esc(g.notes || '')}</textarea></div>
      <div class="form-group"><label>صور (لين 6)</label>${imgHtml('g')}</div>
      <button type="submit" class="btn btn-primary">حفظ</button></form>`;
  imgField('g', gangPhotos);
  const run = async (op, body) => { try { await gangApi(op, body); gangEdit = null; toast('تم'); bindGangs(); } catch (e) { toast(errText(e.message)); } };
  $('#gnf').onsubmit = e => { e.preventDefault(); run('save', { ...Object.fromEntries(new FormData(e.target)), id: g.id, photos: gangPhotos }); };
  box.querySelectorAll('[data-gedit]').forEach(b => { b.onclick = () => { gangEdit = b.dataset.gedit; bindGangs().then(() => $('#gnf')?.scrollIntoView()); }; });
  box.querySelectorAll('[data-gok]').forEach(b => { b.onclick = () => run('approve', { id: b.dataset.gok }); });
  box.querySelectorAll('[data-gdel]').forEach(b => { b.onclick = () => { if (confirm('تحذف الملف؟')) run('delete', { id: b.dataset.gdel }); }; });
}

// شجرة العصابة: الزعيم ثم النائب ثم الأعضاء (كل سطر: الاسم، الدور، ...)
function gangTree(x) {
  const node = (icon, title, name, extra = '') => `<div class="gt-node"><small><i class="fa-solid ${icon}" aria-hidden="true"></i> ${title}</small><b dir="auto">${esc(name || '—')}</b>${extra ? `<small dir="auto">${esc(extra)}</small>` : ''}</div>`;
  const members = (x.members || '').split('\n').filter(l => l.trim()).map(l => l.split(/[,،]/).map(v => v.trim()));
  return `<div class="gt">${node('fa-crown', 'الزعيم', x.gangBoss)}<div class="gt-line"></div>${node('fa-user-shield', 'النائب', x.coBoss)}
    ${members.length ? `<div class="gt-line"></div><div class="gt-row">${members.map(([n, role, ...rest]) => node('fa-user', esc(role || 'عضو'), n, rest.join(' • '))).join('')}</div>` : ''}</div>`;
}
