// ===== CONFIG =====
const GLASS_W   = 288;   // usable width inside glass frame
const GLASS_H   = 260;   // usable height inside glass frame
const CLAW_X_MIN = 20;
const CLAW_X_MAX = 264;
const ARM_STEP   = 18;

// ===== NOTES POOL =====
const notes = [
  { heart: "❤️",  text: "Y miro tus labios y solo me queda pensar\nque tú eres tan bonito." },
  { heart: "💖",  text: "No te voy a hacer sufrir, te voy a cuidar.\nTú eres mi Minnie. " },
  { heart: "💝",  text: "Siempre dejo corazones\nporque tú me gustas." },
  { heart: "💗",  text: "Y que todo cambió justo\ncuando te encontré" },
  { heart: "💓",  text: "Tú está' lindo,\nme tiene' mal." },
  { heart: "🩷",  text: "Tú corazón estaba bloqueado,\nyo le puse el PIN." },
  { heart: "💘",  text: "Solo esa sonrisa me atropella." },
  { heart: "💕",  text: "Tú tienes ese algo que me quema vivo." },
  { heart: "🫀",  text: "Eres mi primer amor y\ntambién el último." },
  { heart: "❣️",  text: "Quiero caminar contigo\nincluso en los días normales." },
  { heart: "💞",  text: "Aunque pase el tiempo,\nquiero seguir a tu lado." },
  { heart: "🌹",  text: "Incluso el silencio es bonito cuando estoy contigo" },
  { heart: "💋",  text: "Eres exactamente el tipo de persona\ncon quien quiero perder el tiempo." },
  { heart: "🌸",  text: "Hay días difíciles,\ny luego recuerdo que existes tú." },
  { heart: "✨",  text: "Quiero que este sentimiento por ti,\ndure para siempre." },
];

// ===== HEART EMOJIS FOR SPAWNING =====
const heartEmojis = ["❤️","💖","💗","💝","💓","🩷","💘","💕","❣️","💞"];

// ===== STATE =====
let hearts      = [];
let clawX       = 148;
let armH        = 60;
let isBusy      = false;
let caughtCount = 0;
let attempts    = 0;
let usedNotes   = [];

// ===== DOM REFS =====
const glassFrame  = document.getElementById('glassFrame');
const clawArm     = document.getElementById('clawArm');
const leftBtn     = document.getElementById('leftBtn');
const rightBtn    = document.getElementById('rightBtn');
const grabBtn     = document.getElementById('grabBtn');
const noteOverlay = document.getElementById('noteOverlay');
const noteText    = document.getElementById('noteText');
const noteHeart   = document.getElementById('noteHeart');
const noteClose   = document.getElementById('noteClose');
const noteCorner  = document.getElementById('noteCorner');
const statusMsg   = document.getElementById('statusMsg');

// ===========================
// HEARTS
// ===========================
function spawnHearts(count = 6) {
  glassFrame.querySelectorAll('.heart-obj').forEach(h => h.remove());
  hearts = [];

  for (let i = 0; i < count; i++) {
    const el    = document.createElement('div');
    el.classList.add('heart-obj');
    el.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];

    const x = 20 + Math.random() * (GLASS_W - 60);
    const y = 80 + Math.random() * (GLASS_H - 150);
    el.style.left = x + 'px';
    el.style.top  = y + 'px';

    glassFrame.appendChild(el);
    hearts.push({ el, x, y, alive: true });
  }
}

// ===========================
// CLAW
// ===========================
function updateClaw() {
  clawArm.style.left   = (clawX - 1) + 'px';
  clawArm.style.height = armH + 'px';
}

// ===========================
// MOVEMENT — click
// ===========================
leftBtn.addEventListener('click', () => {
  if (isBusy) return;
  clawX = Math.max(CLAW_X_MIN + 12, clawX - ARM_STEP);
  updateClaw();
});

rightBtn.addEventListener('click', () => {
  if (isBusy) return;
  clawX = Math.min(CLAW_X_MAX - 12, clawX + ARM_STEP);
  updateClaw();
});

// ===========================
// MOVEMENT — hold
// ===========================
let holdInterval = null;

