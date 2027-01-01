// الاتصال بالسيرفر فقط. البيانات والصلاحيات كلها في دالة api — By Fahad
const { rpc, discordUrl } = (() => {
const SUPABASE_URL = 'https://zjxurhnmisaqtfbkurgq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_0JF1TXmKspjPmOhEwCUlIQ_gPTNAIn5';

const DISCORD = { clientId: '1474106609516150857', guildId: '1504933039719973075' };
const discordUrl = (redirect, state) => 'https://discord.com/oauth2/authorize?' + new URLSearchParams({
  client_id: DISCORD.clientId, response_type: 'token', redirect_uri: redirect,
  scope: 'identify guilds.members.read', state
});

// نحتفظ بالقراءات دقيقة، وأي حفظ يمسحها
const cache = new Map();
const READS = ['academy.roster', 'content.get', 'tree.get', 'discord.roles'];
async function rpc(fn, args = {}) {
  const read = fn === 'db_action' && READS.includes(args.act);
  const key = read ? JSON.stringify(args) : '';
  if (read && cache.get(key)?.until > Date.now()) return structuredClone(cache.get(key).data);
  if (!read && fn !== 'db_version' && fn !== 'db_bootstrap') cache.clear();
  if (fn !== 'db_version') document.documentElement.classList.add('loading');
  try {
    const data = await send(fn, args);
    if (read) cache.set(key, { data: structuredClone(data), until: Date.now() + 60000 });
    return data;
  } finally { document.documentElement.classList.remove('loading'); }
}
async function send(fn, args) {
  // أول تحميل في كل تبويب يتسجل كـ"دخل الموقع"
  if (fn === 'db_bootstrap' && !sessionStorage.getItem('db_visit')) { args = { ...args, visit: true }; sessionStorage.setItem('db_visit', '1'); }
  if (fn === 'db_discord') args = { ...args, tok: localStorage.getItem('db_token') || '' };
  const res = await fetch(`${SUPABASE_URL}/functions/v1/swift-handler`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fn, args })
  }).catch(() => null);
  if (!res) throw new Error('errServer|no connection');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `errServer|${res.status}`);
  return data;
}

return { rpc, discordUrl };
})();

Object.assign(I18N.ar, { errLocked: 'محاولات كثيرة، انتظر ربع ساعة', shortPw: 'كلمة المرور لازم 8 خانات على الأقل' });
Object.assign(I18N.en, { errLocked: 'Too many attempts, wait 15 minutes', shortPw: 'Password needs at least 8 characters' });
