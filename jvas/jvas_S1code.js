// ═══════════════════════════════════════════════════════════════
//  AR Sputum Extraction Training · Stage 1
//  jvas_S1code.js
//
//  Flow:
//    Dwell 2s on card  →  openItemPanel()
//    Close panel (✕ / fist)  →  closeItemPanel()  →  playItemVideo()
//    Video ONLY closes itself when finished  →  showInventoryTable()
//
//  Mirror fix:
//    <video>  : CSS scaleX(-1)  → natural mirror for user
//    <canvas> : JS ctx.scale(-1,1)  → landmarks match screen
//    Hit-test : landmark X flipped (1 - lm.x)  → correct side
// ═══════════════════════════════════════════════════════════════

'use strict';

// ───────────────────────────────────────────────────────────────
//  ITEM DATA
// ───────────────────────────────────────────────────────────────
const ITEMS = {
  expectorant: {
    key:      'expectorant',
    icon:     '💊',
    imgFile:  'Expectorant_spray.png',
    videoSrc: '../Item/Expectorant_spray.mp4',
    name:     { en: 'Expectorant Spray',      zh: '祛痰噴霧'    },
    subtitle: { en: 'Loosens thick mucus',     zh: '稀釋濃稠黏液' },
    steps: {
      en: [
        'Shake the canister well before use.',
        'Remove the cap and hold the inhaler upright.',
        'Exhale fully, then place mouthpiece between lips.',
        'Press down firmly and inhale slowly and deeply.',
        'Hold breath for 10 seconds, then exhale slowly.',
      ],
      zh: [
        '使用前充分搖勻噴霧罐。',
        '移除蓋子並垂直握持吸入器。',
        '完全呼氣後，將吸嘴放入嘴唇之間。',
        '用力按下並緩慢深吸氣。',
        '屏住呼吸 10 秒，然後緩慢呼氣。',
      ],
    },
  },
  glove: {
    key:      'glove',
    icon:     '🧤',
    imgFile:  'Glove.png',
    videoSrc: '../Item/Glove_video.mp4',
    name:     { en: 'Protective Glove',        zh: '防護手套'    },
    subtitle: { en: 'PPE · Infection control', zh: '個人防護 · 感染控制' },
    steps: {
      en: [
        'Check glove packaging for damage or expiry date.',
        'Select the correct glove size for the caregiver.',
        'Open the package without touching the inner surface.',
        'Don gloves using aseptic non-touch technique.',
        'Inspect for tears or holes before proceeding.',
      ],
      zh: [
        '檢查手套包裝是否損壞或過期。',
        '為護理人員選擇正確的手套尺寸。',
        '打開包裝時不要觸碰內表面。',
        '使用無菌不接觸技術戴上手套。',
        '繼續操作前檢查是否有撕裂或破洞。',
      ],
    },
  },
  suction: {
    key:      'suction',
    icon:     '🔧',
    imgFile:  'suction_machine.png',
    videoSrc: '../Item/Suction_machine_video.mp4',
    name:     { en: 'Suction Machine',          zh: '抽痰機'    },
    subtitle: { en: 'Negative pressure device', zh: '負壓裝置'  },
    steps: {
      en: [
        'Place the machine on a stable, flat surface.',
        'Connect suction tubing firmly to the machine port.',
        'Set negative pressure to prescribed level (80–120 mmHg).',
        'Test suction by briefly occluding the tube end.',
        'Ensure the collection canister is securely attached.',
      ],
      zh: [
        '將機器放置在穩定的平面上。',
        '將抽吸管牢固地連接到機器端口。',
        '將負壓設置為處方水平（80–120 mmHg）。',
        '短暫堵塞管端以測試吸力。',
        '確保收集罐安全連接。',
      ],
    },
  },
  tube: {
    key:      'tube',
    icon:     '🩺',
    imgFile:  'Suction_tube.png',
    videoSrc: '../Item/suction_tube_video.mp4',
    name:     { en: 'Suction Catheter',         zh: '抽痰導管'  },
    subtitle: { en: 'Direct airway clearance',  zh: '直接清除氣道' },
    steps: {
      en: [
        'Select appropriate catheter size (Fr 12–16 for adults).',
        'Open sterile packaging using aseptic technique.',
        'Connect catheter to the suction machine tubing.',
        'Lubricate the tip with sterile water or saline.',
        'Insert gently — do not apply suction until positioned.',
      ],
      zh: [
        '選擇合適的導管尺寸（成人 Fr 12–16）。',
        '以無菌方式打開無菌包裝。',
        '將導管連接到抽痰機管道。',
        '用無菌水或生理鹽水潤滑管尖。',
        '輕輕插入，定位前不施加吸力。',
      ],
    },
  },
};

