// ---------- الإجازات ----------
const leaveApi = (op, body) => rpc('db_action', { tok: token, act: 'leave.' + op, body });
const LEAVE_STATUS = { pending: ['tag-amber', 'بانتظار الرد'], approved: ['tag-green', 'مقبولة'], rejected: ['tag-red', 'مرفوضة'] };
// الشؤون: قبول ورفض بس. LSPD: تقديم وطلباتك بس
const inAffairs = () => currentSector() === 'ia';
function leavePage() {
  return `
  <div class="page-header"><div><h2 class="page-title">${inAffairs() ? 'طلبات الإجازات' : 'تقديم إجازة'}</h2></div></div>
  ${inAffairs() ? '' : `<div class="panel-card" style="margin-bottom:16px"><form id="lvf" class="styled-form">
    <div class="form-row-2">
      <div class="form-group"><label>من تاريخ</label><input type="date" name="start" required></div>
      <div class="form-group"><label>إلى تاريخ</label><input type="date" name="end" required></div>
    </div>
    <div class="form-group"><label>السبب</label><textarea name="reason" required></textarea></div>
    <div class="form-actions"><button type="submit" class="btn btn-primary">تقديم إجازة</button></div>
  </form></div>`}
  <div id="lvList"></div>`;
}
async function drawLeaves() {
  let out;
  try { out = await leaveApi('list'); } catch (e) { toast(errText(e.message)); return; }
  const box = $('#lvList');
  if (!box) return;
  const list = (out.list || []).filter(l => inAffairs() || l.owner === me().username);
  box.innerHTML = list.map(l => `
    <div class="panel-card" style="margin-bottom:10px">
      <div class="panel-header"><h3 dir="auto">${esc(l.name)}</h3><span class="tag ${LEAVE_STATUS[l.status][0]}">${LEAVE_STATUS[l.status][1]}${l.ended ? ' • انتهت' : ''}</span></div>
      <p><span dir="ltr">${esc(l.start)} → ${esc(l.end)}</span> • ${esc(l.reason)}</p>
      ${l.reviewedBy ? `<p class="tk-log-meta">${esc(l.reviewedBy)}${l.note ? ' — ' + esc(l.note) : ''}</p>` : ''}
      ${inAffairs() && l.canReview ? `<input type="text" data-note="${l.id}" placeholder="السبب (إجباري للرفض)" style="width:100%;margin:6px 0"><div class="form-actions">
        <button type="button" class="btn btn-primary btn-xs" data-lv="${l.id}" data-dec="approved">قبول</button>
        <button type="button" class="btn btn-danger btn-xs" data-lv="${l.id}" data-dec="rejected">رفض</button></div>` : ''}
    </div>`).join('') || '<div class="empty-state"><span>ما فيه إجازات</span></div>';
  box.querySelectorAll('[data-lv]').forEach(b => {
    b.onclick = async () => {
      const note = box.querySelector(`[data-note="${b.dataset.lv}"]`).value.trim();
      if (b.dataset.dec === 'rejected' && !note) return toast('اكتب سبب الرفض');
      b.disabled = true;
      try {
        const r = await leaveApi('review', { id: b.dataset.lv, decision: b.dataset.dec, note });
        toast(r.botError ? 'انحفظ، لكن ما وصل للديسكورد: ' + r.botError.split('|').pop() : 'تم');
      } catch (e) { toast(errText(e.message)); }
      drawLeaves();
    };
  });
}
function bindLeave() {
  if ($('#lvf')) $('#lvf').onsubmit = async e => {
    e.preventDefault();
    const form = e.target;
    try {
      const r = await leaveApi('request', Object.fromEntries(new FormData(form)));
      form.reset();
      toast(r.botError ? 'انحفظ، لكن ما وصل للديسكورد: ' + r.botError.split('|').pop() : 'انرسل طلبك');
      drawLeaves();
    }
    catch (err) { toast(errText(err.message)); }
  };
  drawLeaves();
}
