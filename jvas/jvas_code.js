/* ══════════════════════════════════════════════════════════
   抽痰Pro — Language Selection + AR Hand Tracking
   File: jvas/jvas_code.js
   Links to: html/html_S1code.html?lang=zh|en
══════════════════════════════════════════════════════════ */

'use strict';

// ── Global State ──────────────────────────────────────────
const STATE = {
  language      : null,
  handReady     : false,
  hoverTarget   : null,
  hoverProgress : 0,
  hoverStartTime: null,
  HOVER_DURATION: 2000,
  lastFrameTime : 0,
  animFrameId   : null,
  handsModel    : null,
  camera        : null,
  currentLandmarks: null,
};

// ── DOM References ────────────────────────────────────────
const DOM = {
  video          : () => document.getElementById('webcam-video'),
  canvas         : () => document.getElementById('ar-canvas'),
  cardZh         : () => document.getElementById('card-zh'),
  cardEn         : () => document.getElementById('card-en'),
  ringZh         : () => document.getElementById('ring-zh'),
  ringEn         : () => document.getElementById('ring-en'),
  countZh        : () => document.getElementById('count-zh'),
  countEn        : () => document.getElementById('count-en'),
  handDot        : () => document.getElementById('hand-dot'),
  handStatusText : () => document.getElementById('hand-status-text'),
  camPrompt      : () => document.getElementById('cam-prompt'),
  btnAllowCam    : () => document.getElementById('btn-allow-cam'),
  langScreen     : () => document.getElementById('lang-select-screen'),
  gameScreen     : () => document.getElementById('game-screen'),
  transOverlay   : () => document.getElementById('transition-overlay'),
  transText      : () => document.getElementById('trans-text'),
  videoScreen    : () => document.getElementById('video-screen'),
  introVideo     : () => document.getElementById('intro-video'),
  videoSkipBtn   : () => document.getElementById('video-skip-btn'),
  videoSkipCount : () => document.getElementById('video-skip-count'),
  skipProgress   : () => document.getElementById('skip-progress'),
};

// ── Ring circumference ────────────────────────────────────
const RING_CIRCUMFERENCE = 2 * Math.PI * 52;   // lang card ring r=52
const SKIP_RING_CIRC     = 2 * Math.PI * 22;   // skip button ring r=22