const ITEM_KEYS = Object.keys(ITEMS);

// ───────────────────────────────────────────────────────────────
//  LANGUAGE STRINGS
// ───────────────────────────────────────────────────────────────
const UI = {
  en: {
    headerTitle:  'AR Sputum Extraction Training',
    headerSub:    'Elderly Care · Virtual Inventory Table · Stage 1',
    tableTitle:   'Virtual Inventory Table',
    tableSub:     'Point your index finger at an item and hold for 2 seconds',
    tsbLabel:     'QUICK ACCESS',
    tsbHint:      'Click any item to open directly',
    tsbSkipAll:   'Skip All',
    instruction:  '👆 Hover 2s = Open  |  ✊ Fist = Close panel',
    panelFooter:  '✊ Fist to close · Video plays automatically',
    stepsTitle:   '📋 Preparation Steps',
    statusStart:  'Starting camera…',
    statusReady:  'Camera active 📷',
    statusHand:   'Hand detected ✋',
    statusNone:   'Show your hand',
    statusErr:    'Camera error ⚠️',
    toastRead:    'marked as read ✅',
    toastAll:     '🎉 All items completed!',
    langToggle:   '🌐 中文',
  },
  zh: {
    headerTitle:  'AR 抽痰訓練',
    headerSub:    '長者護理 · 虛擬物品台 · 第一階段',
    tableTitle:   '虛擬物品台',
    tableSub:     '將食指指向物品並保持靜止 2 秒',
    tsbLabel:     '快速存取',
    tsbHint:      '點擊任何物品直接開啟',
    tsbSkipAll:   '全部跳過',
    instruction:  '👆 懸停 2 秒 = 開啟  |  ✊ 握拳 = 關閉面板',
    panelFooter:  '✊ 握拳關閉 · 將自動播放影片',
    stepsTitle:   '📋 準備步驟',
    statusStart:  '啟動相機中…',
    statusReady:  '相機已啟動 📷',
    statusHand:   '偵測到手部 ✋',
    statusNone:   '請展示您的手',
    statusErr:    '相機錯誤 ⚠️',
    toastRead:    '已標記為已讀 ✅',
    toastAll:     '🎉 所有物品已完成！',
    langToggle:   '🌐 EN',
  },
};

// ───────────────────────────────────────────────────────────────
//  STATE
// ───────────────────────────────────────────────────────────────
let lang           = 'en';
let currentItemKey = null;
let videoOpen      = false;       // true while video is playing
let progressRAF    = null;
let toastTimer     = null;
const readSet      = new Set();

// ───────────────────────────────────────────────────────────────
//  DOM REFS
// ───────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

const mainHeader       = $('mainHeader');
const tableWrap        = $('tableWrap');
const infoPanel        = $('infoPanel');
const videoOverlay     = $('videoOverlay');
const itemVideo        = $('itemVideo');
const videoSource      = itemVideo?.querySelector('source');
const videoProgressBar = $('videoProgressBar');
const panelCloseBtn    = $('panelCloseBtn');
const panelIcon        = $('panelIcon');
const panelTitle       = $('panelTitle');
const panelSubtitle    = $('panelSubtitle');
const panelBody        = $('panelBody');
const panelFooterHint  = $('panelFooterHint');
const dwellRing        = $('dwellRing');
const dwellRingFill    = $('dwellRingFill');
const toast            = $('toast');
const toastIcon        = $('toastIcon');
const toastMsg         = $('toastMsg');
const statusDot        = $('statusDot');
const statusText       = $('statusText');
const videoEl          = $('video');
const canvasEl         = $('canvas');
const ctx              = canvasEl?.getContext('2d');

