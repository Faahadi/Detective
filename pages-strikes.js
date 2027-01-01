// ---------- الشؤون الداخلية: نظام السترايك ----------
const skApi = (op, body) => rpc('db_action', { tok: token, act: 'ia.' + op, body });
const strikesPage = () => '<h2 class="page-title">Strike Point System</h2><div id="skBox"></div>';
const skState = n => n >= 20 ? 'فصل من الخدمة' : n >= 15 ? 'تنزيل رتبة' : n >= 10 ? 'تحذير ثاني' : n >= 5 ? 'تحذير' : '';
async function bindStrikes() {
  const d = await skApi('list').catch(e => { toast(errText(e.message)); return null; }), box = $('#skBox');
  if (!d?.list || !box) return;
  box.innerHTML = `
    <form id="skf" class="panel-card styled-form"><div class="form-row-2">
      <input type="text" name="name" placeholder="اسم العسكري" required><input type="text" name="discordId" placeholder="Discord ID" required></div>
      <div class="form-row-2"><select name="band"><option value="1-2">بند 1-2</option><option value="3-4">بند 3-4</option><option value="5">البند الخامس</option></select>
      <input type="text" name="code" placeholder="رقم البند مثل 2-1"></div>
      <button type="submit" class="btn btn-primary">إعطاء سترايك</button></form>
    <div class="cards-grid" style="margin:16px 0">${d.list.sort((a, b) => b.total - a.total).map(c => `<div class="panel-card"><h3 dir="auto">${esc(c.name)}</h3>
      <b>${c.total} نقطة</b> ${skState(c.total) || c.strikes.some(x => x.dismiss) ? `<span class="tag tag-red">${c.strikes.some(x => x.dismiss) ? 'فصل' : skState(c.total)}</span>` : ''}
      ${c.strikes.slice(-5).map(x => `<p class="tk-log-meta">Strike ${x.number} • ${esc(x.code || x.band)} • ${x.points || 'فصل'} • ${esc(x.by)} • ${fmt(x.time)}</p>`).join('')}
      <button type="button" class="btn btn-outline btn-xs" data-sk="remove" data-id="${esc(c.discordId)}">إزالة نقطة</button>
      <button type="button" class="btn btn-danger btn-xs" data-sk="undo" data-id="${esc(c.discordId)}">تراجع عن آخر سترايك</button></div>`).join('') || '<p>ما فيه سترايكات</p>'}</div>
    <details class="panel-card"><summary>نظام السترايك كامل</summary>${tables(d.text)}</details>`;
  const run = async (op, body) => { try { await skApi(op, body); toast('تم'); bindStrikes(); } catch (e) { toast(errText(e.message)); } };
  $('#skf').onsubmit = e => { e.preventDefault(); run('add', Object.fromEntries(new FormData(e.target))); };
  box.querySelectorAll('[data-sk]').forEach(b => { b.onclick = () => { if (confirm('متأكد؟')) run(b.dataset.sk, { discordId: b.dataset.id }); }; });
}