// ── i18n ──────────────────────────────────────────────────
const I18N = {
  zh: {
    handDetected  : '✋ 手部偵測中 · 請移至選項區域',
    handLost      : '⚠️ 未偵測到手部 · 請將手放入鏡頭',
    loading       : '載入中...',
    loadingVideo  : '正在載入影片...',
    loadingStage  : '正在載入訓練關卡...',
    skipLabel     : '懸停跳過',
    skipHint      : '將手懸停於此 2 秒可跳過',
    /* ── Stage 1 bilingual content ── */
    items: [
      {
        key      : 'expectorant',
        emoji    : '💊',
        title    : '化痰噴霧',
        tag      : '程序前 · 氣道準備',
        color    : '#38bdf8',
        desc     : '化痰噴霧（如生理鹽水霧化或N-乙醯半胱氨酸霧化吸入）能稀釋並鬆動老年患者氣道中黏稠的支氣管分泌物，降低痰液黏度，使抽痰過程更安全、更有效，減少氣道損傷風險。',
        when     : '在抽痰前使用 — 於操作前10至15分鐘給藥，讓化痰效果充分發揮。對於痰液乾燥黏稠的老年患者尤為重要。',
        steps    : [
          '核對醫囑並評估患者是否有已知藥物過敏。',
          '將患者置於半臥位（30–45°）或舒適側臥位。',
          '搖勻噴霧罐，朝遠離患者方向試噴1–2次。',
          '指導患者緩慢吸氣，按醫囑經口腔或鼻腔給藥1–2噴。',
          '等待10–15分鐘讓化痰效果發揮後再開始抽痰。',
          '觀察患者有無不良反應：咳嗽、支氣管痙攣或不適。',
          '記錄給藥時間、劑量及患者反應於護理記錄中。'
        ],
        warn     : '⚠️ 老年人警示：給藥前必須評估吞嚥反射。吞嚥困難患者誤吸風險極高，請在操作前向主診醫生確認給藥途徑。',
        warnType : 'danger'
      },
      {
        key      : 'glove',
        emoji    : '🧤',
        title    : '防護手套',
        tag      : '標準預防 · 感染控制',
        color    : '#22c55e',
        desc     : '無菌或清潔手套是所有抽痰操作的必備個人防護裝備（PPE）。手套為護理人員提供防護屏障，避免接觸呼吸道病原體，同時保護脆弱的老年患者免受交叉感染及醫院相關感染。',
        when     : '在接觸患者、吸痰設備或導管前立即戴上手套。必須在完成手部衛生後、觸碰吸痰導管或患者面部及氣道前戴好手套。',
        steps    : [
          '按WHO六步洗手法用肥皂或70%酒精搓手至少20秒。',
          '檢查手套包裝，如有破損、過期或異常請立即丟棄。',
          '使用無接觸無菌技術先戴慣用手的手套。',
          '再戴另一隻手套，確保手腕部位無裸露皮膚。',
          '接觸患者前仔細檢查兩隻手套是否有破洞或缺陷。',
          '操作中如手套受污染，立即更換。',
          '操作後小心脫除手套，脫除後立即再次進行手部衛生。'
        ],
        warn     : '⚠️ 乳膠過敏：為所有老年患者篩查乳膠敏感性。對乳膠過敏者請使用丁腈或乙烯基手套。處理高風險或大量污染分泌物時建議雙層手套。',
        warnType : 'caution'
      },
      {
        key      : 'suction',
        emoji    : '🔧',
        title    : '吸痰機',
        tag      : '核心設備 · 氣道清理',
        color    : '#a78bfa',
        desc     : '吸痰機（便攜式或壁掛式）產生受控負壓，以機械方式從口腔、咽喉或氣管中抽吸痰液及分泌物。對於因咳嗽反射減弱或消失而無法自行清理氣道的老年患者，是主要的氣道清理設備。',
        when     : '在操作開始前設置並檢查吸痰機。僅在導管就位並準備好退出時才啟動吸引 — 切勿在插管過程中啟動吸引。',
        steps    : [
          '檢查設備：核實電源、儲液罐液位、管路連接及過濾器完整性。',
          '設定負壓：口咽部80–120 mmHg；氣管內60–100 mmHg（老年人宜偏低）。',
          '將合適的吸痰導管（Fr 10–14）牢固連接至吸引管路。',
          '如患者使用補充氧氣，先以100%氧氣預充氧30–60秒。',
          '在不啟動吸引的情況下輕柔插入導管，僅在緩慢退管時啟動吸引。',
          '每次吸引不超過15秒，每次吸引間隔至少30秒。',
          '持續監測血氧飽和度及心率，每次吸引間用無菌水沖洗導管。',
          '記錄分泌物顏色、性狀、量及患者耐受情況。'
        ],
        warn     : '⚠️ 老年人注意：吸引超過15秒會導致缺氧及迷走神經刺激引起心動過緩。每次操作最多吸引3次。若血氧飽和度低於90%或患者出現痛苦，立即停止。',
        warnType : 'danger'
      },
      {
        key      : 'tube',
        emoji    : '🩺',
        title    : '吸痰導管',
        tag      : '氣道裝置 · 直接清除分泌物',
        color    : '#f59e0b',
        desc     : '吸痰導管（法式10–14號）是插入口腔、鼻咽或氣管以直接抽吸痰液的柔性無菌一次性管道。選擇正確的法式尺寸並採用輕柔插管技術，對防止老年患者脆弱氣道的黏膜損傷、出血及不適至關重要。',
        when     : '在吸痰機設置完畢、手套已戴好、患者已預充氧後插入導管。選擇適合操作途徑的正確法式尺寸。在不啟動吸引的情況下插管，僅在緩慢旋轉退管時啟動吸引。',
        steps    : [
          '選擇正確尺寸：口腔/鼻咽用Fr 10–12；氣管內用Fr 12–14。',
          '使用嚴格無菌技術打開無菌包裝，勿讓導管尖端接觸任何非無菌表面。',
          '將導管牢固連接至吸引管路，短暫堵塞通氣孔測試吸力。',
          '鼻咽插管時，用無菌水或水溶性凝膠潤滑導管尖端。',
          '在不啟動吸引的情況下輕柔插入至目標深度：口腔10–12 cm；鼻腔14–16 cm。',
          '旋轉導管並緩慢退管的同時施加間歇吸引，全程不超過15秒。',
          '一次性使用後丟棄導管，即使是同一患者也不得重複插入。'
        ],
        warn     : '⚠️ 關鍵安全提示：遇到阻力切勿強行推進 — 這表示有阻塞或接觸到隆突。立即退管並重新評估。始終使用最小有效法式尺寸，以減少老年患者脆弱氣道的黏膜損傷和出血風險。',
        warnType : 'danger'
      }
    ]
  },
  en: {
    handDetected  : '✋ Hand detected · Move to a card',
    handLost      : '⚠️ No hand detected · Show your hand',
    loading       : 'Loading...',
    loadingVideo  : 'Loading video...',
    loadingStage  : 'Loading training stage...',
    skipLabel     : 'Hover to Skip',
    skipHint      : 'Hover hand here for 2 sec to skip',
    /* ── Stage 1 bilingual content ── */
    items: [
      {
        key      : 'expectorant',
        emoji    : '💊',
        title    : 'Expectorant Spray',
        tag      : 'Pre-Procedure · Airway Preparation',
        color    : '#38bdf8',
        desc     : 'An expectorant spray (e.g. saline mist or N-acetylcysteine nebuliser) thins and loosens thick, sticky bronchial secretions in elderly patients. By reducing mucus viscosity, it makes sputum significantly easier to mobilise and aspirate safely without causing airway trauma.',
        when     : 'Use BEFORE suctioning — administer 10 to 15 minutes before the procedure to allow the mucolytic effect to work. Especially important for elderly patients who often have dry, tenacious secretions.',
        steps    : [
          'Verify the physician\'s order and check for known drug allergies.',
          'Position patient in semi-Fowler\'s (30–45°) or comfortable lateral position.',
          'Shake canister well; prime with 1–2 test sprays away from patient.',
          'Instruct patient to breathe slowly; administer 1–2 puffs as ordered.',
          'Wait 10–15 minutes for mucolytic effect before commencing suctioning.',
          'Observe for adverse reactions: coughing, bronchospasm, or discomfort.',
          'Document time of administration, dose, and patient response.'
        ],
        warn     : 'Always assess the swallowing reflex before administering oral spray. Patients with dysphagia are at high risk of aspiration.',
        warnType : 'danger'
      },
      {
        key      : 'glove',
        emoji    : '🧤',
        title    : 'Protective Glove',
        tag      : 'Standard Precaution · Infection Control',
        color    : '#22c55e',
        desc     : 'Sterile or clean non-sterile gloves are mandatory PPE for all sputum suctioning procedures. They create an essential barrier against respiratory pathogens — protecting both the caregiver and the vulnerable elderly patient from cross-infection.',
        when     : 'Don gloves IMMEDIATELY before any contact with the patient, suction equipment, or catheter — AFTER hand hygiene and BEFORE touching any sterile equipment.',
        steps    : [
          'Perform WHO 6-step hand hygiene for minimum 20 seconds.',
          'Inspect packaging — discard if torn, expired, or compromised.',
          'Don dominant-hand glove first using aseptic non-touch technique.',
          'Don second glove; ensure no bare skin is exposed at wrist.',
          'Inspect both gloves for tears or holes before touching patient.',
          'Change gloves immediately if contaminated during procedure.',
          'Remove carefully after procedure; perform hand hygiene again.'
        ],
        warn     : 'Screen all elderly patients for latex sensitivity. Use nitrile or vinyl gloves for latex-allergic individuals.',
        warnType : 'caution'
      },
      {
        key      : 'suction',
        emoji    : '🔧',
        title    : 'Suction Machine',
        tag      : 'Core Equipment · Airway Clearance',
        color    : '#a78bfa',
        desc     : 'The suction machine generates controlled negative pressure to mechanically aspirate sputum from the oral cavity, pharynx, or trachea. Primary device for airway clearance in elderly patients who cannot independently clear their airway.',
        when     : 'Set up and check BEFORE the procedure. Activate suction ONLY when the catheter is positioned and ready for withdrawal — never during insertion.',
        steps    : [
          'Check power supply, canister level, tubing connections, and filter.',
          'Set pressure: 80–120 mmHg oral/pharyngeal; 60–100 mmHg tracheal.',
          'Connect suction catheter (Fr 10–14) securely to tubing.',
          'Pre-oxygenate patient with 100% O₂ for 30–60 seconds.',
          'Insert catheter WITHOUT suction; apply only during slow withdrawal.',
          'Each pass must not exceed 15 seconds; rest 30 seconds between passes.',
          'Monitor SpO₂ and HR continuously; flush catheter between passes.'
        ],
        warn     : 'Suctioning >15 seconds causes hypoxia and vagal bradycardia. Maximum 3 passes per session. Stop if SpO₂ drops below 90%.',
        warnType : 'danger'
      },
      {
        key      : 'tube',
        emoji    : '🩺',
        title    : 'Suction Catheter',
        tag      : 'Airway Device · Direct Secretion Removal',
        color    : '#f59e0b',
        desc     : 'The suction catheter (French size 10–14) is a flexible, sterile, single-use tube inserted into the oral cavity, nasopharynx, or trachea to directly aspirate sputum. Correct sizing and gentle technique are critical to prevent mucosal trauma in fragile elderly airways.',
        when     : 'Insert AFTER suction machine is set up, gloves donned, and patient pre-oxygenated. Insert WITHOUT suction active — apply only during slow rotating withdrawal.',
        steps    : [
          'Select correct size: Fr 10–12 oral/nasopharyngeal; Fr 12–14 tracheal.',
          'Open sterile packaging using strict aseptic technique.',
          'Connect to suction tubing; test by briefly occluding vent port.',
          'Lubricate tip with sterile water or water-soluble gel if nasopharyngeal.',
          'Insert WITHOUT suction: oral 10–12 cm; nasal 14–16 cm depth.',
          'Apply intermittent suction while rotating and withdrawing slowly.',
          'Discard after single use — never re-insert a used catheter.'
        ],
        warn     : 'Never force past resistance — indicates obstruction or carina contact. Withdraw immediately. Use smallest effective French size.',
        warnType : 'danger'
      }
    ]
  }
};