const barEls = {};
ITEM_KEYS.forEach(k => { barEls[k] = $(`bar-${k}`); });

// ───────────────────────────────────────────────────────────────
//  HELPERS
// ───────────────────────────────────────────────────────────────
function setText(id, val) {
  const el = $(id);
  if (el) el.textContent = val;
}

function showToast(icon, msg, ms = 2600) {
  if (!toast) return;
  clearTimeout(toastTimer);
  if (toastIcon) toastIcon.textContent = icon;
  if (toastMsg)  toastMsg.textContent  = msg;
  toast.classList.remove('hidden');
  toastTimer = setTimeout(() => toast.classList.add('hidden'), ms);
}

function setStatus(color, msg) {
  if (statusDot)  statusDot.style.background = color;
  if (statusText) statusText.textContent = msg;
}

// ───────────────────────────────────────────────────────────────
//  LANGUAGE
// ───────────────────────────────────────────────────────────────
function applyLang(l) {
  lang = l;
  const L = UI[l];
  setText('headerTitle',    L.headerTitle);
  setText('headerSub',      L.headerSub);
  setText('tableTitle',     L.tableTitle);
  setText('tableSub',       L.tableSub);
  setText('tsbLabel',       L.tsbLabel);
  setText('tsbHint',        L.tsbHint);
  setText('tsbSkipAllText', L.tsbSkipAll);
  setText('instructionPill',L.instruction);
  setText('langBadge',      L.langToggle);
  if (panelFooterHint) panelFooterHint.textContent = L.panelFooter;

  ITEM_KEYS.forEach(k => {
    setText(`cname-${k}`, ITEMS[k].name[l]);
    setText(`chint-${k}`, ITEMS[k].subtitle[l]);
    const tab = $(`tsb-${k}`);
    if (tab) tab.textContent = ITEMS[k].name[l];
  });

  if (currentItemKey && infoPanel && !infoPanel.classList.contains('hidden')) {
    populatePanel(currentItemKey);
  }
}

// ───────────────────────────────────────────────────────────────
//  PROGRESS
// ───────────────────────────────────────────────────────────────
function markRead(key) {
  if (readSet.has(key)) return;
  readSet.add(key);

  $(`pi-${key}`)?.classList.add('read');
  $(`badge-${key}`)?.classList.add('done');
  $(`card-${key}`)?.classList.add('card-read');

  setText('progCount', `${readSet.size} / 4`);
  showToast('✅', `${ITEMS[key].name[lang]} ${UI[lang].toastRead}`);

  if (readSet.size === ITEM_KEYS.length) {
    setTimeout(() => showToast('🎉', UI[lang].toastAll, 3500), 1400);
  }
}

// ───────────────────────────────────────────────────────────────
//  PANEL
// ───────────────────────────────────────────────────────────────
function populatePanel(key) {
  const item  = ITEMS[key];
  const steps = item.steps[lang];
  const L     = UI[lang];

  if (panelIcon)       panelIcon.textContent       = item.icon;
  if (panelTitle)      panelTitle.textContent       = item.name[lang];
  if (panelSubtitle)   panelSubtitle.textContent    = item.subtitle[lang];
  if (panelFooterHint) panelFooterHint.textContent  = L.panelFooter;

  if (panelBody) {
    panelBody.innerHTML = `
      <div class="panel-item-preview">
        <img src="../Item/${item.imgFile}"
             alt="${item.name[lang]}"
             class="panel-preview-img"
             onerror="this.style.display='none';
                      this.nextElementSibling.style.display='flex'"/>
        <div class="panel-preview-fallback" style="display:none">${item.icon}</div>
      </div>
      <p class="panel-steps-title">${L.stepsTitle}</p>
      <ol class="panel-steps-list">
        ${steps.map((s, i) => `
          <li class="panel-step-item">
            <span class="panel-step-num">${i + 1}</span>
            <span class="panel-step-text">${s}</span>
          </li>`).join('')}
      </ol>`;
  }
}

