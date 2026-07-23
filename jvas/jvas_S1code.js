// ═══════════════════════════════════════════════════════════════
//  AR Sputum Extraction Training · Stage 1
//  jvas_S1code.js
//
//  Flow:
//    Dwell 2s on card  →  openItemPanel()   (small info window)
//    Leave card area   →  closeItemPanel()  (window disappears)
//    ✊ Fist 700ms     →  closeItemPanel()  →  playItemVideo()
//    Video ends        →  showInventoryTable()
//
//  Mirror fix:
//    <video>  : CSS scaleX(-1)  → natural mirror for user
//    <canvas> : JS ctx.scale(-1,1) → landmarks match screen
//    Hit-test : landmark X flipped (1 - lm.x) → correct side
// ═══════════════════════════════════════════════════════════════

'use strict';

// ───────────────────────────────────────────────────────────────
//  ITEM DATA  (3 items only)
// ───────────────────────────────────────────────────────────────
const ITEMS = {
  expectorant: {
    key:      'expectorant',
    icon:     '💊',
    imgFile:  'Expectorant_spray.png',
    videoSrc: '../Item/Expectorant_spray.mp4',
    name:     { en: 'Expectorant Spray',   zh: '祛痰噴霧'    },
    subtitle: { en: 'Loosens thick mucus', zh: '稀釋濃稠黏液' },
    // What it does & when to use in suctioning
    function: {
      en: 'An expectorant spray helps thin and loosen thick, sticky mucus in the airways, making it easier to suction out. It reduces the viscosity of secretions so the suction catheter can clear the airway more effectively.',
      zh: '祛痰噴霧有助於稀釋和鬆動氣道中濃稠黏性的黏液，使其更容易被抽出。它降低分泌物的黏稠度，讓抽痰導管能更有效地清除氣道。',
    },
    whenToUse: {
      en: 'Use BEFORE suctioning when secretions are thick and difficult to clear. Administer 5–10 minutes prior to the procedure to allow time for the medication to take effect.',
      zh: '當分泌物濃稠難以清除時，在抽痰前使用。在操作前 5–10 分鐘給藥，讓藥物有時間發揮效果。',
    },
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
    name:     { en: 'Protective Glove',        zh: '防護手套'         },
    subtitle: { en: 'PPE · Infection control', zh: '個人防護 · 感染控制' },
    function: {
      en: 'Protective gloves act as a barrier between the caregiver and the patient\'s bodily fluids, preventing cross-contamination. Sterile gloves maintain aseptic technique during the suctioning procedure.',
      zh: '防護手套在護理人員和患者體液之間形成屏障，防止交叉污染。無菌手套在抽痰操作過程中維持無菌技術。',
    },
    whenToUse: {
      en: 'Don gloves BEFORE handling any suctioning equipment or touching the patient. Use sterile gloves when performing oropharyngeal or nasopharyngeal suctioning to prevent infection.',
      zh: '在處理任何抽痰設備或接觸患者之前戴上手套。進行口咽或鼻咽抽痰時使用無菌手套，以防止感染。',
    },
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
    name:     { en: 'Suction Machine',          zh: '抽痰機'   },
    subtitle: { en: 'Negative pressure device', zh: '負壓裝置' },
    function: {
      en: 'The suction machine generates negative pressure to mechanically remove secretions, mucus, and foreign material from the patient\'s airway. It is the core device for the suctioning procedure, ensuring the airway remains patent and clear.',
      zh: '抽痰機產生負壓，以機械方式從患者氣道中清除分泌物、黏液和異物。它是抽痰操作的核心設備，確保氣道保持暢通。',
    },
    whenToUse: {
      en: 'Use DURING suctioning when the patient cannot clear their own secretions. Set pressure to 80–120 mmHg for adults. Always test suction before inserting the catheter into the airway.',
      zh: '當患者無法自行清除分泌物時，在抽痰過程中使用。成人壓力設置為 80–120 mmHg。在將導管插入氣道之前，務必先測試吸力。',
    },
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
};

const ITEM_KEYS = Object.keys(ITEMS); // ['expectorant','glove','suction']

// ───────────────────────────────────────────────────────────────
//  LANGUAGE STRINGS
// ───────────────────────────────────────────────────────────────
const UI = {
  en: {
    headerTitle:   'AR Sputum Extraction Training',
    headerSub:     'Elderly Care · Virtual Inventory Table · Stage 1',
    tableTitle:    'Virtual Inventory Table',
    tableSub:      'Point your index finger at an item and hold for 2 seconds',
    instruction:   '👆 Hover 2s = Open  |  ✊ Fist = Close & Play Video',
    panelFunction: '⚙️ Function',
    panelWhen:     '⏰ When to Use in Suctioning',
    panelSteps:    '📋 Preparation Steps',
    panelFistHint: '✊ Make a fist to close & watch video',
    panelLeave:    '↩ Move away to dismiss',
    statusStart:   'Starting camera…',
    statusReady:   'Camera active 📷',
    statusHand:    'Hand detected ✋',
    statusNone:    'Show your hand',
    statusErr:     'Camera error ⚠️',
    toastRead:     'marked as read ✅',
    toastAll:      '🎉 All items completed!',
    langToggle:    '🌐 中文',
    progCount:     '0 / 3',
  },
  zh: {
    headerTitle:   'AR 抽痰訓練',
    headerSub:     '長者護理 · 虛擬物品台 · 第一階段',
    tableTitle:    '虛擬物品台',
    tableSub:      '將食指指向物品並保持靜止 2 秒',
    instruction:   '👆 懸停 2 秒 = 開啟  |  ✊ 握拳 = 關閉並播放影片',
    panelFunction: '⚙️ 功能說明',
    panelWhen:     '⏰ 抽痰時的使用時機',
    panelSteps:    '📋 準備步驟',
    panelFistHint: '✊ 握拳關閉並觀看影片',
    panelLeave:    '↩ 移開手指以關閉',
    statusStart:   '啟動相機中…',
    statusReady:   '相機已啟動 📷',
    statusHand:    '偵測到手部 ✋',
    statusNone:    '請展示您的手',
    statusErr:     '相機錯誤 ⚠️',
    toastRead:     '已標記為已讀 ✅',
    toastAll:      '🎉 所有物品已完成！',
    langToggle:    '🌐 EN',
    progCount:     '0 / 3',
  },
};

// ───────────────────────────────────────────────────────────────
//  STATE
// ───────────────────────────────────────────────────────────────
let lang           = 'en';
let currentItemKey = null;   // which item panel is open
let panelOpen      = false;  // info panel visible?
let videoOpen      = false;  // video overlay playing?
let progressRAF    = null;
let toastTimer     = null;
let panelHideTimer = null;   // debounce for leave-to-close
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

// Per-card dwell bar elements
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
//  LANGUAGE TOGGLE
// ───────────────────────────────────────────────────────────────
function applyLang(l) {
  lang = l;
  const L = UI[l];
  setText('headerTitle',    L.headerTitle);
  setText('headerSub',      L.headerSub);
  setText('tableTitle',     L.tableTitle);
  setText('tableSub',       L.tableSub);
  setText('instructionPill',L.instruction);
  setText('langBadge',      L.langToggle);
  setText('progCount',      `${readSet.size} / 3`);

  ITEM_KEYS.forEach(k => {
    setText(`cname-${k}`, ITEMS[k].name[l]);
    setText(`chint-${k}`, ITEMS[k].subtitle[l]);
  });

  // Re-populate panel if open
  if (panelOpen && currentItemKey) {
    populatePanel(currentItemKey);
  }
}

$('langBadge')?.addEventListener('click', () => {
  applyLang(lang === 'en' ? 'zh' : 'en');
});

// ───────────────────────────────────────────────────────────────
//  PROGRESS TRACKING
// ───────────────────────────────────────────────────────────────
function markRead(key) {
  if (readSet.has(key)) return;
  readSet.add(key);

  $(`pi-${key}`)?.classList.add('read');
  $(`badge-${key}`)?.classList.add('done');
  $(`card-${key}`)?.classList.add('card-read');

  setText('progCount', `${readSet.size} / 3`);
  showToast('✅', `${ITEMS[key].name[lang]} ${UI[lang].toastRead}`);

  if (readSet.size === ITEM_KEYS.length) {
    setTimeout(() => showToast('🎉', UI[lang].toastAll, 3500), 1400);
  }
}

// ───────────────────────────────────────────────────────────────
//  POPULATE INFO PANEL
// ───────────────────────────────────────────────────────────────
function populatePanel(key) {
  const item = ITEMS[key];
  const L    = UI[lang];

  if (panelIcon)     panelIcon.textContent     = item.icon;
  if (panelTitle)    panelTitle.textContent     = item.name[lang];
  if (panelSubtitle) panelSubtitle.textContent  = item.subtitle[lang];
  if (panelFooterHint) panelFooterHint.textContent = L.panelFistHint;

  if (panelBody) {
    panelBody.innerHTML = `
      <!-- Item image -->
      <div class="panel-item-preview">
        <img
          src="../Item/${item.imgFile}"
          alt="${item.name[lang]}"
          class="panel-preview-img"
          onerror="this.style.display='none';
                   this.nextElementSibling.style.display='flex'"
        />
        <div class="panel-preview-fallback" style="display:none">${item.icon}</div>
      </div>

      <!-- Function block -->
      <div class="panel-function-block">
        <p class="panel-section-title">${L.panelFunction}</p>
        <p class="panel-function-text">${item.function[lang]}</p>
      </div>

      <!-- When to use block -->
      <div class="panel-when-block">
        <p class="panel-section-title">${L.panelWhen}</p>
        <div class="panel-when-tag">${item.whenToUse[lang]}</div>
      </div>

      <!-- Preparation steps -->
      <p class="panel-section-title">${L.panelSteps}</p>
      <ol class="panel-steps-list">
        ${item.steps[lang].map((s, i) => `
          <li class="panel-step-item">
            <span class="panel-step-num">${i + 1}</span>
            <span class="panel-step-text">${s}</span>
          </li>`).join('')}
      </ol>

      <!-- Leave hint -->
      <p class="panel-leave-hint">${L.panelLeave}</p>
    `;
  }
}

// ───────────────────────────────────────────────────────────────
//  OPEN INFO PANEL  (called after 2s dwell)
// ───────────────────────────────────────────────────────────────
function openItemPanel(key) {
  if (!ITEMS[key] || videoOpen) return;
  clearTimeout(panelHideTimer);

  currentItemKey = key;
  panelOpen      = true;

  populatePanel(key);

  // Position panel near the hovered card
  positionPanelNearCard(key);

  infoPanel?.classList.remove('hidden');
  infoPanel?.classList.add('panel-enter');
  setTimeout(() => infoPanel?.classList.remove('panel-enter'), 350);

  // Highlight card
  ITEM_KEYS.forEach(k => $(`card-${k}`)?.classList.remove('card-active'));
  $(`card-${key}`)?.classList.add('card-active');
}

// Position the floating panel to the left of the card (or above on small screens)
function positionPanelNearCard(key) {
  if (!infoPanel) return;
  const card = $(`card-${key}`);
  if (!card) return;

  const cr  = card.getBoundingClientRect();
  const pw  = 380; // panel width (matches CSS)
  const gap = 14;

  let left = cr.left - pw - gap;
  let top  = cr.top;

  // If not enough room on left, go right
  if (left < 8) left = cr.right + gap;
  // Clamp vertically
  const maxTop = window.innerHeight - 520;
  if (top > maxTop) top = maxTop;
  if (top < 80)     top = 80;

  infoPanel.style.left = `${left}px`;
  infoPanel.style.top  = `${top}px`;
}

// ───────────────────────────────────────────────────────────────
//  CLOSE INFO PANEL
//  - called by: fist gesture, close button, or leave-card
//  - fistClose=true  → also plays video
//  - fistClose=false → just dismisses panel (leave area)
// ───────────────────────────────────────────────────────────────
function closeItemPanel(fistClose = false) {
  if (!panelOpen) return;

  const key = currentItemKey;
  panelOpen = false;

  // Animate out
  infoPanel?.classList.add('panel-exit');
  setTimeout(() => {
    infoPanel?.classList.add('hidden');
    infoPanel?.classList.remove('panel-exit');
  }, 200);

  // Remove card highlight
  ITEM_KEYS.forEach(k => $(`card-${k}`)?.classList.remove('card-active'));

  if (fistClose && key) {
    markRead(key);
    playItemVideo(key);
  }

  currentItemKey = null;
}

// ───────────────────────────────────────────────────────────────
//  VIDEO OVERLAY  — auto-close only, NO user skip
// ───────────────────────────────────────────────────────────────
function playItemVideo(key) {
  const item = ITEMS[key];
  if (!item?.videoSrc || !videoOverlay || !itemVideo || !videoSource) {
    showInventoryTable();
    return;
  }

  // Hide all UI except video overlay
  mainHeader?.classList.add('header--hidden');
  tableWrap?.classList.add('hidden');
  infoPanel?.classList.add('hidden');
  dwellRing?.classList.add('hidden');
  toast?.classList.add('hidden');

  if (videoProgressBar) videoProgressBar.style.width = '0%';

  videoSource.src = item.videoSrc;
  itemVideo.load();
  videoOverlay.classList.remove('hidden');
  videoOpen = true;

  itemVideo.play().catch(err => {
    console.warn('Autoplay blocked:', err);
    // Show a tap-to-play hint if needed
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

  // Only close when video naturally ends
  itemVideo.onended = () => {
    _stopVideoInternal();
    showInventoryTable();
  };
}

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
//  SHOW INVENTORY TABLE
// ───────────────────────────────────────────────────────────────
function showInventoryTable() {
  infoPanel?.classList.add('hidden');
  videoOverlay?.classList.add('hidden');
  mainHeader?.classList.remove('header--hidden');
  tableWrap?.classList.remove('hidden');
  dwellRing?.classList.remove('hidden');
  currentItemKey = null;
  panelOpen      = false;
}

// ───────────────────────────────────────────────────────────────
//  CLOSE BUTTON (manual click)
// ───────────────────────────────────────────────────────────────
panelCloseBtn?.addEventListener('click', () => closeItemPanel(true));

// ───────────────────────────────────────────────────────────────
//  QUICK-ACCESS TABS (click to open directly)
// ───────────────────────────────────────────────────────────────
ITEM_KEYS.forEach(k => {
  $(`tsb-${k}`)?.addEventListener('click', () => openItemPanel(k));
});

// Skip All button
$('tsbSkipAllBtn')?.addEventListener('click', () => {
  ITEM_KEYS.forEach(k => markRead(k));
});

// ───────────────────────────────────────────────────────────────
//  CARD MOUSE EVENTS (fallback for non-hand interaction)
// ───────────────────────────────────────────────────────────────
ITEM_KEYS.forEach(k => {
  const card = $(`card-${k}`);
  if (!card) return;

  let mouseTimer = null;

  card.addEventListener('mouseenter', () => {
    if (videoOpen) return;
    mouseTimer = setTimeout(() => openItemPanel(k), 600);
    // Show dwell bar fill on hover
    if (barEls[k]) barEls[k].style.width = '100%';
  });

  card.addEventListener('mouseleave', () => {
    clearTimeout(mouseTimer);
    if (barEls[k]) barEls[k].style.width = '0%';
    // Debounce close — give user time to move to panel
    clearTimeout(panelHideTimer);
    panelHideTimer = setTimeout(() => {
      if (currentItemKey === k && panelOpen) {
        closeItemPanel(false); // leave-to-close, no video
      }
    }, 400);
  });
});

// Keep panel open when mouse is inside it
infoPanel?.addEventListener('mouseenter', () => {
  clearTimeout(panelHideTimer);
});
infoPanel?.addEventListener('mouseleave', () => {
  clearTimeout(panelHideTimer);
  panelHideTimer = setTimeout(() => {
    if (panelOpen) closeItemPanel(false);
  }, 300);
});

// ───────────────────────────────────────────────────────────────
//  MEDIAPIPE — HAND TRACKING
// ───────────────────────────────────────────────────────────────
const DWELL_MS     = 2000;   // hold 2s to open panel
const FIST_HOLD_MS = 700;    // hold fist 700ms to close & play
const LEAVE_MS     = 400;    // ms after leaving card before closing
const RING_CIRCUM  = 113;    // 2π × r18 (SVG circle circumference)

// Per-item dwell tracking
const dwellStart = {};  // { key: timestamp }
let   fistStart  = null;
let   handLeaveTimer = null;
let   lastHoveredKey = null;

// ── Mirror-corrected coordinate ──────────────────────────────────
// CSS mirrors <video> with scaleX(-1).
// MediaPipe X=0 = left of raw frame = right of mirrored screen.
// Flip: screenX = (1 - lm.x) * canvasWidth
function lmToScreen(lm) {
  return {
    x: (1 - lm.x) * canvasEl.width,
    y: lm.y        * canvasEl.height,
  };
}

// ── Fist detection ───────────────────────────────────────────────
// Fingertips (8,12,16,20) close to wrist (0) = fist
function isFist(lms) {
  const wrist = lmToScreen(lms[0]);
  const tips  = [8, 12, 16, 20].map(i => lmToScreen(lms[i]));
  const mcp   = [5,  9, 13, 17].map(i => lmToScreen(lms[i]));

  let folded = 0;
  tips.forEach((tip, i) => {
    const distTip = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
    const distMcp = Math.hypot(mcp[i].x - wrist.x, mcp[i].y - wrist.y);
    if (distTip < distMcp + 18) folded++;
  });
  return folded >= 3;
}

// ── Card hit-test ────────────────────────────────────────────────
// Returns item key if index fingertip is over that card, else null
function getHoveredCard(sx, sy) {
  for (const k of ITEM_KEYS) {
    const card = $(`card-${k}`);
    if (!card) continue;
    const r = card.getBoundingClientRect();
    // Expand hit area slightly for easier targeting
    if (sx >= r.left - 10 && sx <= r.right  + 10 &&
        sy >= r.top  - 10 && sy <= r.bottom + 10) {
      return k;
    }
  }
  return null;
}

// ── Main gesture handler ─────────────────────────────────────────
function handleGestures(results) {
  // Resize canvas to match video element
  if (canvasEl) {
    canvasEl.width  = videoEl?.offsetWidth  || window.innerWidth;
    canvasEl.height = videoEl?.offsetHeight || window.innerHeight;
  }
  ctx?.clearRect(0, 0, canvasEl.width, canvasEl.height);

  // ── No hand detected ──
  if (!results.multiHandLandmarks?.length) {
    setStatus('#f5c842', UI[lang].statusNone);
    dwellRing?.classList.add('hidden');

    // Reset all dwell bars
    ITEM_KEYS.forEach(k => {
      if (barEls[k]) barEls[k].style.width = '0%';
      delete dwellStart[k];
    });

    // Leave-to-close if panel open
    if (panelOpen && !handLeaveTimer) {
      handLeaveTimer = setTimeout(() => {
        if (panelOpen) closeItemPanel(false);
        handLeaveTimer = null;
      }, LEAVE_MS);
    }

    fistStart    = null;
    lastHoveredKey = null;
    return;
  }

  clearTimeout(handLeaveTimer);
  handLeaveTimer = null;
  setStatus('#10e87c', UI[lang].statusHand);

  const lms = results.multiHandLandmarks[0];

  // ── Draw skeleton (mirrored) ──
  if (ctx) {
    ctx.save();
    ctx.scale(-1, 1);
    ctx.translate(-canvasEl.width, 0);
    if (typeof drawConnectors !== 'undefined') {
      drawConnectors(ctx, lms, HAND_CONNECTIONS, {
        color: 'rgba(79,158,255,0.45)', lineWidth: 1.5,
      });
    }
    if (typeof drawLandmarks !== 'undefined') {
      drawLandmarks(ctx, lms, {
        color: 'rgba(79,158,255,0.9)',
        fillColor: 'rgba(79,158,255,0.3)',
        lineWidth: 1,
        radius: 3,
      });
    }
    ctx.restore();
  }

  // ── Block all gesture input while video is playing ──
  if (videoOpen) return;

  // ── Index fingertip (landmark 8) ──
  const tip = lmToScreen(lms[8]);

  // ── Show dwell ring at fingertip ──
  if (dwellRing) {
    dwellRing.classList.remove('hidden');
    dwellRing.style.left = `${tip.x}px`;
    dwellRing.style.top  = `${tip.y}px`;
  }

  // ── Fist detection ──
  if (isFist(lms)) {
    if (!fistStart) fistStart = Date.now();
    const fistElapsed = Date.now() - fistStart;

    // Pulse ring red while fisting
    if (dwellRingFill) dwellRingFill.style.stroke = '#f87171';

    if (fistElapsed >= FIST_HOLD_MS && panelOpen) {
      fistStart = null;
      closeItemPanel(true); // close + play video
    }
    return; // skip dwell logic while fisting
  } else {
    fistStart = null;
    if (dwellRingFill) dwellRingFill.style.stroke = '';
  }

  // ── Card hover & dwell ──
  const hoveredKey = getHoveredCard(tip.x, tip.y);

  if (hoveredKey) {
    clearTimeout(handLeaveTimer);
    handLeaveTimer = null;

    // New card — reset other cards' dwell
    if (hoveredKey !== lastHoveredKey) {
      ITEM_KEYS.forEach(k => {
        if (k !== hoveredKey) {
          if (barEls[k]) barEls[k].style.width = '0%';
          delete dwellStart[k];
        }
      });
      lastHoveredKey = hoveredKey;
    }

    // Start dwell timer for this card
    if (!dwellStart[hoveredKey]) dwellStart[hoveredKey] = Date.now();
    const elapsed = Date.now() - dwellStart[hoveredKey];
    const pct     = Math.min(elapsed / DWELL_MS, 1);

    // Update dwell bar on card
    if (barEls[hoveredKey]) barEls[hoveredKey].style.width = `${pct * 100}%`;

    // Update dwell ring progress
    if (dwellRingFill) {
      dwellRingFill.style.strokeDashoffset = `${RING_CIRCUM * (1 - pct)}`;
    }

    // Trigger open at 100%
    if (pct >= 1 && !panelOpen) {
      delete dwellStart[hoveredKey];
      if (barEls[hoveredKey]) barEls[hoveredKey].style.width = '0%';
      openItemPanel(hoveredKey);
    }

  } else {
    // Finger not over any card
    lastHoveredKey = null;
    ITEM_KEYS.forEach(k => {
      if (barEls[k]) barEls[k].style.width = '0%';
      delete dwellStart[k];
    });
    if (dwellRingFill) {
      dwellRingFill.style.strokeDashoffset = `${RING_CIRCUM}`;
    }

    // Leave-to-close debounce
    if (panelOpen && !handLeaveTimer) {
      handLeaveTimer = setTimeout(() => {
        if (panelOpen) closeItemPanel(false);
        handLeaveTimer = null;
      }, LEAVE_MS);
    }
  }
}

// ───────────────────────────────────────────────────────────────
//  MEDIAPIPE HANDS SETUP
// ───────────────────────────────────────────────────────────────
function initMediaPipe() {
  if (typeof Hands === 'undefined') {
    console.warn('MediaPipe Hands not loaded.');
    setStatus('#f87171', UI[lang].statusErr);
    return;
  }

  const hands = new Hands({
    locateFile: f =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`,
  });

  hands.setOptions({
    maxNumHands:            1,
    modelComplexity:        1,
    minDetectionConfidence: 0.75,
    minTrackingConfidence:  0.55,
  });

  hands.onResults(handleGestures);

  if (typeof Camera !== 'undefined' && videoEl) {
    const camera = new Camera(videoEl, {
      onFrame: async () => { await hands.send({ image: videoEl }); },
      width:  1280,
      height: 720,
    });

    camera.start()
      .then(() => setStatus('#10e87c', UI[lang].statusReady))
      .catch(err => {
        console.error('Camera error:', err);
        setStatus('#f87171', UI[lang].statusErr);
        showToast('⚠️', 'Camera access denied. Please allow camera permissions.');
      });
  }
}

// ───────────────────────────────────────────────────────────────
//  INIT
// ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setStatus('#f5c842', UI[lang].statusStart);
  applyLang('en');
  initMediaPipe();
});