/* ══════════════════════════════════════════════════════════
   GSAP — ENTRANCE, SELECTION & TRANSITION MOTION
   (Replaces the previous CSS @keyframes for entrance/transition)
══════════════════════════════════════════════════════════ */
function prefersReducedMotion() {
  return window.matchMedia &&
         window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Staggered entrance for the language-selection screen
function playIntro() {
  if (typeof gsap === 'undefined' || prefersReducedMotion()) return;

  const tl = gsap.timeline({ defaults: { duration: 0.7, ease: 'power3.out' } });
  tl.from('#title-badge',     { y: -20, autoAlpha: 0, duration: 0.5 })
    .from('#main-title',      { y: 26,  autoAlpha: 0 }, '-=0.30')
    .from('#subtitle',        { y: 16,  autoAlpha: 0 }, '-=0.45')
    .from('.lang-card',       { y: 42,  autoAlpha: 0, scale: 0.96, stagger: 0.15 }, '-=0.35')
    .from('#hand-status-bar', { y: 18,  autoAlpha: 0 }, '-=0.30');
}

// Animated full-screen transition overlay
function showTransition(text) {
  const ov = DOM.transOverlay();
  if (text && DOM.transText()) DOM.transText().textContent = text;
  ov.classList.remove('hidden');
  if (typeof gsap !== 'undefined' && !prefersReducedMotion()) {
    gsap.fromTo(ov, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power2.out' });
  }
}
function hideTransition() {
  const ov = DOM.transOverlay();
  if (typeof gsap !== 'undefined' && !prefersReducedMotion()) {
    gsap.to(ov, {
      autoAlpha: 0, duration: 0.4, ease: 'power2.in',
      onComplete: () => ov.classList.add('hidden'),
    });
  } else {
    ov.classList.add('hidden');
  }
}

// Punchy "selected" pop on the chosen language card
function popCard(cardEl) {
  if (typeof gsap === 'undefined' || prefersReducedMotion() || !cardEl) return;
  gsap.fromTo(cardEl,
    { scale: 1 },
    { scale: 1.06, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.inOut', transformOrigin: '50% 50%' }
  );
}

/* ══════════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════════ */
window.addEventListener('DOMContentLoaded', () => {
  playIntro();
  initCamera();
  DOM.btnAllowCam().addEventListener('click', () => {
    DOM.camPrompt().classList.add('hidden');
    initCamera();
  });
});

/* ══════════════════════════════════════════════════════════
   CAMERA + MEDIAPIPE
══════════════════════════════════════════════════════════ */
async function initCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 640, height: 480 },
      audio: false,
    });
    const video = DOM.video();
    video.srcObject = stream;
    await video.play();
    setHandStatus('init');
    setupMediaPipe(video);
  } catch (err) {
    console.warn('Camera error:', err);
    DOM.camPrompt().classList.remove('hidden');
    setHandStatus('error');
  }
}