function openItemPanel(key) {
  if (!ITEMS[key]) return;
  currentItemKey = key;

  tableWrap?.classList.add('hidden');
  populatePanel(key);
  infoPanel?.classList.remove('hidden');
}

function closeItemPanel() {
  if (!currentItemKey) return;
  const key = currentItemKey;

  infoPanel?.classList.add('hidden');
  markRead(key);

  // → play video (no skip allowed)
  playItemVideo(key);
}

// ───────────────────────────────────────────────────────────────
//  VIDEO  — auto-close only, NO user skip
// ───────────────────────────────────────────────────────────────
function playItemVideo(key) {
  const item = ITEMS[key];
  if (!item?.videoSrc || !videoOverlay || !itemVideo || !videoSource) {
    showInventoryTable();
    return;
  }

  // Hide ALL other UI — only video overlay remains
  mainHeader?.classList.add('header--hidden');
  tableWrap?.classList.add('hidden');
  infoPanel?.classList.add('hidden');
  dwellRing?.classList.add('hidden');
  toast?.classList.add('hidden');          // hide any toast too

  // Reset progress bar
  if (videoProgressBar) videoProgressBar.style.width = '0%';

  // Load source
  videoSource.src = item.videoSrc;
  itemVideo.load();

  // Show overlay
  videoOverlay.classList.remove('hidden');
  videoOpen = true;

  // Play
  itemVideo.play().catch(err => {
    console.warn('Autoplay blocked:', err);
    // If autoplay fails, still wait for user interaction
  });

  // Progress bar via rAF
  cancelAnimationFrame(progressRAF);
  (function tick() {
    if (!videoOpen) return;
    if (itemVideo.duration && videoProgressBar) {
      videoProgressBar.style.width =
        `${(itemVideo.currentTime / itemVideo.duration) * 100}%`;
    }
    progressRAF = requestAnimationFrame(tick);
  })();

  // ── ONLY close when video naturally ends ──────────────────────
  itemVideo.onended = () => {
    _stopVideoInternal();
    showInventoryTable();
  };
}

// Internal stop — called ONLY by onended, never by user action
function _stopVideoInternal() {
  cancelAnimationFrame(progressRAF);
  progressRAF = null;

  if (itemVideo) {
    itemVideo.pause();
    itemVideo.currentTime = 0;
    itemVideo.onended     = null;
  }
  if (videoSource)      videoSource.src = '';
  if (itemVideo)        itemVideo.load();
  if (videoProgressBar) videoProgressBar.style.width = '0%';

  videoOverlay?.classList.add('hidden');
  videoOpen = false;
}

// ───────────────────────────────────────────────────────────────
//  INVENTORY TABLE
// ───────────────────────────────────────────────────────────────
function showInventoryTable() {
  infoPanel?.classList.add('hidden');
  videoOverlay?.classList.add('hidden');
  mainHeader?.classList.remove('header--hidden');
  tableWrap?.classList.remove('hidden');
  currentItemKey = null;
}

// ───────────────────────────────────────────────────────────────
//  MEDIAPIPE — HANDS
// ───────────────────────────────────────────────────────────────
const DWELL_MS     = 2000;
const FIST_HOLD_MS = 700;
const RING_CIRCUM  = 113;   // 2π × r18

const dwellStart = {};
let   fistStart  = null;