function startHold(dir) {
  if (isBusy) return;
  clearInterval(holdInterval);
  holdInterval = setInterval(() => {
    if (dir === 'left') clawX = Math.max(CLAW_X_MIN + 12, clawX - ARM_STEP / 2);
    else               clawX = Math.min(CLAW_X_MAX - 12, clawX + ARM_STEP / 2);
    updateClaw();
  }, 80);
}

function stopHold() { clearInterval(holdInterval); }

leftBtn.addEventListener('mousedown',  () => startHold('left'));
rightBtn.addEventListener('mousedown', () => startHold('right'));
leftBtn.addEventListener('touchstart',  e => { e.preventDefault(); startHold('left');  });
rightBtn.addEventListener('touchstart', e => { e.preventDefault(); startHold('right'); });

['mouseup', 'mouseleave', 'touchend'].forEach(ev => {
  leftBtn.addEventListener(ev,  stopHold);
  rightBtn.addEventListener(ev, stopHold);
});

// ===========================
// GRAB
// ===========================
grabBtn.addEventListener('click', doGrab);

function doGrab() {
  if (isBusy) return;
  isBusy = true;
  attempts++;
  document.getElementById('attempts').textContent = attempts;
  setBtnsDisabled(true);
  statusMsg.textContent = "¡Bajando la garra...";

  // Find the nearest heart horizontally to aim for its Y
  let targetH = GLASS_H - 50;
  let bestHeart = null;
  let bestDX = Infinity;
  hearts.forEach(h => {
    if (!h.alive) return;
    const dx = Math.abs(clawX - (h.x + 18));
    if (dx < bestDX) { bestDX = dx; bestHeart = h; }
  });
  // Drop claw down to the heart's Y position (+offset for claw tip)
  if (bestHeart) {
    targetH = Math.max(bestHeart.y + 30, 80);
  }

  let h = armH;
  const dropInterval = setInterval(() => {
    h = Math.min(h + 7, targetH);
    armH = h;
    updateClaw();
    if (h >= targetH) {
      clearInterval(dropInterval);
      tryGrab();
    }
  }, 16);
}

function tryGrab() {
  clawArm.classList.add('grabbing');
  statusMsg.textContent = "Intentando agarrar...";

  const clawTipX = clawX;
  const clawTipY = armH + 18;

  // Find nearest alive heart
  let closest     = null;
  let closestDist = Infinity;

  hearts.forEach(h => {
    if (!h.alive) return;
    const dist = Math.sqrt((clawTipX - (h.x + 18)) ** 2 + (clawTipY - (h.y + 18)) ** 2);
    if (dist < closestDist) { closestDist = dist; closest = h; }
  });

  setTimeout(() => {
    if (closest && closestDist < 55) {
      closest.alive = false;
      closest.el.classList.add('grabbed');
      statusMsg.textContent = "¡Agarrado! 💕 Subiendo...";
      setTimeout(() => retractClaw(true, closest), 300);
    } else {
      statusMsg.textContent = "Casi... ¡inténtalo de nuevo!";
      setTimeout(() => retractClaw(false, null), 300);
    }
  }, 400);
}

function retractClaw(success, heartObj) {
  let h = armH;

  const retractInterval = setInterval(() => {
    h = Math.max(h - 8, 60);
    armH = h;
    updateClaw();

    if (success && heartObj) {
      heartObj.el.style.left = (clawX - 14) + 'px';
      heartObj.el.style.top  = (h - 20) + 'px';
    }

    if (h <= 60) {
      clearInterval(retractInterval);
      clawArm.classList.remove('grabbing');
      success && heartObj ? dropHeartOut(heartObj) : finishTurn();
    }
  }, 16);
}

function dropHeartOut(heartObj) {
  heartObj.el.style.transition = 'top 0.5s ease-in, opacity 0.5s';
  heartObj.el.style.top        = (GLASS_H - 30) + 'px';
  heartObj.el.style.opacity    = '0';

  setTimeout(() => {
    heartObj.el.remove();
    caughtCount++;
    document.getElementById('caught').textContent      = caughtCount;
    document.getElementById('caughtBadge').textContent = caughtCount;
    spawnConfetti();
    showNote();
  }, 500);
}

function finishTurn() {
  isBusy = false;
  setBtnsDisabled(false);

  const alive = hearts.filter(h => h.alive);
  if (alive.length === 0) {
    statusMsg.textContent = "¡Atrapaste todos! 🎉";
    setBtnsDisabled(true);
    setTimeout(() => {
      spawnConfetti();
      spawnConfetti();
      showFinalLetter();
    }, 600);
  }
}