function setupMediaPipe(video) {
  const hands = new Hands({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
  });
  hands.setOptions({
    maxNumHands            : 1,
    modelComplexity        : 1,
    minDetectionConfidence : 0.7,
    minTrackingConfidence  : 0.6,
  });
  hands.onResults(onHandResults);
  STATE.handsModel = hands;

  const mpCamera = new Camera(video, {
    onFrame: async () => { await hands.send({ image: video }); },
    width : 640,
    height: 480,
  });
  mpCamera.start();
  STATE.camera = mpCamera;
  requestAnimationFrame(renderLoop);
}

/* ══════════════════════════════════════════════════════════
   MEDIAPIPE RESULTS
══════════════════════════════════════════════════════════ */
function onHandResults(results) {
  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    STATE.currentLandmarks = results.multiHandLandmarks[0];
    STATE.handReady        = true;
    setHandStatus('active');
  } else {
    STATE.currentLandmarks = null;
    STATE.handReady        = false;
    setHandStatus('lost');
    resetHover();
  }
}

/* ══════════════════════════════════════════════════════════
   RENDER LOOP — Language Selection
══════════════════════════════════════════════════════════ */
function renderLoop(timestamp) {
  if (STATE.language) return;

  const dt = timestamp - (STATE.lastFrameTime || timestamp);
  STATE.lastFrameTime = timestamp;

  const canvas = DOM.canvas();
  const ctx    = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (STATE.handReady && STATE.currentLandmarks) {
    drawHandSkeleton(ctx, STATE.currentLandmarks, canvas);
    const tip     = STATE.currentLandmarks[8];
    const screenX = (1 - tip.x) * canvas.width;
    const screenY = tip.y * canvas.height;
    drawARCursor(ctx, screenX, screenY);
    const hoveredCard = getHoveredCard(screenX, screenY);
    processHover(hoveredCard, dt, timestamp);
  }

  STATE.animFrameId = requestAnimationFrame(renderLoop);
}

