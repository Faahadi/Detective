// ---------- الاختبار، تحديات الكاديت، جدول الشرطة ----------
const acApi = (op, body) => rpc('db_action', { tok: token, act: 'academy.' + op, body });
const acRun = async (op, body, then) => { try { await acApi(op, body); toast('تم'); then(); } catch (e) { toast(errText(e.message)); } };
const acShell = title => `<div class="page-header"><div><h2 class="page-title">${title}</h2></div></div><div id="acBox"></div>`;
const examPage = () => acShell('اختبار المتقدم');
const cadetPage = () => acShell('Cadet Challenge');
const rosterPage = () => acShell('جدول الشرطة');

async function bindExam() {
  const d = await acApi('exam').catch(() => null), box = $('#acBox');
  if (!d || !box) return;
  const lines = String(d.text || '').split('\n').filter(x => x.trim()).map(x => ({ x, max: Number(x.match(/\((0\.5|1|2)\)/)?.[1] || 0) }));
  const total = lines.reduce((s, l) => s + l.max, 0);
  box.innerHTML = `
    <form id="exf" class="panel-card styled-form">
      <div class="form-group"><label>اسم المتقدم</label><input type="text" name="name" required></div>
      ${lines.map(l => l.max ? `<label class="tk-log-row"><span>${esc(l.x)}</span>
        <select class="exs" style="width:80px">${[0, l.max / 2, l.max].map(v => `<option>${v}</option>`).join('')}</select></label>`
        : `<p class="tk-log-meta">${esc(l.x)}</p>`).join('') || '<p>الصق الأسئلة تحت واحفظها أول</p>'}
      <h3>المجموع: <span id="exSum">0</span> / ${total}</h3>
      <button type="submit" class="btn btn-primary">حفظ النتيجة</button>
    </form>
    <div class="panel-card"><h3>النتائج</h3>${(d.results || []).map(r => `<div class="tk-log-row"><span>${esc(r.name)} — ${r.score}/${r.total}</span><span class="tk-log-meta">${esc(r.by)} • ${fmt(r.time)}</span></div>`).join('')}</div>
    <details class="panel-card styled-form"><summary>تعديل الأسئلة (سطر لكل سؤال، والدرجة بين قوسين مثل (1) )</summary>
      <textarea id="exText" style="min-height:260px">${esc(d.text)}</textarea>
      <button type="button" class="btn btn-outline" id="exSave">حفظ الأسئلة</button></details>`;
  const sum = () => [...box.querySelectorAll('.exs')].reduce((s, e) => s + Number(e.value), 0);
  box.querySelectorAll('.exs').forEach(e => { e.onchange = () => { $('#exSum').textContent = sum(); }; });
  $('#exf').onsubmit = e => { e.preventDefault(); acRun('grade', { name: e.target.elements.name.value, score: sum(), total }, route); };
  $('#exSave').onclick = () => acRun('saveExam', { text: $('#exText').value }, route);
}

const GOALS = [['hours', 'ساعات الأسبوع', 15], ['mdt', 'تقارير MDT (الدليل صورة في التكت)', 5], ['dispatch', 'نيابة الدسباتش', 2], ['negotiation', 'تفاوض بحالة', 1]];
async function bindCadet() {
  const d = await acApi('cadets').catch(() => null), box = $('#acBox');
  if (!d || !box) return;
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const card = c => `<div class="panel-card" data-cadet="${esc(c.discordId)}"><h3>${esc(c.name || c.discordId)}</h3>
    ${GOALS.map(([k, label, goal]) => `<div class="tk-log-row"><span>${label}</span><span>${d.staff ? `<input type="number" min="0" data-field="${k}" value="${c[k]}" style="width:70px">` : c[k]} / ${goal}</span></div>`).join('')}
    <div class="tk-log-row"><span>تقييم المدربين</span><span>${c.evals.filter(e => e.date >= weekAgo).length} / 3</span></div>
    ${c.evals.map(e => `<p class="tk-log-meta">${esc(e.date)} • ${esc(e.by)} ${esc(e.note)}</p>`).join('')}
    ${d.staff ? '<button type="button" class="btn btn-primary btn-xs" data-eval>إضافة تقييم اليوم</button> <button type="button" class="btn btn-outline btn-xs" data-tk>تكت مع المتدرب</button>' : ''}</div>`;
  box.innerHTML = `<p><a class="btn btn-outline btn-sm" href="#tickets">فتح تكت للتحديات</a></p>
    ${d.staff ? `<form id="cdf" class="panel-card styled-form"><div class="form-row-2"><input type="text" name="name" placeholder="اسم الكاديت" required><input type="text" name="discordId" placeholder="Discord ID" required></div><button class="btn btn-primary btn-sm">إضافة كاديت</button></form>` : ''}
    <div class="cards-grid">${(d.list || []).map(card).join('') || '<p>ما فيه بيانات للحين</p>'}</div>`;
  if ($('#cdf')) $('#cdf').onsubmit = e => { e.preventDefault(); acRun('mark', Object.fromEntries(new FormData(e.target)), route); };
  box.querySelectorAll('[data-cadet]').forEach(el => {
    const discordId = el.dataset.cadet;
    el.querySelectorAll('[data-field]').forEach(i => { i.onchange = () => acRun('mark', { discordId, field: i.dataset.field, value: i.value }, () => {}); });
    const tk = el.querySelector('[data-tk]');
    if (tk) tk.onclick = async () => {
      const to = (DB.recipients || []).find(r => r.title === 'Academy Commander') || DB.recipients?.[0];
      tk.disabled = true;
      const out = await act('POST', '/api/tickets', { to: to?.value, subject: 'Cadet Challenge — ' + el.querySelector('h3').textContent,
        body: 'تكت التدريب: التفاوض وإثباتات تقارير MDT.', member: discordId }, 'toastTicketCreated');
      if (out) location.hash = '#tickets';
    };
    const b = el.querySelector('[data-eval]');
    if (b) b.onclick = () => { const note = prompt('ملاحظة التقييم'); if (note !== null) acRun('mark', { discordId, field: 'eval', note }, route); };
  });
}

