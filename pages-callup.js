// ---------- الكول أب (الشؤون الداخلية والأكاديمية) ----------
const DEPTS = { ia: { title: 'الشؤون الداخلية', icon: 'fa-user-shield' }, academy: { title: 'الأكاديمية', icon: 'fa-graduation-cap' } };
const deptRoles = d => (me()?.callup || []).filter(r => r.dept === d);

const VIOLATIONS = {
  'عادية': `1-1 إهمال المركبة|1-2 عدم الالتزام بالقواعد المرورية|1-3 استخدام الـ Code 3 بدون سبب|1-4 تكرير طلب Officer down بلا مبرر مقنع|1-5 القيام بأعمال إدارية بدون إذن العمليات|1-6 إهمال مصادرة المركبات|1-7 مباشرة حالة دون استخدام كود 3|1-8 إهمال المخالفات المرورية|1-9 عدم الرد على البلاغات بالراديو|1-10 مقاطعة البلاغات|1-11 مباشرة مركز العمليات للميدان|1-12 زيادة أو نقصان مدة السجن بدون إخبار المتهم|1-13 أخذ غفوة أكثر من 10 دقائق|1-14 عدم تشغيل البودي كام والداش كام|1-15 أخذ غفوة بدون إذن أو تسجيل خروج/دخول بدون إذن|1-16 عدم الالتزام بالمخالفات المحددة|2-1 الصدم الاحترافي بدون إذن|2-2 التوجه إلى حالات السرقات بدون إذن|2-3 إضافة شروط للخروج الآمن غير محددة بالتعميمات|2-4 عدم الالتزام بالمستلزمات|2-5 القبض على مجرم دون ذكر حقوقه أو التهم|2-6 عدم ترك مسافة آمنة في المطاردة|2-7 عدم وضع البادج نمبر أعلى مركبتك|2-8 عدم الاستجابة مع مركز العمليات|2-9 عدم الالتزام ببروتوكولات الموجة|2-10 مراقبة البودي كام لغير العمليات بلا سبب مقنع|2-11 وضع المجرمين في مدخل المستشفى عند إسقاطهم|2-12 مباشرة الميدان وترك المركبة مشوّهة|2-13 تسجيل تهمة على شخص بدون دليل|2-14 عدم التقيّد بالمركبات المخصصة لرتبتك|2-15 عدم التقيّد بتعديلات المركبة|2-16 مخالفة تعميم`,
  'متوسطة': `3-1 عدم التقيّد بقواعد المطاردات|3-2 عصيان أوامر العمليات|3-3 عدم احترام المواطنين|3-4 عدم الجدية أثناء الدوام كشرطي|3-5 عدم الالتزام ببروتوكولات الراديو|3-6 تواجد رتبة عليا بالميدان وعدم تعيين دسباتش|3-7 تفتيش العساكر بغير إذن|3-8 عدم رفع بيانات المجرمين في شات الـMDT|3-9 عدم الالتزام بقواعد الخروج الآمن|3-10 عدم الالتزام بأولويات الشرطي عند حدوث بلاغ|3-11 التهرب من استلام مركز العمليات|3-12 سوء التعامل مع الحالات والمواطنين|3-13 فرض سلطتك على مركز العمليات (تثبيت/استعداد)|3-14 التدخل في أمور القائد الميداني بالتوزيع|3-15 تسجيل خروج/دخول والتواجد بالمركز بدون سبب|3-16 توجيه أمر لمركز العمليات لغير مسؤول الفترة|4-1 إطلاق النار على مواطن بدون وجه حق|4-2 سجن مواطن بدون وجه حق|4-3 تحرير الرهائن بدون إذن أو الفشل في تحريرها|4-4 عدم الالتزام ببروتوكولات الشرطة|4-5 سجن مواطن بدون أدلة|4-6 سجن مواطن بدون تبرير|4-7 مناقشة Supervisor (Sergeant I فما فوق)|4-8 عدم التقيّد بأولويات الحالات من الدرجة الأولى|4-9 الرجوع للحالة بعد إنعاشه|4-10 تسجيل دخول لمباشرة حالة أو سيناريو|4-11 عدم الجدية أثناء الدوام (الدرجة الثانية)|4-12 التوجه كوحدة نقل مصابين قبل انصراف المجرمين|4-13 مصادرة مركبة بقيمة مخالفة للقيم المحددة|4-14 عدم رفع بيانات المجرمين في شات الـMDT|4-15 عدم ذكر الحقوق لدى المواطنين|4-16 مصادرة الممنوعات من المتهم في غير مراكز الشرطة`,
  'عالية': `5-1 التوجه إلى مهمة أو حالة دون أخذ إذن من القيادات|5-2 التسلط بالرتبة|5-3 عصيان أوامر القيادات|5-4 التواجد بالمدينة وعدم تسجيل الدخول|5-5 تفتيش العساكر دون إذن الدرجة العالية (للقيادات فقط)|5-6 عدم احترام أفراد الشرطة بشكل عام|5-7 تخطّي مراجع|5-8 الإساءة للداخلية سواء بالبثوث أو بأي شكل من الأشكال`
};

