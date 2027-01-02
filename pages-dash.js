// ---------- الرئيسية: لوحة زجاجية فوق خلفية كاملة ----------
const PINS = [[14, 46], [34, 62], [10, 74], [52, 76], [56, 48]]; // بعيد عن شعار المدينة
const dhCard = (title, body, cls = '') => `<section class="dh-glass ${cls}"><h3>${title}</h3>${body}</section>`;
const dhStat = (label, id, extra = '') => `<div class="dh-mini"><small>${label}</small><b id="${id}">—</b>${extra}</div>`;

function dashHomePage() {
  const m = me(), tickets = load('db_tickets');
  const open = tickets.filter(x => x.status !== 'closed').length;
  const msgs = tickets.flatMap(tk => (tk.messages || []).map(x => ({ ...x, code: tk.code }))).sort((a, b) => String(b.time).localeCompare(String(a.time))).slice(0, 3);
  return `
  <div class="dh">
    <div class="dh-top"><strong class="dh-brand"><i class="fa-solid fa-shield-halved"></i> Police</strong>
      <input type="search" id="dhSearch" placeholder="ابحث عن عسكري بالاسم أو الكول ساين" />
      <a class="dh-user" href="#dashboard">${avatar(m, 'dh-ava')}<span><b dir="auto">${esc(m.name)}</b><small dir="ltr">${esc(m.rank)}</small></span></a></div>

    <div class="dh-map">
      <div id="dhFound" class="dh-glass"></div>
      ${mySectors().map((s, i) => `<button type="button" class="dh-pin" data-sector="${s}" style="top:${PINS[i % 5][0]}%;right:${PINS[i % 5][1]}%"><i class="fa-solid ${SECTORS[s].icon}"></i> ${SECTORS[s].title}</button>`).join('')}
    </div>

    <aside class="dh-side">
      ${dhCard('نظرة عامة', `<div class="dh-grid">
        ${dhStat('العساكر', 'dhCount', '<div id="dhSpark"></div>')}
        ${dhStat('تذاكرك المفتوحة', 'dhOpen')}
        ${dhStat('مجموع النقاط', 'dhPoints')}
        ${dhStat('أصحاب الشهادات', 'dhCert', '<svg viewBox="0 0 100 56"><path class="dh-track" d="M10 50a40 40 0 0 1 80 0"/><path id="dhGauge" class="dh-arc" d="M10 50a40 40 0 0 1 80 0" pathLength="100" stroke-dasharray="0 100"/></svg>')}
      </div>`)}
      ${dhCard('إنجاز التذاكر', `<div class="dh-seg">${[1, 2, 3, 4].map(n => `<i class="${tickets.length && (tickets.length - open) / tickets.length >= n / 4 ? 'on' : ''}"></i>`).join('')}</div><small>${tickets.length - open} / ${tickets.length} مغلقة</small>`)}
      ${dhCard('آخر الرسائل', msgs.map(x => `<a class="dh-msg" href="#tickets"><span>${esc(initials(x.sender))}</span><div><b dir="auto">${esc(x.sender)}</b><small dir="auto">${esc(x.text.slice(0, 50))}</small></div></a>`).join('') || '<small>ما فيه رسائل</small>')}
    </aside>

    <div class="dh-bottom">
      ${dhCard('توزيع الشهادات', '<div id="dhDonut" class="dh-donut"></div>')}
      ${dhCard('أعلى النقاط', '<div id="dhBars" class="dh-bars"></div>')}
    </div>
  </div>
  <div id="ctBox"></div>`;
}

async function bindDashHome() {
  const open = load('db_tickets').filter(x => x.status !== 'closed').length;
  $('#dhOpen').textContent = open;
  const d = await rpc('db_action', { tok: token, act: 'academy.roster' }).catch(() => null);
  if (!$('#dhCount')) return;
  const list = d?.list || [], certs = d?.certs || [];
  const top = [...list].sort((a, b) => (b.points || 0) - (a.points || 0)).slice(0, 12);
  const max = Math.max(1, ...top.map(r => r.points || 0));
  const certified = list.filter(r => r.certs?.length).length, pct = list.length ? Math.round(certified / list.length * 100) : 0;
  countUp($('#dhCount'), list.length);
  countUp($('#dhPoints'), list.reduce((s, r) => s + (r.points || 0), 0));
  $('#dhCert').textContent = pct + '%';
  $('#dhGauge').setAttribute('stroke-dasharray', `${pct} 100`);
  if (top.length > 1) $('#dhSpark').innerHTML = `<svg viewBox="0 0 110 34" preserveAspectRatio="none"><polyline class="dh-arc" style="stroke-width:2" points="${top.slice().reverse().map((r, i) => `${i * 110 / (top.length - 1)},${32 - (r.points || 0) / max * 28}`).join(' ')}"/></svg>`;
  $('#dhBars').innerHTML = top.map(r => `<div title="${esc(r.name)}: ${r.points || 0}"><span><i style="height:${Math.max(6, (r.points || 0) / max * 100)}%"></i></span><small>${esc(r.bn)}</small></div>`).join('') || '<small>استورد جدول الشرطة</small>';
  const counts = certs.map(c => [c, list.filter(r => r.certs?.includes(c)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  $('#dhDonut').innerHTML = counts.length ? `<svg viewBox="0 0 120 120">${counts.map(([, n], i) => `<circle class="dh-track" cx="60" cy="60" r="${52 - i * 13}"/><circle class="dh-arc a${i}" cx="60" cy="60" r="${52 - i * 13}" pathLength="100" stroke-dasharray="${n / list.length * 100} 100" transform="rotate(-90 60 60)"/>`).join('')}</svg>
    <ul>${counts.map(([c, n]) => `<li><small>${c}</small><b>${Math.round(n / list.length * 100)}%</b></li>`).join('')}</ul>` : '<small>ما فيه شهادات مسجلة</small>';
  $('#dhSearch').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    $('#dhFound').innerHTML = q ? list.filter(r => `${r.name} ${r.bn}`.toLowerCase().includes(q)).slice(0, 5).map(r => `<p><b dir="ltr">${esc(r.bn)}</b> ${esc(r.name)} <small dir="ltr">${esc(r.rank)}</small></p>`).join('') || '<p>ما فيه نتيجة</p>' : '';
  };
}

const countUp = (el, to) => { el.textContent = to.toLocaleString('en-US'); };

// تبديل الثيم بأنميشن دائري من مكان الزر
document.addEventListener('click', e => {
  const b = e.target.closest('#themeSeg button');
  if (!b || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.stopImmediatePropagation();
  const r = b.getBoundingClientRect(), root = document.documentElement.style;
  root.setProperty('--tx', r.x + r.width / 2 + 'px');
  root.setProperty('--ty', r.y + r.height / 2 + 'px');
  document.startViewTransition(() => setTheme(b.dataset.themeSet));
}, true);