// ── Mirror-corrected coordinate ─────────────────────────────────
// CSS mirrors <video> with scaleX(-1).
// MediaPipe X=0 is left of raw frame = right of mirrored screen.
// Flip: screenX = (1 - lm.x) * W
function lmToScreen(lm) {
  return {
    x: (1 - lm.x) * window.innerWidth,
    y: lm.y        * window.innerHeight,
  };
}

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// ── Fist detection ───────────────────────────────────────────────
function detectFist(lm) {
  const tipIds = [8, 12, 16, 20];
  const mcpIds = [5,  9, 13, 17];
  const wrist  = lmToScreen(lm[0]);
  let folded   = 0;
  tipIds.forEach((tip, i) => {
    const tipPt = lmToScreen(lm[tip]);
    const mcpPt = lmToScreen(lm[mcpIds[i]]);
    if (dist2D(tipPt, wrist) < dist2D(mcpPt, wrist) * 1.05) folded++;
  });
  return folded >= 4;
}

function getIndexTip(lm) {
  return lmToScreen(lm[8]);
}

// ── Reset dwell ──────────────────────────────────────────────────
function resetDwell() {
  ITEM_KEYS.forEach(k => {
    dwellStart[k] = null;
    if (barEls[k]) barEls[k].style.width = '0%';
  });
  if (dwellRing)     dwellRing.classList.add('hidden');
  if (dwellRingFill) dwellRingFill.style.strokeDashoffset = `${RING_CIRCUM}`;
}

// ── Gesture handler ──────────────────────────────────────────────
function handleGestures(lm) {
  const now = Date.now();

  // ── FIST — only works when video is NOT playing ───────────────
  if (detectFist(lm)) {
    if (!fistStart) fistStart = now;

    if (now - fistStart >= FIST_HOLD_MS) {
      fistStart = null;
      resetDwell();

      // Fist CANNOT close video — only close info panel
      if (!videoOpen && infoPanel && !infoPanel.classList.contains('hidden')) {
        closeItemPanel();
      }
      // If videoOpen: do nothing — video must finish on its own
    }
    resetDwell();
    return;
  }
  fistStart = null;

  // ── Dwell only when inventory table is visible ────────────────
  if (videoOpen) return;   // no interaction during video
  if (!tableWrap || tableWrap.classList.contains('hidden')) {
    resetDwell();
    return;
  }

  const tip = getIndexTip(lm);

  // Move dwell ring
  if (dwellRing) {
    dwellRing.classList.remove('hidden');
    dwellRing.style.left = `${tip.x}px`;
    dwellRing.style.top  = `${tip.y}px`;
  }

  let anyHover = false;

  ITEM_KEYS.forEach(k => {
    const card = document.getElementById(`card-${k}`);
    if (!card) return;

    const r = card.getBoundingClientRect();
    const inside =
      tip.x >= r.left && tip.x <= r.right &&
      tip.y >= r.top  && tip.y <= r.bottom;

    if (inside) {
      anyHover = true;
      if (!dwellStart[k]) dwellStart[k] = now;

      const pct = Math.min((now - dwellStart[k]) / DWELL_MS, 1);

      if (barEls[k]) barEls[k].style.width = `${pct * 100}%`;

      if (dwellRingFill) {
        dwellRingFill.style.strokeDashoffset =
          `${RING_CIRCUM - pct * RING_CIRCUM}`;
        dwellRingFill.style.stroke =
          pct >= 0.85 ? 'var(--green)' : 'var(--accent)';
      }

      if (pct >= 1) {
        dwellStart[k] = null;
        if (barEls[k]) barEls[k].style.width = '0%';
        if (dwellRingFill)
          dwellRingFill.style.strokeDashoffset = `${RING_CIRCUM}`;
        openItemPanel(k);
      }
    } else {
      dwellStart[k] = null;
      if (barEls[k]) barEls[k].style.width = '0%';
    }
  });

  if (!anyHover && dwellRingFill) {
    dwellRingFill.style.strokeDashoffset = `${RING_CIRCUM}`;
  }
}

