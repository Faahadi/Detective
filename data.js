// =====================================================================
// data.js — كل بيانات ومنطق مكتب التحقيقات في ملف واحد — By Fahad
// =====================================================================

// الملف مغلق داخل دالة عشان أسماءه ما تتعارض مع باقي الموقع
const { rpc, sha, discordUrl } = (() => {

// حسابك (صاحب الموقع). كلمة المرور محفوظة مشفرة، وطريقة تغييرها في README
const OWNER = {
  u: 'EHS',
  name: 'EHS',
  h: '2f454e22f8b18a8eb9b9e39e09c9df3271fb546fc7aa32ec321a11f9d0f2a65f'
};

// مكان حفظ البيانات (نفس Supabase السابق، عشان تشوفها من أي جهاز)
const SUPABASE_URL = 'https://yqnwfcctfrtqvmwjpaqs.supabase.co';
const SUPABASE_KEY = 'sb_publishable_gcnzFLJSzQRrH5QbOoeRSw_1xzaDd9F';

// الدخول بالديسكورد (ما يحتاج Client Secret)
const DISCORD = { clientId: '1474106609516150857', guildId: '1504933039719973075' };
const discordUrl = (redirect, state) => 'https://discord.com/oauth2/authorize?' + new URLSearchParams({
  client_id: DISCORD.clientId, response_type: 'token', redirect_uri: redirect,
  scope: 'identify guilds.members.read', state
});

// الرتب من الأعلى للأدنى (roleId = رتبة الديسكورد للربط لاحقاً)
const RANKS = [
  { level: 6, title: 'Chief of Police', tier: 'tier-chief', roleId: '1511434020871864572' },
  { level: 5, title: 'Deputy Chief of Police', tier: 'tier-chief', roleId: '1527401094123356370' },
  { level: 4, title: 'Head Of Command', tier: 'tier-director', roleId: '1517786516733165568' },
  { level: 3, title: 'Detective Commander', tier: 'tier-director', roleId: '1518588267967283230' },
  { level: 2, title: 'Detective Supervisor', tier: 'tier-supervisor', roleId: '1518588351978934443' },
  { level: 1, title: 'Detective', tier: 'tier-detective', roleId: '1518588361529360494' }
];
const PERMS = ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'];

// الحسابات الأساسية (تتعدل بعدين من صفحة الإدارة)
const STARTERS = [
  { u: 'E.Brown', name: 'E. Brown', level: 6, discordId: '820300559340011540', perms: ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'],
    h: 'b4304194efe0a1176f5104ac64a3f7340e3dfd8ce332a5b5585654104ffb2efe' },
  { u: 'Y.Abdullah', name: 'Y. Abdullah', level: 5, discordId: '974211976534323210', perms: ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'],
    h: '9e7886d47e977f575d0fa845d3eec4d5411435c892a7a537ebba13d515b8a7d6' },
  { u: 'V.Brown', name: 'V. Brown', level: 4, discordId: '1273040750342574134', perms: ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'],
    h: '83243afd2a630b62938b68dc8d02a04ac36391da2c14a186a416f2f512759dfc' },
  { u: 'Matt.Smith', name: 'Matt Smith', level: 3, discordId: '1175798391586967622', perms: ['viewAll', 'assignCases', 'editAll', 'publish', 'logs'],
    h: '02d718d49797938e3e660bb32a1e4448b82cfaababe8aea7bcee9de488c020ac' }
].map(a => ({ ...a, active: true }));

// ---------- التخزين ----------
const KEYS = { accounts: 'hs2_accounts', cases: 'hs2_cases', tickets: 'hs2_tickets', audit: 'hs2_audit' };

async function store(query, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/portal_store${query}`, {
    ...options,
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...options.headers },
    cache: 'no-store'
  }).catch(() => null);
  if (!res) throw new Error('errServer|Supabase: no connection');
  if (!res.ok) {
    const info = await res.json().catch(() => ({}));
    throw new Error(`errServer|Supabase ${res.status}: ${String(info.message || '').slice(0, 120)}`);
  }
  return options.method ? null : res.json();
}
const upsert = row => store('?on_conflict=key', {
  method: 'POST',
  headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
  body: JSON.stringify([row])
});
// نحفظ بالمفتاح والقيمة فقط، وإذا الجدول يشترط updated_at نرسله
const put = (key, value) => upsert({ key, value }).catch(first =>
  upsert({ key, value, updated_at: new Date().toISOString() }).catch(() => { throw first; }));
const touch = () => put('hs2_version', [newId()]);

async function readAll() {
  const rows = await store('?select=key,value&key=like.hs2_*');
  const map = Object.fromEntries(rows.map(r => [r.key, r.value]));
  const db = {};
  for (const [name, key] of Object.entries(KEYS)) db[name] = Array.isArray(map[key]) ? map[key] : null;
  // كل تقرير في صف مستقل (مع قراءة التقارير المحفوظة بالطريقة السابقة)
  const own = rows.filter(r => r.key.startsWith('hs2_r_')).map(r => r.value);
  const ids = new Set(own.map(r => r.id));
  db.reports = [...(Array.isArray(map.hs2_reports) ? map.hs2_reports : []).filter(r => !ids.has(r.id)), ...own]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  // أول تشغيل: موقع فاضي ومعه الحسابات الأساسية فقط
  db.accounts ??= STARTERS.map(a => ({ ...a }));
  for (const name of ['cases', 'tickets', 'audit']) db[name] ??= [];
  return db;
}

// ---------- أدوات ----------
async function sha(password) {
  const bytes = new TextEncoder().encode('lspd-salt::' + password);
  const buf = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const nowIso = () => new Date().toISOString();
const clip = (v, max) => String(v ?? '').trim().slice(0, max);
const rankTitle = l => RANKS.find(r => r.level === l)?.title || 'Site Admin';
const images = list => (Array.isArray(list) ? list : [])
  .filter(s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)).slice(0, 12);
const need = (condition, error = 'forbidden') => { if (!condition) throw new Error(error); };

const ownerAccount = () => ({ ...OWNER, level: 0, perms: PERMS, owner: true, active: true, discordId: '' });
const findAccount = (db, u) => String(u).toLowerCase() === OWNER.u.toLowerCase()
  ? ownerAccount()
  : db.accounts.find(a => String(a.u).toLowerCase() === String(u).toLowerCase());

function auth(db, token) {
  const [u, h] = String(token).split('|');
  const a = findAccount(db, u || '');
  need(a && a.active && h && (h.startsWith('d:') ? !a.owner && a.sess === h.slice(2) : a.h === h), 'login');
  return a;
}

const preset = l => (l >= 4 ? [...PERMS] : l === 3 ? PERMS.slice(0, 5) : l === 2 ? PERMS.slice(0, 2) : []);
const randomKey = () => [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join('');

// الدخول بالديسكورد: الرتبة من السيرفر هي الأساس
async function discordSignIn(db, accessToken) {
  const ask = () => fetch(`https://discord.com/api/v10/users/@me/guilds/${DISCORD.guildId}/member`,
    { headers: { Authorization: `Bearer ${accessToken}` } }).catch(() => null);
  let res = await ask();
  if (res?.status === 429) {
    const wait = Number((await res.json().catch(() => ({}))).retry_after) || 2;
    await new Promise(done => setTimeout(done, Math.min(wait, 10) * 1000));
    res = await ask();
  }
  need(res, 'errServer|Discord: request blocked');
  need(res.status !== 401, 'errDiscordExpired');
  need(res.status !== 404, 'errNotMember');
  need(res.ok, `errServer|Discord ${res.status}`);
  const member = await res.json();
  const rank = RANKS.find(r => (member.roles || []).includes(r.roleId));
  need(rank, 'errNoRole');

  const user = member.user;
  let acc = db.accounts.find(x => x.discordId === user.id);
  const before = JSON.stringify(acc);
  if (!acc) {
    const base = String(user.username).replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 30);
    db.accounts.push(acc = {
      u: base.length >= 2 && !findAccount(db, base) ? base : `d_${user.id}`,
      name: member.nick || user.global_name || user.username, discordId: user.id, active: true, perms: []
    });
  }
  need(acc.active, 'errNoRole');
  acc.level = rank.level;
  if (!acc.custom) acc.perms = preset(rank.level);
  acc.sess ||= randomKey();
  acc.avatar = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128` : '';
  return { acc, changed: before !== JSON.stringify(acc) };
}

// ---------- الصلاحيات ----------
const has = (a, p) => !!a.owner || (a.perms || []).includes(p);
const level = a => (a.owner ? 6 : a.level);
const mine = (a, x) => x.owner === a.u;
const staffOn = (a, t) => level(a) >= 4 || (level(a) >= 2 && level(a) >= t.toLevel);
const rules = {
  seeReport: (a, r) => mine(a, r) || has(a, 'viewAll') || r.featured === true,
  editReport: (a, r) => mine(a, r) || has(a, 'editAll'),
  delReport: (a, r) => mine(a, r) || has(a, 'deleteAll'),
  seeCase: (a, c) => mine(a, c) || c.personId === a.u || has(a, 'viewAll'),
  editCase: (a, c) => mine(a, c) || c.personId === a.u || has(a, 'editAll'),
  delCase: (a, c) => mine(a, c) || c.personId === a.u || has(a, 'deleteAll'),
  seeTicket: (a, t) => mine(a, t) || staffOn(a, t)
};

// ---------- ما يشوفه كل حساب ----------
function view(db, a) {
  const live = list => list.filter(x => !x.deletedAt);
  const perms = Object.fromEntries(PERMS.map(p => [p, has(a, p)]));
  perms.manage = !!a.owner;
  const trash = ['reports', 'cases'].flatMap(k => db[k].filter(x => x.deletedAt)
    .map(x => ({ id: x.id, title: x.type || x.title, time: x.deletedAt })));
  return {
    me: { id: a.u, username: a.u, name: a.name, level: level(a), rank: rankTitle(a.level), avatar: a.avatar || '', perms },
    ranks: RANKS,
    members: db.accounts.filter(x => x.active && x.level > 0).sort((x, y) => y.level - x.level)
      .map(x => ({ id: x.u, username: x.u, name: x.name, level: x.level, rank: rankTitle(x.level), avatar: x.avatar || '' })),
    reports: live(db.reports).filter(r => rules.seeReport(a, r)).map(r => ({ ...r,
      detailsImgs: images(r.detailsImgs), resultImgs: images(r.resultImgs),
      canEdit: rules.editReport(a, r), canDelete: rules.delReport(a, r) })),
    cases: live(db.cases).filter(c => rules.seeCase(a, c))
      .map(c => ({ ...c, canEdit: rules.editCase(a, c), canDelete: rules.delCase(a, c) })),
    tickets: db.tickets.filter(t => rules.seeTicket(a, t)).map(t => ({ ...t,
      canManage: staffOn(a, t), canClose: staffOn(a, t) || mine(a, t), logs: has(a, 'logs') ? t.logs : [] })),
    audit: has(a, 'logs') ? db.audit.slice(-200).reverse() : [],
    accounts: a.owner ? [ownerAccount(), ...db.accounts].map(({ h, sess, ...x }) => x) : [],
    trash: a.owner ? trash : []
  };
}

// رقم التقرير: DB-السنة-تسلسل
function nextNo(db) {
  const last = Math.max(0, ...db.reports.map(r => Number(String(r.no || '').split('-')[2]) || 0));
  return `DB-${new Date().getFullYear()}-${String(last + 1).padStart(4, '0')}`;
}

// ---------- العمليات: ترجع أسماء المجموعات اللي تغيرت ----------
async function apply(db, a, act, target, body) {
  const log = (action, what = '') => db.audit.push({ time: nowIso(), actor: a.name, action, target: what });
  const find = (list, rule) => {
    const item = db[list].find(x => x.id === target && !x.deletedAt);
    need(item && rules[rule](a, item));
    return item;
  };
  const [kind, op] = act.split('.');

  if (act === 'report.create' || act === 'report.edit') {
    const d = {
      investigator: clip(body.investigator, 80), type: clip(body.type, 100), people: clip(body.people, 500),
      details: clip(body.details, 20000), result: clip(body.result, 20000),
      detailsImgs: images(body.detailsImgs), resultImgs: images(body.resultImgs),
      status: ['open', 'referred', 'closed'].includes(body.status) ? body.status : 'open'
    };
    need(d.investigator && d.type && d.details && d.result, 'missing');
    let item;
    if (op === 'edit') Object.assign(item = find('reports', 'editReport'), d, { updatedAt: nowIso() });
    else db.reports.push(item = { id: newId(), no: nextNo(db), owner: a.u, rank: rankTitle(a.level), date: nowIso(), featured: !!body.featured && has(a, 'publish'), ...d });
    log(act, d.type);
    return { changed: ['reports'], out: { id: item.id } };
  }

  if (act === 'report.feature') {
    need(has(a, 'publish'));
    find('reports', 'seeReport').featured = !!body.featured;
    log(act, target);
    return { changed: ['reports'] };
  }

  if (act === 'case.create' || act === 'case.edit') {
    const d = {
      title: clip(body.title, 150), code: clip(body.code, 60), suspects: clip(body.suspects, 300), notes: clip(body.notes, 10000),
      status: ['open', 'referred', 'closed'].includes(body.status) ? body.status : 'open'
    };
    need(d.title && d.code, 'missing');
    if (op === 'edit') Object.assign(find('cases', 'editCase'), d);
    else {
      const person = findAccount(db, body.personId || a.u);
      need(person, 'missing');
      need(person.u === a.u || has(a, 'assignCases'));
      db.cases.push({ id: newId(), owner: a.u, personId: person.u, personName: person.name, date: nowIso(), ...d });
    }
    log(act, d.code);
    return { changed: ['cases'] };
  }

  if (act === 'report.delete' || act === 'case.delete') {
    const item = find(kind + 's', kind === 'report' ? 'delReport' : 'delCase');
    item.deletedAt = nowIso();
    log(act, item.type || item.code);
    return { changed: [kind + 's'] };
  }

  if (act === 'ticket.create') {
    const toLevel = Number(body.toLevel);
    const subject = clip(body.subject, 150);
    const text = clip(body.body, 5000);
    need(toLevel >= 2 && toLevel <= 6 && subject && text, 'missing');
    const last = Math.max(100, ...db.tickets.map(t => Number(String(t.code).replace(/\D/g, '')) || 0));
    const time = nowIso();
    const t = {
      id: newId(), code: `TK-${last + 1}`, owner: a.u, ownerName: a.name, toLevel, recipient: rankTitle(toLevel), subject,
      priority: ['high', 'urgent'].includes(body.priority) ? body.priority : 'normal', status: 'open', createdAt: time,
      messages: [{ sender: a.name, isAdmin: level(a) >= 2, time, text }],
      logs: [{ time, actor: a.name, action: 'logOpened', note: rankTitle(toLevel) }]
    };
    db.tickets.push(t);
    log(act, t.code);
    return { changed: ['tickets'], out: { id: t.id } };
  }

  if (act === 'ticket.reply' || act === 'ticket.status') {
    const t = db.tickets.find(x => x.id === target);
    need(t && rules.seeTicket(a, t));
    const time = nowIso();
    if (op === 'reply') {
      const text = clip(body.text, 5000);
      need(text && t.status !== 'closed', 'missing');
      t.messages.push({ sender: a.name, isAdmin: level(a) >= 2, time, text });
      t.logs.push({ time, actor: a.name, action: 'logReply', note: text.slice(0, 70) });
    } else {
      const names = { closed: 'logClosed', open: 'logReopened', review: 'logReview' };
      need(Object.hasOwn(names, body.status), 'missing');
      need(staffOn(a, t) || body.status === 'closed');
      t.status = body.status;
      t.logs.push({ time, actor: a.name, action: names[body.status], note: '' });
      log('ticket.' + body.status, t.code);
    }
    return { changed: ['tickets'] };
  }

  // ===== صاحب الموقع فقط =====
  need(a.owner);

  if (act === 'account.save') {
    const u = clip(body.u, 30);
    const name = clip(body.name, 80);
    const password = String(body.password || '');
    need(/^[A-Za-z0-9_.-]{2,30}$/.test(u), 'badUser');
    need(u.toLowerCase() !== OWNER.u.toLowerCase() && target.toLowerCase() !== OWNER.u.toLowerCase(), 'ownerInFile');
    need(name, 'missing');
    need(!password || password.length >= 6, 'shortPw');
    let acc = db.accounts.find(x => x.u === target);
    if (!target) {
      need(!findAccount(db, u), 'userExists');
      need(password || clip(body.discordId, 25), 'shortPw');
      db.accounts.push(acc = { u });
    }
    need(acc, 'missing');
    Object.assign(acc, {
      name, level: Math.min(6, Math.max(0, Number(body.level) || 0)),
      perms: PERMS.filter(p => (body.perms || []).includes(p)),
      active: !!body.active, discordId: clip(body.discordId, 25), custom: true
    });
    if (password) acc.h = await sha(password);
    if (password || !acc.active) delete acc.sess;
    log(act, acc.u);
    return { changed: ['accounts'] };
  }

  if (act === 'account.delete') {
    need(db.accounts.some(x => x.u === target));
    db.accounts = db.accounts.filter(x => x.u !== target);
    log(act, target);
    return { changed: ['accounts'] };
  }

  if (act === 'trash.restore') {
    const key = db.reports.some(x => x.id === target) ? 'reports' : 'cases';
    delete db[key].find(x => x.id === target)?.deletedAt;
    log(act, target);
    return { changed: [key] };
  }

  need(false, 'missing');
}

// ---------- الواجهة اللي يناديها الموقع ----------
let queue = Promise.resolve();
async function handle(fn, args) {
  if (fn === 'db_logout') return { ok: true };
  if (fn === 'db_version') {
    const rows = await store('?select=value&key=eq.hs2_version');
    return { v: String(rows[0]?.value?.[0] || '') };
  }
  const version = (await handle('db_version')).v;
  const db = await readAll();
  if (fn === 'db_login') {
    const a = findAccount(db, String(args.p_user).trim());
    need(a && a.active && a.h === await sha(String(args.p_pass)), 'loginErr');
    return { token: `${a.u}|${a.h}` };
  }
  if (fn === 'db_discord') {
    const { acc, changed } = await discordSignIn(db, args.access);
    if (changed) { await put(KEYS.accounts, db.accounts); await touch(); }
    return { token: `${acc.u}|d:${acc.sess}` };
  }
  const a = auth(db, args.tok);
  if (fn === 'db_bootstrap') return { v: version, ...view(db, a) };
  const { changed, out } = await apply(db, a, args.act, decodeURIComponent(args.target || ''), args.body || {});
  for (const name of [...changed, 'audit']) {
    if (name === 'reports') {
      const item = db.reports.find(r => r.id === (out?.id || decodeURIComponent(args.target || '')));
      await put(`hs2_r_${item.id}`, item);
    } else await put(KEYS[name], name === 'audit' ? db.audit.slice(-500) : db[name]);
  }
  await touch();
  return out || { ok: true };
}

// العمليات بالترتيب عشان ما تكتب وحدة فوق الثانية
function rpc(fn, args = {}) {
  const run = queue.then(() => handle(fn, args));
  queue = run.catch(() => {});
  return run;
}

return { rpc, sha, discordUrl };
})();