/* ══════════════════════════════════════════════════════════
   RENDER LOOP — Video Skip Button
══════════════════════════════════════════════════════════ */
let skipHoverStart    = null;
let skipHoverProgress = 0;
const SKIP_DURATION   = 2000;

function videoRenderLoop(timestamp) {
  if (DOM.videoScreen().classList.contains('hidden')) return;

  const canvas = DOM.canvas();
  const ctx    = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (STATE.handReady && STATE.currentLandmarks) {
    drawHandSkeleton(ctx, STATE.currentLandmarks, canvas);
    const tip     = STATE.currentLandmarks[8];
    const screenX = (1 - tip.x) * canvas.width;
    const screenY = tip.y * canvas.height;
    drawARCursor(ctx, screenX, screenY);
    processSkipHover(screenX, screenY, timestamp);
  } else {
    resetSkipHover();
  }

  requestAnimationFrame(videoRenderLoop);
}

function processSkipHover(x, y, timestamp) {
  const btn  = DOM.videoSkipBtn();
  const rect = btn.getBoundingClientRect();
  const inBtn = x >= rect.left && x <= rect.right &&
                y >= rect.top  && y <= rect.bottom;

  if (inBtn) {
    btn.classList.add('hovering');
    if (!skipHoverStart) skipHoverStart = timestamp;
    skipHoverProgress = Math.min(
      100,
      ((timestamp - skipHoverStart) / SKIP_DURATION) * 100
    );
    const offset = SKIP_RING_CIRC * (1 - skipHoverProgress / 100);
    DOM.skipProgress().style.strokeDashoffset = offset;
    const remaining = Math.max(
      0,
      ((SKIP_DURATION - (timestamp - skipHoverStart)) / 1000)
    ).toFixed(1);
    DOM.videoSkipCount().textContent = remaining + 's';
    if (skipHoverProgress >= 100) skipVideo();
  } else {
    resetSkipHover();
  }
}

