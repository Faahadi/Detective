// ---------- محتوى الصفحة الرئيسية والقوانين (يتعدل من الموقع) ----------
const blocks = s => (s || '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
const card = (title, body) => `<div class="panel-card" style="margin-bottom:16px"><div class="panel-header"><h3>${title}</h3></div>${body || '<p class="tk-log-meta">ما فيه شي للحين</p>'}</div>`;
const posts = s => blocks(s).map(b => { const [h, ...rest] = b.split('\n'); return `<div style="margin-bottom:12px"><strong>${esc(h)}</strong><p style="white-space:pre-wrap;margin:4px 0">${esc(rest.join('\n'))}</p></div>`; }).join('');
// الأسطر اللي فيها Tab تصير جدول، والباقي عناوين
const tables = s => {
  let html = '', rows = [];
  const flush = () => { if (rows.length) html += `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">${rows.map((r, i) => `<tr style="border-bottom:1px solid var(--border-subtle)">${r.map(c => `<${i ? 'td' : 'th'} style="padding:8px">${esc(c)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table></div>`; rows = []; };
  (s || '').split('\n').forEach(l => { if (l.includes('\t')) rows.push(l.split('\t')); else if (l.trim()) { flush(); html += `<h3 style="margin:16px 0 8px">${esc(l)}</h3>`; } });
  flush();
  return html;
};
const streams = s => (s || '').split('\n').map(l => l.trim().split(/[\s:]+/)).filter(([p, n]) => /^(kick|twitch)$/i.test(p) && /^\w{2,30}$/.test(n || '')).map(([p, n]) => {
  const src = p.toLowerCase() === 'kick' ? `https://player.kick.com/${n}?autoplay=false&muted=true` : `https://player.twitch.tv/?channel=${n}&parent=${location.hostname}&autoplay=false&muted=true`;
  return `<div><iframe src="${src}" title="${n}" loading="lazy" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;border-radius:10px"></iframe><div class="tk-log-meta" dir="ltr">${n} • ${esc(p)}</div></div>`;
}).join('');
const EDIT_HINT = { news: 'الأخبار (كل خبر: العنوان بسطر وتحته النص، وبينها سطر فاضي)', faq: 'الأسئلة الشائعة (السؤال ثم الجواب)', team: 'الفريق (كل منصب واسمه، وبينها سطر فاضي)',
  events: 'التقويم (تاريخ وحدث)', streamers: 'البث (سطر لكل قناة: kick الاسم أو twitch الاسم)', radio: 'أكواد الراديو (الصق الجدول)', fines: 'المخالفات (الصق الجداول)' };

async function drawContent(keys) {
  const box = $('#ctBox');
  let d;
  try { d = await rpc('db_action', { tok: token, act: 'content.get' }); } catch (e) { toast(errText(e.message)); return; }
  if (!box || !d.content) return;
  const c = d.content;
  const view = {
    news: () => card('آخر الأخبار', posts(c.news)), faq: () => card('الأسئلة الشائعة', posts(c.faq)), team: () => card('الفريق', posts(c.team)),
    events: () => card('التقويم', posts(c.events)), streamers: () => card('البث المباشر', `<div class="cards-grid">${streams(c.streamers)}</div>`),
    radio: () => card('Radio Protocols', tables(c.radio)), fines: () => card('المخالفات والعقوبات', tables(c.fines))
  };
  box.innerHTML = keys.map(k => view[k]()).join('') + (d.canEdit ? `<details class="panel-card styled-form"><summary>تعديل المحتوى</summary>
    ${keys.map(k => `<div class="form-group"><label>${EDIT_HINT[k]}</label><textarea data-ct="${k}">${esc(c[k] || '')}</textarea><button type="button" class="btn btn-primary btn-xs" data-save="${k}">حفظ</button></div>`).join('')}</details>` : '');
  box.querySelectorAll('[data-save]').forEach(b => {
    b.onclick = async () => {
      try { await rpc('db_action', { tok: token, act: 'content.save', body: { key: b.dataset.save, text: box.querySelector(`[data-ct="${b.dataset.save}"]`).value } }); toast('تم'); drawContent(keys); }
      catch (e) { toast(errText(e.message)); }
    };
  });
}
const myTickets = () => card('آخر تذاكرك', load('db_tickets').slice(-4).reverse().map(t => `<a class="tk-log-row" href="#tickets"><span dir="ltr">${esc(t.code)}</span><span>${esc(t.subject)}</span></a>`).join(''));
const HOME_KEYS = ['news', 'events', 'streamers', 'team', 'faq'];