let callupPick = null;
function callupPage(dept) {
  const d = DEPTS[dept];
  callupPick = null;
  return `
  ${dept === 'academy' ? `<img class="academy-banner day" src="academy-day.jpg" alt="Police Academy"><img class="academy-banner night" src="academy-night.jpg" alt="Police Academy">` : ''}
  <div class="page-header"><div><h2 class="page-title">${d.title} — كول أب</h2></div></div>
  <div class="panel-card">
    <form id="cuf" class="styled-form" autocomplete="off">
      <div class="form-group"><label>Name (ابحث بالاسم أو الصق الآيدي)</label>
        <input type="text" id="cuName" />
        <div id="cuResults" class="tk-log-list" style="margin-top:6px"></div></div>
      <div class="form-group"><label>Reason (تقدر تختار أكثر من بند)</label>
        <input type="search" id="cuFilter" placeholder="ابحث برقم البند أو نصه" />
        <div style="max-height:260px;overflow:auto;margin-top:6px">
          ${Object.entries(VIOLATIONS).map(([group, items]) => `<strong>المخالفات ال${group}</strong>
            ${items.split('|').map(v => { const code = v.split(' ')[0]; return `<label class="perm cu-item"><input type="checkbox" name="reasons" value="${code}"> <span dir="ltr">${code}</span> ${esc(v.slice(code.length + 1))}</label>`; }).join('')}`).join('')}
        </div></div>
      <div class="form-row-2">
        <div class="form-group"><label>Summon from</label>
          <select name="roleId" dir="ltr">${(me().summon || []).map(r => `<option value="${esc(r.id)}" ${r.id === deptRoles(dept)[0]?.id ? 'selected' : ''}>${esc(r.title)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Time</label>
          <select name="time"><option value="dm">تواصل معي عبر الخاص لتحديد موعد</option><option value="now">Now</option></select></div>
      </div>
      <div class="form-actions"><button type="submit" class="btn btn-primary">إرسال الكول أب</button></div>
    </form>
  </div>`;
}

const callApi = (act, body) => rpc('db_action', { tok: token, act, body });

function bindCallup() {
  const form = $('#cuf');
  if (!form) return;
  let timer;
  $('#cuName').oninput = e => {
    const q = e.target.value.trim();
    callupPick = /^\d{15,22}$/.test(q) ? q : null;
    clearTimeout(timer);
    $('#cuResults').innerHTML = '';
    if (callupPick || q.length < 2) return;
    timer = setTimeout(async () => {
      try {
        const { members } = await callApi('callup.search', { q });
        if ($('#cuName')?.value.trim() !== q) return;
        $('#cuResults').innerHTML = members.map(m =>
          `<button type="button" class="btn btn-outline btn-sm" data-id="${esc(m.id)}" data-name="${esc(m.name)}">${esc(m.name)} <span dir="ltr">@${esc(m.username)}</span></button>`).join('') || 'ما فيه نتيجة';
        $('#cuResults').querySelectorAll('button').forEach(b => {
          b.onclick = () => { callupPick = b.dataset.id; $('#cuName').value = b.dataset.name; $('#cuResults').innerHTML = ''; };
        });
      } catch (err) { toast(errText(err.message)); }
    }, 400);
  };
  $('#cuFilter').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    form.querySelectorAll('.cu-item').forEach(el => { el.style.display = el.textContent.toLowerCase().includes(q) ? '' : 'none'; });
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(form);
    const reasons = f.getAll('reasons');
    if (!callupPick) return toast('اختر العضو من النتائج');
    if (!reasons.length) return toast('اختر بند واحد على الأقل');
    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    try {
      const out = await callApi('callup.send', { userId: callupPick, reasons, roleId: f.get('roleId'), time: f.get('time') });
      if (out.botError) toast('ما وصل للديسكورد: ' + out.botError.split('|')[1]);
      else { toast(out.warn || 'انرسل الكول أب'); route(); }
    } catch (err) { toast(errText(err.message)); }
    btn.disabled = false;
  };
}

// بنر الأكاديمية: نهاري مع الوضع الفاتح، وليلي مع الداكن
document.head.insertAdjacentHTML('beforeend', `<style>
  .academy-banner { width:100%; height:auto; border-radius:16px; margin-bottom:16px; }
  .academy-banner.day { display:none; }
  :root[data-theme="light"] .academy-banner.day { display:block; }
  :root:not([data-theme="light"]) .academy-banner.night { display:block; }
  :root[data-theme="light"] .academy-banner.night { display:none; }
</style>`);