function resetSkipHover() {
  skipHoverStart    = null;
  skipHoverProgress = 0;
  const btn = DOM.videoSkipBtn();
  if (btn) btn.classList.remove('hovering');
  const ring = DOM.skipProgress();
  if (ring) ring.style.strokeDashoffset = SKIP_RING_CIRC;
  const count = DOM.videoSkipCount();
  if (count) count.textContent = '2.0s';
}

function skipVideo() {
  const vid = DOM.introVideo();
  if (vid) vid.pause();
  endVideoScreen();
}

/* ══════════════════════════════════════════════════════════
   CARD HIT DETECTION
══════════════════════════════════════════════════════════ */
function getHoveredCard(x, y) {
  const cards = [
    { id: 'zh', el: DOM.cardZh() },
    { id: 'en', el: DOM.cardEn() },
  ];
  for (const card of cards) {
    const rect = card.el.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right &&
        y >= rect.top  && y <= rect.bottom) {
      return card.id;
    }
  }
  return null;
}

/* ══════════════════════════════════════════════════════════
   HOVER PROGRESS — Language Cards
══════════════════════════════════════════════════════════ */
function processHover(cardId, dt, timestamp) {
  if (!cardId) { resetHover(); return; }

  const cardEl  = cardId === 'zh' ? DOM.cardZh()  : DOM.cardEn();
  const ringEl  = cardId === 'zh' ? DOM.ringZh()  : DOM.ringEn();
  const countEl = cardId === 'zh' ? DOM.countZh() : DOM.countEn();

  if (STATE.hoverTarget !== cardId) {
    resetHover();
    STATE.hoverTarget     = cardId;
    STATE.hoverStartTime  = timestamp;
  }

  STATE.hoverProgress = Math.min(
    100,
    ((timestamp - STATE.hoverStartTime) / STATE.HOVER_DURATION) * 100
  );

  const offset = RING_CIRCUMFERENCE * (1 - STATE.hoverProgress / 100);
  ringEl.style.strokeDashoffset = offset;

  const remaining = Math.max(
    0,
    ((STATE.HOVER_DURATION - (timestamp - STATE.hoverStartTime)) / 1000)
  ).toFixed(1);
  countEl.textContent = remaining;

  cardEl.classList.add('hovering');
  const otherCard = cardId === 'zh' ? DOM.cardEn() : DOM.cardZh();
  otherCard.classList.remove('hovering');
  resetRing(cardId === 'zh' ? 'en' : 'zh');

  if (STATE.hoverProgress >= 100) selectLanguage(cardId);
}

