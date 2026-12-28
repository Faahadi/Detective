// دالة api: كل الدخول والصلاحيات والبوت. الأسرار في Secrets فقط
const env = (k) => Deno.env.get(k) || '';
const OWNER = { u: 'EHS', name: 'EHS' };
const ALLOW = String(1024 + 2048 + 32768 + 65536); // مشاهدة + إرسال + مرفقات + السجل
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, content-type, authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const reply = (status, data) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// الدخول بالديسكورد (ما يحتاج Client Secret)
const DISCORD = { clientId: '1474106609516150857', guildId: '1504933039719973075' };
const PERMS = ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'];
const RANK_PERMS = [...PERMS, 'tickets', 'allTickets']; // tickets: يستلم تذاكر رتبته ومن تحتها

// الرتب الافتراضية، وبعدها تتعدل من صفحة الإدارة. full = صلاحية كاملة (Chief)
const DEFAULT_RANKS = [
  { level: 6, title: 'Chief of Police', tier: 'tier-chief', roleId: '1511434020871864572', perms: RANK_PERMS, full: true },
  { level: 5, title: 'Deputy Chief of Police', tier: 'tier-chief', roleId: '1527401094123356370', perms: RANK_PERMS },
  { level: 4, title: 'Head Of Command', tier: 'tier-director', roleId: '1517786516733165568', perms: RANK_PERMS },
  { level: 3, title: 'Detective Commander', tier: 'tier-director', roleId: '1518588267967283230', perms: [...PERMS.slice(0, 5), 'tickets'] },
  { level: 2, title: 'Detective Supervisor', tier: 'tier-supervisor', roleId: '1518588351978934443', perms: [...PERMS.slice(0, 2), 'tickets'] },
  { level: 1, title: 'Detective', tier: 'tier-detective', roleId: '1518588361529360494', perms: [] }
];
let RANKS = DEFAULT_RANKS;
const rankOf = l => RANKS.find(r => r.level === l);

