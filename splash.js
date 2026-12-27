// ---------- شاشة الدخول (Welcome Detective + صوت + خط متحرك + انتقال تلقائي بعد ثانيتين) ----------
let splashTimer = null;
let audioPlayed = false;

function playWelcomeAudio() {
  if (audioPlayed) return;
  const audio = $('#welcomeAudio');
  if (!audio) return;
  audio.volume = 1;
  audio.currentTime = 0;
  const p = audio.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      audioPlayed = true;
    }).catch(() => {
      // المتصفح يمنع التشغيل التلقائي قبل التفاعل — سيعمل فور أول ضغطة
    });
  } else {
    audioPlayed = true;
  }
}

function enterPortal(fromAuto) {
  if (splashTimer) {
    clearTimeout(splashTimer);
    splashTimer = null;
  }
  if (!fromAuto) playWelcomeAudio();
  const splash = $('#splash');
  const shell = $('#appShell');
  if (shell) shell.classList.remove('is-locked');
  if (splash) {
    splash.classList.add('is-hidden');
    setTimeout(() => splash.remove(), 420);
  }
  sessionStorage.setItem('db_entered', '1');
}

if (sessionStorage.getItem('db_entered') === '1') {
  const sp = $('#splash');
  if (sp) sp.remove();
  const sh = $('#appShell');
  if (sh) sh.classList.remove('is-locked');
} else {
  const sp = $('#splash');
  if (sp) {
    playWelcomeAudio();
    const unlockAudio = () => {
      playWelcomeAudio();
      if (audioPlayed) {
        window.removeEventListener('pointerdown', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
      }
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    sp.onclick = () => enterPortal(false);
    splashTimer = setTimeout(() => enterPortal(true), 2000);
  }
}

// ---------- أزرار اللغة والمظهر ----------
document.querySelectorAll('#langSeg button').forEach(btn => {
  btn.onclick = () => {
    setLang(btn.dataset.lang);
    route();
  };
});
document.querySelectorAll('#themeSeg button').forEach(btn => {
  btn.onclick = () => {
    setTheme(btn.dataset.themeSet);
  };
});