// يقرأ الجدول المنسوخ من الشيت
const parseRoster = text => text.split(/^(?=(?:[TPCU]-\d+|\d{3})\t)/m).map(chunk => {
  const [bn, name, rank, , admin] = chunk.split('\n')[0].split('\t').map(s => s.trim());
  return name ? { bn, name, rank, admin, points: Number(chunk.split('\n')[1]?.split('\t')[1]?.replace(/,/g, '')) || 0, vp: 0, discordId: chunk.match(/\b\d{15,22}\b/)?.[0] || '', certs: [] } : null;
}).filter(Boolean);

let rosterEdit = false;
async function bindRoster() {
  const d = await acApi('roster').catch(() => null), box = $('#acBox');
  if (!d || !box) return;
  // الـ Commissioner أول، وبعده حسب الكول ساين، وداخل الرتبة حسب النقاط
  const order = r => /^commissioner/i.test(r.rank) ? 0 : ({ T: 1, P: 2, C: 3, U: 4 }[r.bn?.[0]] || 5);
  d.list.sort((x, y) => order(x) - order(y) || String(x.bn).localeCompare(String(y.bn), 'en', { numeric: true }));
  const groups = [...new Set(d.list.map(r => r.rank))];
  const edit = d.boss && rosterEdit;
  const chip = 'display:inline-block;border:1px solid var(--border-subtle);border-radius:6px;padding:2px 8px;margin:2px;font-size:.8rem';
  const officer = r => r.discord
    ? `<a href="https://discord.com/users/${esc(r.discordId)}" target="_blank" rel="noopener" style="display:flex;gap:8px;align-items:center;color:inherit;text-decoration:none">
        ${r.discord.avatar ? `<img src="${esc(r.discord.avatar)}" alt="" style="width:28px;height:28px;border-radius:50%">` : ''}<strong>${esc(r.discord.username)}</strong></a>`
    : '<span class="tk-log-meta">—</span>';
  const num = (r, k) => edit ? `<input type="number" data-i="${d.list.indexOf(r)}" data-k="${k}" value="${r[k] || 0}" style="width:70px">` : (r[k] || 0).toLocaleString('en-US');
  const wings = r => edit
    ? d.certs.map(c => `<label style="${chip}"><input type="checkbox" data-i="${d.list.indexOf(r)}" value="${c}" ${r.certs.includes(c) ? 'checked' : ''}> ${c}</label>`).join('')
    : r.certs.map(c => `<span style="${chip}">${c}</span>`).join('') || '—';
  box.innerHTML = `
    <div class="panel-card" style="overflow-x:auto" dir="ltr">
      <div class="panel-header"><h3>LOS SANTOS POLICE DEPARTMENT</h3><span class="panel-tag">Total: ${d.list.length}</span></div>
      <table style="width:100%;text-align:left;white-space:nowrap;border-collapse:collapse">
        <tr class="tk-log-meta">${['CALLSIGN', 'OFFICER', 'DEPARTMENT', 'POINTS', 'VP', 'WINGS', 'CHARACTER'].map(h => `<th style="padding:10px">${h}</th>`).join('')}</tr>
        ${groups.map(g => {
          const list = d.list.filter(r => r.rank === g).sort((x, y) => (y.points || 0) - (x.points || 0));
          return `<tr style="background:rgba(127,127,127,.12)"><th colspan="7" style="padding:10px;text-align:center">${esc(g).toUpperCase()} <span class="tk-log-meta">· ${list.length} listed</span></th></tr>
            ${list.map(r => `<tr style="border-bottom:1px solid var(--border-subtle)">${[
              `<span style="${chip};font-weight:700">${esc(r.bn)}</span>`, officer(r), esc(r.admin || '—'),
              `<span style="color:#ff6b35">${num(r, 'points')}</span>`, num(r, 'vp'), wings(r), esc(r.name)
            ].map(c => `<td style="padding:8px 10px">${c}</td>`).join('')}</tr>`).join('')}`;
        }).join('')}
      </table>
    </div>
    ${d.boss ? `<p><button type="button" class="btn btn-outline btn-sm" id="rsEdit">${edit ? 'إنهاء التعديل' : 'تعديل النقاط والشهادات'}</button></p>
    <details class="panel-card styled-form"><summary>استيراد الجدول (الصقه هنا، ويستبدل الموجود)</summary><textarea id="rsText"></textarea><button type="button" class="btn btn-primary btn-sm" id="rsSave">استيراد</button></details>` : ''}`;
  if ($('#rsEdit')) $('#rsEdit').onclick = () => { rosterEdit = !rosterEdit; bindRoster(); };
  box.querySelectorAll('td input').forEach(i => {
    i.onchange = () => {
      const r = d.list[i.dataset.i];
      if (i.dataset.k) r[i.dataset.k] = Number(i.value) || 0;
      else r.certs = i.checked ? [...r.certs, i.value] : r.certs.filter(c => c !== i.value);
      acRun('saveRoster', { list: d.list }, () => {});
    };
  });
  if ($('#rsSave')) $('#rsSave').onclick = () => {
    const list = parseRoster($('#rsText').value);
    if (!list.length) return toast('ما قدرت أقرأ الجدول');
    list.forEach(r => { r.certs = d.list.find(o => o.bn === r.bn)?.certs || []; });
    acRun('saveRoster', { list }, route);
  };
}