function resetHover() {
  STATE.hoverTarget     = null;
  STATE.hoverProgress   = 0;
  STATE.hoverStartTime  = null;
  ['zh', 'en'].forEach(id => {
    const card = id === 'zh' ? DOM.cardZh() : DOM.cardEn();
    card.classList.remove('hovering');
    resetRing(id);
  });
}

function resetRing(id) {
  const ring  = id === 'zh' ? DOM.ringZh()  : DOM.ringEn();
  const count = id === 'zh' ? DOM.countZh() : DOM.countEn();
  ring.style.strokeDashoffset = RING_CIRCUMFERENCE;
  count.textContent = '2.0';
}

/* ══════════════════════════════════════════════════════════
   LANGUAGE SELECTION → PLAY VIDEO
══════════════════════════════════════════════════════════ */
function selectLanguage(lang) {
  if (STATE.language) return;
  STATE.language = lang;

  const cardEl = lang === 'zh' ? DOM.cardZh() : DOM.cardEn();
  cardEl.classList.add('selected');
  popCard(cardEl);

  if (STATE.animFrameId) cancelAnimationFrame(STATE.animFrameId);

  const strings = I18N[lang];
  showTransition(strings.loadingVideo);

  setTimeout(() => {
    hideTransition();
    showVideoScreen(lang);
  }, 1000);
}

/* ══════════════════════════════════════════════════════════
   VIDEO SCREEN
══════════════════════════════════════════════════════════ */
function showVideoScreen(lang) {
  const strings  = I18N[lang];
  const videoSrc = lang === 'zh'
    ? '../Item/Video_1_C.mp4'
    : '../Item/Video_1_E.mp4';

  DOM.langScreen().classList.remove('active');
  DOM.langScreen().classList.add('hidden');

  const vid = DOM.introVideo();
  vid.src   = videoSrc;

  DOM.videoSkipBtn().querySelector('.skip-label').textContent = strings.skipLabel;
  DOM.videoSkipBtn().querySelector('.skip-hint').textContent  = strings.skipHint;

  DOM.videoScreen().classList.remove('hidden');
  DOM.videoScreen().classList.add('active');

  vid.load();
  vid.play().catch(err => console.warn('Video play error:', err));
  vid.addEventListener('ended', endVideoScreen, { once: true });

  requestAnimationFrame(videoRenderLoop);
}

function endVideoScreen() {
  DOM.videoScreen().classList.remove('active');
  DOM.videoScreen().classList.add('hidden');

  const canvas = DOM.canvas();
  const ctx    = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  /* ── TRANSITION TO STAGE 1 ── */
  launchStage1();
}

/* ══════════════════════════════════════════════════════════
   LAUNCH STAGE 1 — passes language via URL param
   Navigates to html/html_S1code.html?lang=zh|en
══════════════════════════════════════════════════════════ */
function launchStage1() {
  const lang    = STATE.language || 'en';
  const strings = I18N[lang];

  /* Show loading transition (page navigates away, so no hide needed) */
  showTransition(strings.loadingStage);

  setTimeout(() => {
    /* Navigate to Stage 1 with language parameter */
    window.location.href = `../html/html_S1code.html?lang=${lang}`;
  }, 1200);
}