// الحسابات الأساسية (تتعدل بعدين من صفحة الإدارة)
const STARTERS = [
  { u: 'E.Brown', name: 'E. Brown', level: 6, discordId: '820300559340011540', perms: ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'] },
  { u: 'Y.Abdullah', name: 'Y. Abdullah', level: 5, discordId: '974211976534323210', perms: ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'] },
  { u: 'V.Brown', name: 'V. Brown', level: 4, discordId: '1273040750342574134', perms: ['viewAll', 'assignCases', 'editAll', 'publish', 'logs', 'deleteAll'] },
  { u: 'Matt.Smith', name: 'Matt Smith', level: 3, discordId: '1175798391586967622', perms: ['viewAll', 'assignCases', 'editAll', 'publish', 'logs'] }
].map(a => ({ ...a, active: true }));

// ---------- التخزين ----------
const KEYS = { ranks: 'hs2_ranks', accounts: 'hs2_accounts', cases: 'hs2_cases', tickets: 'hs2_tickets', audit: 'hs2_audit' };

async function store(query, options = {}) {
  // مفاتيح المشاريع الجديدة (sb_secret) وإلا المفتاح القديم
  const key = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default || env('SUPABASE_SERVICE_ROLE_KEY');
  const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/portal_store${query}`, {
    ...options,
    headers: { apikey: key, ...(key.startsWith('sb_') ? {} : { Authorization: `Bearer ${key}` }), 'Content-Type': 'application/json', ...options.headers }
  });
  if (!res.ok) throw new Error(`errServer|Database ${res.status}`);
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
  db.ranks = RANKS = (db.ranks || DEFAULT_RANKS.map(r => ({ ...r }))).sort((a, b) => b.level - a.level);
  // الحساب اللي ما تعدلت صلاحياته يدوياً ياخذ صلاحيات رتبته الحالية
  for (const a of db.accounts) if (!a.custom) a.perms = PERMS.filter(p => rankOf(a.level)?.perms.includes(p));
  return db;
}

// ---------- أدوات ----------
const hex = (buf) => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
const digest = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
async function hashPassword(password, salt = randomKey()) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return `${salt}$${hex(bits)}`;
}
const checkPassword = async (password, stored) =>
  !!stored && stored.includes('$') && await hashPassword(password, stored.split('$')[0]) === stored;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const nowIso = () => new Date().toISOString();
const clip = (v, max) => String(v ?? '').trim().slice(0, max);
const rankTitle = l => RANKS.find(r => r.level === l)?.title || 'Site Admin';
const images = list => (Array.isArray(list) ? list : [])
  .filter(s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= 700000).slice(0, 12);
const need = (condition, error = 'forbidden') => { if (!condition) throw new Error(error); };

const ownerAccount = () => ({ ...OWNER, level: 0, perms: PERMS, owner: true, active: true, discordId: '' });
const findAccount = (db, u) => String(u).toLowerCase() === OWNER.u.toLowerCase()
  ? ownerAccount()
  : db.accounts.find(a => String(a.u).toLowerCase() === String(u).toLowerCase());

// الجلسات محفوظة في السيرفر، وتنتهي لحالها
const HOUR = 3600e3;
const passwordMark = async (a) => digest(a.owner ? env('OWNER_PASSWORD') : String(a.h || ''));
const sessionKey = async (token) => `ses_${await digest(String(token))}`;
const readKey = async (key) => (await store(`?select=value&key=eq.${key}`))[0]?.value;
const drop = (query) => store(query, { method: 'DELETE' });

async function newSession(a, kind, oldToken) {
  const old = oldToken && await readKey(await sessionKey(oldToken));
  const token = old && old.u === a.u && old.kind === kind ? oldToken : `${a.u}|${kind}:${randomKey()}`;
  await put(await sessionKey(token), {
    u: a.u, kind, exp: Date.now() + (kind === 'd' ? HOUR : 12 * HOUR),
    mark: kind === 'p' ? await passwordMark(a) : ''
  });
  return token;
}

async function auth(db, token) {
  const ses = await readKey(await sessionKey(token));
  need(ses && ses.exp > Date.now(), 'login');
  const a = findAccount(db, ses.u);
  need(a && a.active && (ses.kind === 'd' || ses.mark === await passwordMark(a)), 'login');
  return a;
}

// حد لمحاولات كلمة المرور: 5 خلال ربع ساعة
async function passwordLogin(db, user, password, ip) {
  const who = (await digest(`${user.toLowerCase()}|${ip}`)).slice(0, 24);
  const since = Date.now() - HOUR / 4;
  await put(`try_${who}_${Date.now()}${randomKey().slice(0, 6)}`, true);
  const tries = (await store(`?select=key&key=like.try_${who}_*`))
    .filter(r => Number(r.key.split('_')[2].slice(0, 13)) > since);
  need(tries.length <= 5, 'errLocked');
  const a = findAccount(db, user);
  const ownerPw = env('OWNER_PASSWORD');
  const ok = a?.owner
    ? ownerPw.length >= 12 && await digest(password) === await digest(ownerPw)
    : await checkPassword(password, a?.h);
  need(a && a.active && ok, 'loginErr');
  await drop(`?key=like.try_${who}_*`);
  return a;
}

const randomKey = () => [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join('');

// الدخول بالديسكورد: الرتبة من السيرفر هي الأساس
async function discordSignIn(db, accessToken) {
  // نتأكد إن التوكن صادر لتطبيقنا، مو لتطبيق شخص ثاني
  const info = await fetch('https://discord.com/api/v10/oauth2/@me',
    { headers: { Authorization: `Bearer ${accessToken}` } }).catch(() => null);
  need(info, 'errServer|Discord: request blocked');
  need(info.ok && (await info.json()).application?.id === DISCORD.clientId, 'errDiscordExpired');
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
  if (!acc.custom) acc.perms = PERMS.filter(p => rank.perms.includes(p));
  acc.avatar = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128` : '';
  return { acc, changed: before !== JSON.stringify(acc) };
}

// ---------- الصلاحيات ----------
const isFull = a => !!a.owner || !!rankOf(a.level)?.full;
const has = (a, p) => isFull(a) || (a.perms || []).includes(p);
const level = a => (a.owner ? 100 : a.level);
const rankHas = (a, p) => isFull(a) || !!rankOf(a.level)?.perms.includes(p);
const mine = (a, x) => x.owner === a.u;
const staffOn = (a, t) => rankHas(a, 'allTickets') || (rankHas(a, 'tickets') && level(a) >= t.toLevel);
const approved = r => r.review === 'approved';
const authorLevel = (db, r) => { const x = findAccount(db, r.owner); return x ? level(x) : 0; };
// التحقق: الـ Chief، أو أي رتبة أعلى من صاحب التقرير وعندها "عرض كل التقارير"
const canReview = (db, a, r) => !!r.review && (isFull(a) || (!mine(a, r) && has(a, 'viewAll') && level(a) > authorLevel(db, r)));
const rules = {
  seeReport: (a, r) => mine(a, r) || has(a, 'viewAll') || r.featured === true,
  editReport: (a, r) => (mine(a, r) && !approved(r)) || has(a, 'editAll'),
  delReport: (a, r) => (mine(a, r) && !approved(r)) || has(a, 'deleteAll'),
  seeCase: (a, c) => mine(a, c) || c.personId === a.u || has(a, 'viewAll'),
  editCase: (a, c) => mine(a, c) || c.personId === a.u || has(a, 'editAll'),
  delCase: (a, c) => mine(a, c) || c.personId === a.u || has(a, 'deleteAll'),
  seeTicket: (a, t) => mine(a, t) || staffOn(a, t)
};

// ---------- ما يشوفه كل حساب ----------
function view(db, a) {
  const live = list => list.filter(x => !x.deletedAt);
  const perms = Object.fromEntries(PERMS.map(p => [p, has(a, p)]));
  perms.manage = isFull(a);
  const trash = ['reports', 'cases'].flatMap(k => db[k].filter(x => x.deletedAt)
    .map(x => ({ id: x.id, title: x.type || x.title, time: x.deletedAt })));
  return {
    me: { id: a.u, username: a.u, name: a.name, level: level(a), rank: rankTitle(a.level), avatar: a.avatar || '', perms },
    ranks: RANKS,
    members: db.accounts.filter(x => x.active && x.level > 0).sort((x, y) => y.level - x.level)
      .map(x => ({ id: x.u, username: x.u, name: x.name, level: x.level, rank: rankTitle(x.level), avatar: x.avatar || '' })),
    reports: live(db.reports).filter(r => rules.seeReport(a, r)).map(r => ({ ...r,
      ownerName: r.ownerName || findAccount(db, r.owner)?.name || r.owner, canReview: canReview(db, a, r),
      detailsImgs: images(r.detailsImgs), resultImgs: images(r.resultImgs),
      canEdit: rules.editReport(a, r), canDelete: rules.delReport(a, r) })),
    cases: live(db.cases).filter(c => rules.seeCase(a, c))
      .map(c => ({ ...c, canEdit: rules.editCase(a, c), canDelete: rules.delCase(a, c) })),
    tickets: db.tickets.filter(t => rules.seeTicket(a, t)).map(t => ({ ...t,
      canManage: staffOn(a, t), canClose: staffOn(a, t) || mine(a, t), logs: has(a, 'logs') ? t.logs : [] })),
    audit: has(a, 'logs') ? db.audit.slice(-200).reverse() : [],
    accounts: isFull(a) ? [ownerAccount(), ...db.accounts].map(({ h, sess, ...x }) => x) : [],
    trash: isFull(a) ? trash : []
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
    if (op === 'edit') {
      Object.assign(item = find('reports', 'editReport'), d, { updatedAt: nowIso() });
      // أي تعديل (غير تعديل الـ Chief) يرجع التقرير للتحقق
      if (item.review && !isFull(a)) { item.review = 'pending'; delete item.reviewedBy; delete item.reviewedAt; }
    }
    else db.reports.push(item = { id: newId(), no: nextNo(db), owner: a.u, ownerName: a.name, ...(isFull(a) ? {} : { review: 'pending' }), rank: rankTitle(a.level), date: nowIso(), featured: !!body.featured && has(a, 'publish'), ...d });
    log(act, d.type);
    return { changed: ['reports'], out: { id: item.id } };
  }

  if (act === 'report.review') {
    const r = db.reports.find(x => x.id === target && !x.deletedAt);
    need(r && canReview(db, a, r) && ['approved', 'rejected'].includes(body.decision));
    Object.assign(r, { review: body.decision, reviewedBy: a.name, reviewedRank: rankTitle(a.level), reviewedAt: nowIso(), reviewNote: clip(body.note, 500) });
    log('report.' + body.decision, r.no);
    return { changed: ['reports'], out: { id: r.id } };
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
    need(rankOf(toLevel)?.perms.includes('tickets') && subject && text, 'missing');
    const last = Math.max(100, ...db.tickets.map(t => Number(String(t.code).replace(/\D/g, '')) || 0));
    const time = nowIso();
    const t = {
      id: newId(), code: `TK-${last + 1}`, owner: a.u, ownerName: a.name, toLevel, recipient: rankTitle(toLevel), subject,
      priority: ['high', 'urgent'].includes(body.priority) ? body.priority : 'normal', status: 'open', createdAt: time,
      messages: [{ sender: a.name, isAdmin: rankHas(a, 'tickets'), time, text }],
      logs: [{ time, actor: a.name, action: 'logOpened', note: rankTitle(toLevel) }]
    };
    db.tickets.push(t);
    log(act, t.code);
    return { changed: ['tickets'], out: { id: t.id } };
  }

  if (act === 'ticket.delete') {
    const t = db.tickets.find(x => x.id === target);
    need(t && staffOn(a, t));
    db.tickets = db.tickets.filter(x => x !== t);
    log(act, t.code);
    return { changed: ['tickets'], removed: t };
  }

  if (act === 'ticket.reply' || act === 'ticket.status') {
    const t = db.tickets.find(x => x.id === target);
    need(t && rules.seeTicket(a, t));
    const time = nowIso();
    if (op === 'reply') {
      const text = clip(body.text, 5000);
      need(text && t.status !== 'closed', 'missing');
      t.messages.push({ sender: a.name, isAdmin: rankHas(a, 'tickets'), time, text });
      t.logs.push({ time, actor: a.name, action: 'logReply', note: text.slice(0, 70) });
    } else {
      const names = { closed: 'logClosed', open: 'logReopened', review: 'logReview' };
      need(Object.hasOwn(names, body.status), 'missing');
      need(staffOn(a, t) || body.status === 'closed');
      t.status = body.status;
      t.logs.push({ time, actor: a.name, action: names[body.status], note: '' });
      log('ticket.' + body.status, t.code);
    }
    return { changed: ['tickets'], out: { ok: true } };
  }

  // ===== صاحب الموقع و Chief of Police =====
  need(isFull(a));

  if (act === 'rank.save') {
    const title = clip(body.title, 60);
    const roleId = clip(body.roleId, 25);
    need(title && (!roleId || /^\d{15,22}$/.test(roleId)), 'badRank');
    need(!RANKS.some(r => String(r.level) !== target && (r.title === title || (roleId && r.roleId === roleId))), 'rankExists');
    const perms = RANK_PERMS.filter(p => (body.perms || []).includes(p));
    if (target) {
      const r = rankOf(Number(target));
      need(r, 'missing');
      // رتبة Chief: يتغير اسمها فقط، عشان ما تنقفل الصلاحيات بالغلط
      Object.assign(r, r.full ? { title } : { title, roleId, perms });
    } else {
      // الرتبة الجديدة تنحط تحت الرتبة المختارة مباشرة
      const i = db.ranks.findIndex(r => String(r.level) === String(body.below));
      need(i >= 0, 'missing');
      const upper = db.ranks[i], lower = db.ranks[i + 1];
      db.ranks.push({ level: (upper.level + (lower?.level || 0)) / 2, title, roleId, perms, tier: (lower || upper).tier });
      db.ranks.sort((x, y) => y.level - x.level);
    }
    log(act, title);
    return { changed: ['ranks'] };
  }

  if (act === 'rank.delete') {
    const r = rankOf(Number(target));
    need(r && !r.full, 'forbidden');
    need(!db.accounts.some(x => x.level === r.level), 'rankUsed');
    db.ranks = RANKS = db.ranks.filter(x => x !== r);
    log(act, r.title);
    return { changed: ['ranks'] };
  }

  if (act === 'account.save') {
    const u = clip(body.u, 30);
    const name = clip(body.name, 80);
    const password = String(body.password || '');
    need(/^[A-Za-z0-9_.-]{2,30}$/.test(u), 'badUser');
    need(u.toLowerCase() !== OWNER.u.toLowerCase() && target.toLowerCase() !== OWNER.u.toLowerCase(), 'ownerInFile');
    need(name, 'missing');
    need(!password || password.length >= 8, 'shortPw');
    let acc = db.accounts.find(x => x.u === target);
    if (!target) {
      need(!findAccount(db, u), 'userExists');
      need(password || clip(body.discordId, 25), 'shortPw');
      db.accounts.push(acc = { u });
    }
    need(acc, 'missing');
    Object.assign(acc, {
      name, level: rankOf(Number(body.level))?.level || 0,
      perms: PERMS.filter(p => (body.perms || []).includes(p)),
      active: !!body.active, discordId: clip(body.discordId, 25)
    });
    acc.custom = String(acc.perms) !== String(PERMS.filter(p => rankOf(acc.level)?.perms.includes(p)));
    if (password) acc.h = await hashPassword(password);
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
async function handle(fn, args, ip) {
  if (fn === 'db_logout') { await drop(`?key=eq.${await sessionKey(args.tok)}`); return { ok: true }; }
  const db = await readAll();
  if (fn === 'db_version' || fn === 'db_bootstrap') { await auth(db, args.tok); await syncTickets(db); }
  const version = String((await readKey('hs2_version'))?.[0] || '');
  if (fn === 'db_login') {
    const a = await passwordLogin(db, clip(args.p_user, 30), String(args.p_pass || '').slice(0, 200), ip);
    return { token: await newSession(a, 'p') };
  }
  if (fn === 'db_discord') {
    const { acc, changed } = await discordSignIn(db, String(args.access || ''));
    if (changed) { await put(KEYS.accounts, db.accounts); await touch(); }
    return { token: await newSession(acc, 'd', args.tok) };
  }
  const a = await auth(db, args.tok);
  if (fn === 'db_version') return { v: version };
  if (fn === 'db_bootstrap') return { v: version, ...view(db, a) };
  need(fn === 'db_action', 'missing');
  if (args.act === 'report.send') return sendReport(db, a, String(args.target || ''), args.body || {});
  const { changed, out, removed } = await apply(db, a, args.act, decodeURIComponent(args.target || ''), args.body || {});
  for (const name of [...changed, 'audit']) {
    if (name === 'reports') {
      const item = db.reports.find(r => r.id === (out?.id || decodeURIComponent(args.target || '')));
      await put(`hs2_r_${item.id}`, item);
    } else await put(KEYS[name], name === 'audit' ? db.audit.slice(-500) : db[name]);
  }
  await touch();
  // البوت: فشله ما يلغي الحفظ
  try {
    const id = decodeURIComponent(args.target || '');
    const t = db.tickets.find(x => x.id === (out?.id || id));
    if (args.act === 'ticket.create') await openTicket(t, db.accounts);
    if (args.act === 'ticket.reply') {
      const channel = await findChannel(t);
      if (channel) await discord(`/channels/${channel}/messages`, {
        content: `**${a.name}** (${rankTitle(a.level)}): ${clip(args.body.text, 5000)}`.slice(0, 2000), allowed_mentions: { parse: [] } });
    }
    if (args.act === 'ticket.status' && t.status === 'closed') {
      await pullMessages(t, db.accounts).catch(() => {}); // نحفظ المحادثة قبل حذف الروم
      await deleteRoom(t);
    }
    if (args.act === 'ticket.status' && t.status === 'open' && !(await findChannel(t))) await openTicket(t, db.accounts);
    if (removed) await deleteRoom(removed);
    if (args.act.startsWith('ticket.') && !removed) await put(KEYS.tickets, db.tickets);
    if (args.act === 'report.review') {
      const r = db.reports.find(x => x.id === id);
      await discord(`/channels/${await reportsChannel()}/messages`, {
        content: `${r.review === 'approved' ? '✅ تم اعتماد' : '❌ تم رفض'} التقرير **${r.no}** بواسطة ${r.reviewedBy} (${r.reviewedRank})` +
          (r.reviewNote ? `\nالملاحظة: ${r.reviewNote}` : ''), allowed_mentions: { parse: [] } });
    }
  } catch (e) { return { ...out, botError: `errBot|${e.message}` }; }
  return out || { ok: true };
}

async function discord(path, body, method = body ? 'POST' : 'GET') {
  const form = body instanceof FormData;
  const res = await fetch(`https://discord.com/api/v10${path}`, {
    method,
    headers: { Authorization: `Bot ${env('DISCORD_BOT_TOKEN')}`, ...(form ? {} : { 'Content-Type': 'application/json' }) },
    body: form ? body : body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Discord ${res.status}: ${data.message || ''}`);
  return data;
}

async function openTicket(t, accounts) {
  const bot = await discord('/users/@me');
  const overwrites = [
    { id: DISCORD.guildId, type: 0, deny: '1024' }, // مخفي عن الجميع
    { id: bot.id, type: 1, allow: ALLOW }
  ];
  for (const r of RANKS)
    if (r.roleId && (r.perms.includes('allTickets') || (r.perms.includes('tickets') && r.level >= t.toLevel)))
      overwrites.push({ id: r.roleId, type: 0, allow: ALLOW });

  const owner = accounts.find((a) => a.u === t.owner);
  if (owner?.discordId) {
    // صاحب التذكرة يضاف إذا كان موجود في السيرفر
    const member = await discord(`/guilds/${DISCORD.guildId}/members/${owner.discordId}`).catch(() => null);
    if (member) overwrites.push({ id: owner.discordId, type: 1, allow: ALLOW });
  }

  const channel = await discord(`/guilds/${DISCORD.guildId}/channels`, {
    name: String(t.code).toLowerCase(), type: 0,
    parent_id: env('TICKET_CATEGORY_ID') || undefined,
    permission_overwrites: overwrites
  });
  t.channelId = channel.id;
  const role = rankOf(t.toLevel)?.roleId;
  const head = `${role ? `<@&${role}>` : ''}\n**${t.code} | ${t.subject}**\nمن: ${t.ownerName} • الأولوية: ${t.priority}\n\n`;
  await discord(`/channels/${channel.id}/messages`, {
    content: (head + (t.messages?.[0]?.text || '')).slice(0, 2000),
    allowed_mentions: { roles: role ? [role] : [] }
  });
}

// روم التقارير: يفتحه البوت أول مرة، ويشوفه اللي عنده "عرض كل التقارير"
// رسائل الديسكورد تنقرأ وتنضاف للتذكرة في الموقع
async function findChannel(t) {
  if (t.channelId) return t.channelId;
  const all = await discord(`/guilds/${DISCORD.guildId}/channels`);
  const hit = all.find(c => c.name === String(t.code).toLowerCase());
  return hit ? (t.channelId = hit.id) : '';
}

async function pullMessages(t, accounts) {
  const channel = await findChannel(t);
  if (!channel) return false;
  const list = await discord(`/channels/${channel}/messages?limit=100${t.lastMsg ? `&after=${t.lastMsg}` : ''}`);
  let changed = false;
  for (const m of [...list].sort((x, y) => (BigInt(x.id) < BigInt(y.id) ? -1 : 1))) {
    t.lastMsg = m.id;
    if (m.author?.bot || t.messages.some(x => x.discordMsg === m.id)) continue;
    const acc = accounts.find(x => x.discordId === m.author.id);
    const text = [m.content, ...(m.attachments || []).map(f => f.url)].filter(Boolean).join('\n') ||
      '[رسالة بدون نص: فعّل Message Content Intent للبوت]';
    t.messages.push({ sender: acc?.name || m.author.global_name || m.author.username, isAdmin: acc ? rankHas(acc, 'tickets') : false,
      time: m.timestamp, text: clip(text, 5000), discordMsg: m.id });
    changed = true;
  }
  return changed;
}

// مرة كل 15 ثانية بالكثير، وما يصير إلا والموقع مفتوح
async function syncTickets(db) {
  const last = (await readKey('hs2_sync'))?.[0] || 0;
  if (!env('DISCORD_BOT_TOKEN') || Date.now() - last < 15000) return;
  await put('hs2_sync', [Date.now()]);
  let changed = false;
  for (const t of db.tickets.filter(x => x.status !== 'closed'))
    changed = await pullMessages(t, db.accounts).catch(() => false) || changed;
  if (changed) { await put(KEYS.tickets, db.tickets); await touch(); }
}

async function deleteRoom(t) {
  const channel = await findChannel(t);
  if (channel) await discord(`/channels/${channel}`, undefined, 'DELETE').catch(e => { if (!e.message.startsWith('Discord 404')) throw e; });
  delete t.channelId;
  delete t.lastMsg;
}

async function reportsChannel() {
  const fixed = env('REPORTS_CHANNEL_ID') || (await readKey('hs2_reports_channel'))?.[0];
  if (fixed) return fixed;
  const bot = await discord('/users/@me');
  const channel = await discord(`/guilds/${DISCORD.guildId}/channels`, {
    name: 'التقارير', type: 0,
    permission_overwrites: [
      { id: DISCORD.guildId, type: 0, deny: '1024' },
      { id: bot.id, type: 1, allow: ALLOW },
      ...RANKS.filter(r => r.roleId && r.perms.includes('viewAll'))
        .map(r => ({ id: r.roleId, type: 0, allow: String(1024 + 65536) }))
    ]
  });
  await put('hs2_reports_channel', [channel.id]);
  return channel.id;
}

// يعطي رتب "عرض كل التقارير" صلاحية الروم (يحتاج البوت Manage Permissions)
async function allowReportRoles(channel) {
  for (const r of RANKS)
    if (r.roleId && r.perms.includes('viewAll'))
      await discord(`/channels/${channel}/permissions/${r.roleId}`,
        { type: 0, allow: r.full ? ALLOW : String(1024 + 65536) }, 'PUT').catch(() => {});
}

async function postReport(r, pdf) {
  const content = `📄 **تقرير جديد ${r.no}**\nالنوع: ${r.type}\nالمحقق: ${r.investigator} (${r.rank})`;
  // لو ما انعمل الـ PDF في المتصفح نرسل نص التقرير بداله
  const text = `${content}\n\n**التفاصيل**\n${r.details.slice(0, 900)}\n\n**النتيجة**\n${r.result.slice(0, 500)}`;
  const send = async () => {
    const channel = await reportsChannel();
    await allowReportRoles(channel);
    const message = { content: (pdf ? content : text).slice(0, 2000), allowed_mentions: { parse: [] } };
    let body = message;
    if (pdf) {
      body = new FormData();
      body.append('payload_json', JSON.stringify(message));
      body.append('files[0]', new Blob([Uint8Array.from(atob(pdf), c => c.charCodeAt(0))], { type: 'application/pdf' }), `${r.no}.pdf`);
    }
    await discord(`/channels/${channel}/messages`, body);
  };
  try { await send(); } catch (e) {
    // الروم انحذف: نفتح واحد جديد
    if (env('REPORTS_CHANNEL_ID') || !e.message.startsWith('Discord 404')) throw e;
    await drop('?key=eq.hs2_reports_channel');
    await send();
  }
}

// إرسال التقرير للروم: صاحبه فقط، ومرة وحدة
async function sendReport(db, a, id, body) {
  const r = db.reports.find(x => x.id === id && !x.deletedAt);
  need(r && mine(a, r), 'forbidden');
  if (await readKey(`sent_${r.id}`)) return { ok: true };
  const pdf = String(body.pdf || '');
  need(!pdf || (pdf.startsWith('JVBERi') && pdf.length < 9e6 && /^[A-Za-z0-9+/=]+$/.test(pdf)), 'missing');
  try { await postReport(r, pdf); } catch (e) { return { ok: true, botError: `errBot|${e.message}` }; }
  await put(`sent_${r.id}`, true);
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const { fn, args = {} } = await req.json();
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    return reply(200, await handle(fn, args, ip));
  } catch (e) {
    // ما نرجع تفاصيل داخلية للمتصفح
    const known = /^(errServer|errDiscordExpired|errNotMember|errNoRole|errLocked|loginErr|login|forbidden|missing|badUser|ownerInFile|userExists|shortPw|badRank|rankExists|rankUsed)(\||$)/;
    return reply(400, { error: known.test(e.message) ? e.message : 'errServer' });
  }
});
