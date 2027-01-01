// ---------- دليل قسم التحقيقات (النص محفوظ في السيرفر) ----------
const dguidePage = () => '<div class="panel-card" id="dgBox"><p>...</p></div>';
async function bindDguide() {
  const d = await rpc('db_action', { tok: token, act: 'detective.guide' }).catch(e => { toast(errText(e.message)); return null; });
  if ($('#dgBox') && d?.text) $('#dgBox').innerHTML = tables(d.text);
}