/* ══════════════════════════════════════════════════════════
   AR DRAWING
══════════════════════════════════════════════════════════ */
const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],
  [0,17],
];

function drawHandSkeleton(ctx, landmarks, canvas) {
  const pts = landmarks.map(lm => ({
    x: (1 - lm.x) * canvas.width,
    y: lm.y * canvas.height,
  }));

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.lineWidth   = 2;
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur  = 8;

  for (const [a, b] of HAND_CONNECTIONS) {
    ctx.beginPath();
    ctx.moveTo(pts[a].x, pts[a].y);
    ctx.lineTo(pts[b].x, pts[b].y);
    ctx.stroke();
  }

  for (let i = 0; i < pts.length; i++) {
    const isTip = [4, 8, 12, 16, 20].includes(i);
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y, isTip ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle   = isTip ? '#22d3ee' : 'rgba(56,189,248,0.9)';
    ctx.shadowColor = isTip ? '#22d3ee' : '#38bdf8';
    ctx.shadowBlur  = isTip ? 12 : 6;
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawARCursor(ctx, x, y) {
  const pulse = 1 + 0.15 * Math.sin(Date.now() / 250);
  ctx.beginPath();
  ctx.arc(x, y, 22 * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(34,211,238,0.6)';
  ctx.lineWidth   = 1.5;
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur  = 15;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle  = '#22d3ee';
  ctx.shadowBlur = 10;
  ctx.fill();

  ctx.strokeStyle = 'rgba(34,211,238,0.4)';
  ctx.lineWidth   = 1;
  ctx.shadowBlur  = 0;
  const len = 14;
  ctx.beginPath();
  ctx.moveTo(x - len, y); ctx.lineTo(x + len, y);
  ctx.moveTo(x, y - len); ctx.lineTo(x, y + len);
  ctx.stroke();
}

/* ══════════════════════════════════════════════════════════
   STATUS HELPERS
══════════════════════════════════════════════════════════ */
function setHandStatus(state) {
  const dot  = DOM.handDot();
  const text = DOM.handStatusText();
  dot.className = '';
  switch (state) {
    case 'init':
      dot.classList.add('dot-warning');
      text.textContent = '🔄 正在初始化 MediaPipe... · Initializing...';
      break;
    case 'active':
      dot.classList.add('dot-active');
      text.textContent = STATE.language
        ? I18N[STATE.language].handDetected
        : I18N.zh.handDetected;
      break;
    case 'lost':
      dot.classList.add('dot-warning');
      text.textContent = STATE.language
        ? I18N[STATE.language].handLost
        : I18N.zh.handLost;
      break;
    case 'error':
      dot.classList.add('dot-inactive');
      text.textContent = '❌ 攝影機無法啟動 · Camera unavailable — mouse fallback active';
      enableMouseFallback();
      break;
  }
}

/* ══════════════════════════════════════════════════════════
   MOUSE FALLBACK
══════════════════════════════════════════════════════════ */
function enableMouseFallback() {
  let mouseX = -999, mouseY = -999;
  let fallbackLast = performance.now();

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function fallbackLoop(timestamp) {
    const dt = timestamp - fallbackLast;
    fallbackLast = timestamp;

    const canvas = DOM.canvas();
    const ctx    = canvas.getContext('2d');
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawARCursor(ctx, mouseX, mouseY);

    if (!DOM.videoScreen().classList.contains('hidden')) {
      processSkipHover(mouseX, mouseY, timestamp);
    } else if (!STATE.language) {
      const hoveredCard = getHoveredCard(mouseX, mouseY);
      processHover(hoveredCard, dt, timestamp);
    }

    requestAnimationFrame(fallbackLoop);
  }

  requestAnimationFrame(fallbackLoop);
}

/* ══════════════════════════════════════════════════════════
   EXPOSE STATE + I18N for Stage 1 (used via URL param)
══════════════════════════════════════════════════════════ */
window.STATE = STATE;
window.I18N  = I18N;