// ───────────────────────────────────────────────────────────────
//  MEDIAPIPE SETUP
// ───────────────────────────────────────────────────────────────
if (typeof Hands !== 'undefined' && videoEl && canvasEl) {

  const hands = new Hands({
    locateFile: f =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`,
  });

  hands.setOptions({
    maxNumHands:             1,
    modelComplexity:         1,
    minDetectionConfidence:  0.72,
    minTrackingConfidence:   0.65,
  });

  hands.onResults(results => {
    if (!ctx) return;

    // Draw mirrored frame onto canvas
    canvasEl.width  = videoEl.videoWidth  || window.innerWidth;
    canvasEl.height = videoEl.videoHeight || window.innerHeight;
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

    ctx.save();
    ctx.translate(canvasEl.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(results.image, 0, 0, canvasEl.width, canvasEl.height);
    ctx.restore();

    if (results.multiHandLandmarks?.length > 0) {
      const lm = results.multiHandLandmarks[0];

      // Draw skeleton mirrored
      if (typeof drawConnectors !== 'undefined') {
        ctx.save();
        ctx.translate(canvasEl.width, 0);
        ctx.scale(-1, 1);
        drawConnectors(ctx, lm, HAND_CONNECTIONS,
          { color: 'rgba(0,232,122,0.75)', lineWidth: 2 });
        drawLandmarks(ctx, lm,
          { color: '#63b3ed', lineWidth: 1, radius: 3 });
        ctx.restore();
      }

      handleGestures(lm);
      setStatus('#00e87a', UI[lang].statusHand);

    } else {
      resetDwell();
      setStatus('#fbbf24', UI[lang].statusNone);
    }
  });

  if (typeof Camera !== 'undefined') {
    const cam = new Camera(videoEl, {
      onFrame: async () => { await hands.send({ image: videoEl }); },
      width:  1280,
      height: 720,
    });
    cam.start()
      .then(() => setStatus('#63b3ed', UI[lang].statusReady))
      .catch(err => {
        console.error(err);
        setStatus('#f87171', UI[lang].statusErr);
      });
  }

} else {
  console.warn('MediaPipe Hands not available.');
  setStatus('#f87171', 'MediaPipe not loaded ⚠️');
}

// ───────────────────────────────────────────────────────────────
//  DOM READY
// ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

  // ── Panel close button (✕) ───────────────────────────────────
  panelCloseBtn?.addEventListener('click', closeItemPanel);

  // ── Video overlay — block ALL click / touch events ───────────
  // Prevents any accidental skip or close by user
  videoOverlay?.addEventListener('click',      e => e.stopPropagation());
  videoOverlay?.addEventListener('touchstart', e => e.stopPropagation());
  videoOverlay?.addEventListener('touchend',   e => e.stopPropagation());
  videoOverlay?.addEventListener('pointerdown',e => e.stopPropagation());

  // ── Remove skip button from DOM entirely ─────────────────────
  const skipBtn = $('videoSkipBtn');
  if (skipBtn) skipBtn.remove();

  // ── Remove tap hint from DOM entirely ────────────────────────
  const tapHint = $('videoTapHint');
  if (tapHint) tapHint.remove();

  // ── Language toggle ──────────────────────────────────────────
  $('langBadge')?.addEventListener('click', () => {
    applyLang(lang === 'en' ? 'zh' : 'en');
  });

  // ── Build TSB quick-access tabs ──────────────────────────────
  const tsbTabs = $('tsbTabs');
  if (tsbTabs) {
    ITEM_KEYS.forEach(k => {
      const btn = document.createElement('button');
      btn.className   = 'tsb-tab';
      btn.id          = `tsb-${k}`;
      btn.textContent = ITEMS[k].name[lang];
      btn.addEventListener('click', () => openItemPanel(k));
      tsbTabs.appendChild(btn);
    });
  }

  // ── Skip all button ──────────────────────────────────────────
  $('tsbSkipAllBtn')?.addEventListener('click', () => {
    ITEM_KEYS.forEach(k => markRead(k));
  });

  // ── Apply initial language ───────────────────────────────────
  applyLang(lang);
});