// ===========================
// NOTE MODAL
// ===========================
function showNote() {
  if (usedNotes.length === notes.length) usedNotes = [];

  const available = notes.filter((_, i) => !usedNotes.includes(i));
  const idx       = notes.indexOf(available[Math.floor(Math.random() * available.length)]);
  usedNotes.push(idx);

  const note = notes[idx];
  noteHeart.textContent  = note.heart;
  noteText.textContent   = note.text;
  noteCorner.textContent = `nota #${caughtCount}`;
  noteOverlay.classList.add('show');
}

noteClose.addEventListener('click', () => {
  noteOverlay.classList.remove('show');
  setTimeout(finishTurn, 300);
});

// ===========================
// FINAL LETTER
// ===========================
function showFinalLetter() {
  const allHearts = ["❤️","💖","💗","💝","💓","🩷","💘","💕","❣️","💞"];
  document.getElementById('letterHeartsRow').textContent = allHearts.join('');
  document.getElementById('letterOverlay').classList.add('show');
}

document.getElementById('letterClose').addEventListener('click', () => {
  document.getElementById('letterOverlay').classList.remove('show');
  // Reset game
  setTimeout(() => {
    caughtCount = 0;
    attempts    = 0;
    usedNotes   = [];
    document.getElementById('caught').textContent      = 0;
    document.getElementById('caughtBadge').textContent = 0;
    document.getElementById('attempts').textContent    = 0;
    statusMsg.textContent = "Mueve la garra y atrapa un corazón 💝";
    setBtnsDisabled(false);
    spawnHearts(10);
  }, 300);
});

// ===========================
// CONFETTI
// ===========================
function spawnConfetti() {
  const colors  = ['#ff6b9d','#ff3860','#ffaec4','#ffd6e0','#e63f7a','#ffffff'];
  const symbols = ['❤','💕','✨','🌸'];

  for (let i = 0; i < 30; i++) {
    const conf = document.createElement('div');
    conf.classList.add('confetti-piece');
    conf.style.left             = (Math.random() * 100) + 'vw';
    conf.style.top              = '-10px';
    conf.style.animationDelay    = (Math.random() * 0.8) + 's';
    conf.style.animationDuration = (1 + Math.random()) + 's';
    conf.style.transform         = `rotate(${Math.random() * 180}deg)`;

    if (Math.random() > 0.5) {
      conf.textContent    = symbols[Math.floor(Math.random() * symbols.length)];
      conf.style.background = 'none';
      conf.style.fontSize   = '1rem';
    } else {
      conf.style.background = colors[Math.floor(Math.random() * colors.length)];
    }

    document.body.appendChild(conf);
    setTimeout(() => conf.remove(), 2200);
  }
}

// ===========================
// BACKGROUND FLOATING HEARTS
// ===========================
function spawnBgHearts() {
  const bg     = document.getElementById('bgHearts');
  const emojis = ['❤','💖','💝','💗','💓','🩷'];

  for (let i = 0; i < 14; i++) {
    const el = document.createElement('div');
    el.classList.add('bg-heart');
    el.textContent             = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left              = (Math.random() * 100) + 'vw';
    el.style.animationDuration = (8 + Math.random() * 10) + 's';
    el.style.animationDelay    = (Math.random() * 10) + 's';
    el.style.fontSize          = (1 + Math.random()) + 'rem';
    bg.appendChild(el);
  }
}

// ===========================
// HELPERS
// ===========================
function setBtnsDisabled(v) {
  leftBtn.disabled  = v;
  rightBtn.disabled = v;
  grabBtn.disabled  = v;
}

// ===========================
// KEYBOARD
// ===========================
document.addEventListener('keydown', e => {
  if (isBusy) return;
  if (e.key === 'ArrowLeft')              { clawX = Math.max(CLAW_X_MIN + 12, clawX - ARM_STEP); updateClaw(); }
  if (e.key === 'ArrowRight')             { clawX = Math.min(CLAW_X_MAX - 12, clawX + ARM_STEP); updateClaw(); }
  if (e.key === ' ' || e.key === 'Enter') { doGrab(); }
});

// ===========================
// INIT
// ===========================
spawnBgHearts();
spawnHearts(10);
updateClaw();