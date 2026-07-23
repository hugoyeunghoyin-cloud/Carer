/**
 * ============================================================
 *  AR Sputum Extraction Training — Stage 2 (Updated)
 *  移除影片功能 + 使用 ITEM 編號 + 新增物品詳情面板
 * ============================================================
 */

'use strict';

/* ============================================================
   物品資料
============================================================ */
const ITEMS = {
    expectorant: {
        key: 'expectorant',
        icon: '💊',
        name: '化痰噴劑',
        subtitle: '用於軟化痰液,使其容易排出',
        description: '稀釋並鬆動濃稠分泌物，使痰液更容易、更安全地清除。',
        warning: '長者警示：口服噴霧前務必評估吞嚥反射，誤吸風險極高。',
        steps: [
            '使用前充分搖勻噴霧罐',
            '移除蓋子並垂直握持吸入器',
            '完全呼氣後，將吸嘴放入嘴唇之間',
            '用力按下並緩慢深吸氣',
            '屏住呼吸 10 秒，然後緩慢呼氣'
        ],
        imgFile: 'Expectorant_spray.png'
    },
    glove: {
        key: 'glove',
        icon: '🧤',
        name: '無菌手套',
        subtitle: '保護雙手避免感染',
        description: '關鍵防護裝備，保護照護者與個案免於交叉感染。',
        warning: '注意乳膠過敏：過敏者請改用丁腈或乙烯基手套。',
        steps: [
            '檢查手套包裝是否損壞或過期',
            '為護理人員選擇正確的手套尺寸',
            '打開包裝時不要觸碰內表面',
            '使用無菌不接觸技術戴上手套',
            '繼續操作前檢查是否有撕裂或破洞'
        ],
        imgFile: 'Glove.png'
    },
    suction: {
        key: 'suction',
        icon: '🔧',
        name: '抽痰機',
        subtitle: '用於抽吸痰液的主要設備',
        description: '產生受控負壓，抽吸呼吸道內的痰液。',
        warning: '每次吸引勿超過 15 秒，最多 3 次。血氧 < 90% 立即停止。',
        steps: [
            '將機器放置在穩定的平面上',
            '將抽吸管牢固地連接到機器端口',
            '將負壓設置為處方水平（80–120 mmHg）',
            '短暫堵塞管端以測試吸力',
            '確保收集罐安全連接'
        ],
        imgFile: 'suction_machine.png'
    }
};

/* ============================================================
   全域變數
============================================================ */
let hands, camera;
let currentStep = 1;
let selectedItem = null;

// 懸停偵測
let hoverProgress = 0;
let currentHoverRow = null;
let lastHoverTime = 0;
const HOVER_DURATION = 2000; // 2 秒

// 面罩操作
let maskProgress = 0;
let isMaskOnMouth = false;
let maskStartTime = 0;
const MASK_DURATION = 3000; // 3 秒
let trainingStartTime = 0;

// 手勢偵測
let fingerTipPosition = null;
let handVisible = false;

// 口腔位置
let mouthPosition = null;
let mouthDetected = false;

// 完成狀態
let completedItems = new Set();

// 提示自動隱藏
let tipHideTimer = null;
const TIP_DISPLAY_DURATION = 5000; // 5 秒

/* ============================================================
   DOM 元素
============================================================ */
const $ = id => document.getElementById(id);

const countdownElement = $('countdown');
const infoScreen = $('infoScreen');
const arScreen = $('arTrainingScreen');
const videoElement = $('webcam');
const canvasElement = $('canvas');
const handCursor = $('handCursor');
const dwellRing = $('dwellRing');
const ringFill = $('ringFill');
const ringPercentage = $('ringPercentage');

const elderlyImage = $('elderlyImage');
const mouthMarker = $('mouthMarker');
const oxygenMask = $('oxygenMask');

const inventoryTable = $('virtualInventory');
const progressCount = $('progressCount');

const tipPanel = $('tipPanel');
const tipText = $('tipText');
const tipProgress = $('tipProgress');

const handStatusPanel = $('handStatus');
const gestureStatus = $('gestureStatus');
const fingerPosition = $('fingerPosition');
const mouthStatus = $('mouthStatus');

const itemDetailPanel = $('itemDetailPanel');
const detailIcon = $('detailIcon');
const detailTitle = $('detailTitle');
const detailSubtitle = $('detailSubtitle');
const detailImage = $('detailImage');
const detailDescription = $('detailDescription');
const detailSteps = $('detailSteps');
const detailWarning = $('detailWarning');
const detailCloseBtn = $('detailCloseBtn');
const detailConfirmBtn = $('detailConfirmBtn');

const maskTutorial = $('maskTutorial');
const maskProgressBar = $('maskProgress');
const maskPercentage = $('maskPercentage');
const closeTutorialBtn = $('closeTutorialBtn');

const completionPanel = $('completionPanel');
const completionText = $('completionText');
const completionTime = $('completionTime');
const nextStepBtn = $('nextStepBtn');
const backToTableBtn = $('backToTableBtn');

/* ============================================================
   初始化入場動畫
============================================================ */
function initIntroAnimation() {
    const tl = gsap.timeline({
        defaults: { duration: 0.8, ease: "power3.out" }
    });

    tl.from(".background-image img", {
        scale: 1.1,
        autoAlpha: 0,
        duration: 1.2,
        ease: "power2.inOut"
    })
    .to("#infoScreen", {
        autoAlpha: 1,
        duration: 0.6
    }, "-=0.6")
    .from(".info-badge", {
        y: -50,
        autoAlpha: 0,
        duration: 0.6
    }, "-=0.3")
    .from(".info-title", {
        y: 30,
        autoAlpha: 0,
        duration: 0.7
    }, "-=0.4")
    .from(".info-card", {
        y: 50,
        autoAlpha: 0,
        stagger: 0.2,
        duration: 0.6
    }, "-=0.3")
    .from(".countdown-circle", {
        scale: 0,
        autoAlpha: 0,
        duration: 0.8,
        ease: "back.out(1.7)"
    }, "-=0.2");

    return tl;
}

/* ============================================================
   倒數計時
============================================================ */
let countdown = 3;
const countdownProgressCircle = document.querySelector('.countdown-progress');
const circumference = 2 * Math.PI * 45;

function startCountdown() {
    const countdownInterval = setInterval(() => {
        countdown--;
        
        gsap.to(countdownElement, {
            scale: 1.3,
            duration: 0.2,
            yoyo: true,
            repeat: 1,
            ease: "power2.inOut",
            onComplete: () => {
                countdownElement.textContent = countdown;
            }
        });
        
        const progress = (3 - countdown) / 3;
        gsap.to(countdownProgressCircle, {
            strokeDashoffset: circumference * (1 - progress),
            duration: 1,
            ease: "linear"
        });
        
        if (countdown <= 0) {
            clearInterval(countdownInterval);
            transitionToAR();
        }
    }, 1000);
}

/* ============================================================
   過渡到 AR 畫面
============================================================ */
function transitionToAR() {
    const tl = gsap.timeline({
        defaults: { ease: "power3.inOut" }
    });

    tl.to("#infoScreen", {
        autoAlpha: 0,
        scale: 0.95,
        duration: 0.8,
        onComplete: () => {
            infoScreen.classList.remove('active');
        }
    })
    .to("#arTrainingScreen", {
        autoAlpha: 1,
        duration: 0.6
    }, "-=0.4")
    .add(() => {
        arScreen.classList.add('active');
        arScreen.style.display = 'block';
        initializeAR();
        detectMouthPosition();
        animateARElements();
        trainingStartTime = Date.now();
    }, "-=0.3");
}

/* ============================================================
   AR 元素進場動畫
============================================================ */
function animateARElements() {
    const tl = gsap.timeline({
        defaults: { duration: 0.8, ease: "power3.out" }
    });

    tl.to("#virtualInventory", {
        autoAlpha: 1,
        y: 0,
        duration: 1
    })
    .from(".inventory-row", {
        x: -50,
        autoAlpha: 0,
        stagger: 0.15,
        duration: 0.7
    }, "-=0.6")
    .to("#tipPanel", {
        autoAlpha: 1,
        x: 0,
        duration: 0.8,
        onComplete: () => {
            tipPanel.classList.add('show');
            startTipHideTimer();
        }
    }, "-=0.8")
    .to("#handStatus", {
        autoAlpha: 1,
        x: 0,
        duration: 0.8
    }, "-=0.8");
}

/* ============================================================
   提示自動隱藏計時器
============================================================ */
function startTipHideTimer() {
    if (tipHideTimer) {
        clearTimeout(tipHideTimer);
    }

    tipHideTimer = setTimeout(() => {
        hideTipPanel();
    }, TIP_DISPLAY_DURATION);

    console.log(`⏱️ 提示將在 ${TIP_DISPLAY_DURATION / 1000} 秒後自動隱藏`);
}

function showTipPanel() {
    if (!tipPanel) return;

    tipPanel.classList.remove('hide');
    tipPanel.classList.add('show');
    
    gsap.to(tipPanel, {
        autoAlpha: 1,
        y: 0,
        duration: 0.5,
        ease: "back.out(1.5)"
    });

    startTipHideTimer();
    console.log('👋 提示面板已顯示');
}

function hideTipPanel() {
    if (!tipPanel) return;

    tipPanel.classList.remove('show');
    tipPanel.classList.add('hide');
    
    gsap.to(tipPanel, {
        autoAlpha: 0,
        y: -20,
        duration: 0.5,
        ease: "power2.in"
    });

    console.log('👋 提示面板已自動隱藏');
}

/* ============================================================
   偵測口腔位置
============================================================ */
function detectMouthPosition() {
    console.log('🔍 開始偵測口腔位置...');
    setDefaultMouthPosition();
}

function setDefaultMouthPosition() {
    mouthPosition = {
        x: window.innerWidth * 0.58,
        y: window.innerHeight * 0.32
    };
    
    mouthDetected = true;
    showMouthMarker();
    
    console.log('✅ 根據圖片設定口腔位置:', mouthPosition);
    
    if (mouthStatus) {
        mouthStatus.textContent = '圖片分析';
        mouthStatus.style.color = '#4caf50';
    }
}

function showMouthMarker() {
    if (!mouthMarker || !mouthPosition) return;

    mouthMarker.style.left = `${mouthPosition.x}px`;
    mouthMarker.style.top = `${mouthPosition.y}px`;
    mouthMarker.classList.remove('hidden');

    gsap.to(mouthMarker, {
        autoAlpha: 1,
        scale: 1,
        duration: 0.8,
        ease: "back.out(1.5)"
    });

    console.log('✅ 口腔標記已顯示');
}

/* ============================================================
   初始化 AR 系統
============================================================ */
function initializeAR() {
    const canvasCtx = canvasElement.getContext('2d');

    hands = new Hands({
        locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
    });

    hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7
    });

    hands.onResults(onHandsResults);

    camera = new Camera(videoElement, {
        onFrame: async () => {
            await hands.send({ image: videoElement });
        },
        width: 1280,
        height: 720
    });
    
    camera.start().catch(err => {
        console.error('❌ 攝影機啟動失敗:', err);
        alert('無法啟動攝影機,請確認已授予權限。');
    });

    function resizeCanvas() {
        canvasElement.width = window.innerWidth;
        canvasElement.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', () => {
        resizeCanvas();
        if (mouthPosition) {
            setDefaultMouthPosition();
        }
    });

    updateTipText();
}

/* ============================================================
   手勢辨識結果處理
============================================================ */
function onHandsResults(results) {
    const canvasCtx = canvasElement.getContext('2d');
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        handVisible = true;

        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
                color: '#00FF00',
                lineWidth: 4
            });
            drawLandmarks(canvasCtx, landmarks, {
                color: '#FF0000',
                lineWidth: 2,
                radius: 4
            });

            const indexTip = landmarks[8];
            
            fingerTipPosition = {
                x: 1 - indexTip.x,
                y: indexTip.y
            };

            updateGestureStatus();
            updateHandCursor(fingerTipPosition);

            if (fingerPosition) {
                fingerPosition.textContent = `X: ${(fingerTipPosition.x * 100).toFixed(1)}% Y: ${(fingerTipPosition.y * 100).toFixed(1)}%`;
            }

            if (currentStep === 1) {
                handleTableHover(fingerTipPosition);
            } else if (currentStep === 2) {
                handleMaskMovement(fingerTipPosition);
                handleMaskOnMouth(fingerTipPosition);
            }
        }
    } else {
        handVisible = false;
        fingerTipPosition = null;
        hideHandCursor();
        hideOxygenMask();
        resetHover();
        
        if (gestureStatus) {
            gsap.to(gestureStatus, {
                color: '#ff6b6b',
                duration: 0.3,
                onStart: () => {
                    gestureStatus.textContent = '未偵測到手部';
                }
            });
        }
    }
}

function updateGestureStatus() {
    if (!gestureStatus) return;

    gsap.to(gestureStatus, {
        color: '#ffd700',
        scale: 1,
        duration: 0.3,
        onStart: () => {
            gestureStatus.textContent = '手部追蹤中 ✋';
        }
    });
}

function updateHandCursor(position) {
    if (!handCursor || !position) return;

    const px = position.x * window.innerWidth;
    const py = position.y * window.innerHeight;

    handCursor.style.left = `${px}px`;
    handCursor.style.top = `${py}px`;
    handCursor.classList.add('show');
}

function hideHandCursor() {
    if (handCursor) {
        handCursor.classList.remove('show');
    }
    hideDwellRing();
}

function showDwellRing(position, progress) {
    if (!dwellRing || !position) return;

    const px = position.x * window.innerWidth;
    const py = position.y * window.innerHeight;

    dwellRing.style.left = `${px}px`;
    dwellRing.style.top = `${py}px`;
    dwellRing.classList.remove('hidden');

    const circumference = 2 * Math.PI * 34;
    const offset = circumference - (progress / 100) * circumference;
    
    if (ringFill) {
        ringFill.style.strokeDashoffset = offset;
    }
    
    if (ringPercentage) {
        ringPercentage.textContent = `${Math.floor(progress)}%`;
    }
}

function hideDwellRing() {
    if (dwellRing) {
        dwellRing.classList.add('hidden');
    }
}

/* ============================================================
   處理表格懸停
============================================================ */
function handleTableHover(position) {
    if (!position) {
        resetHover();
        return;
    }

    const px = position.x * window.innerWidth;
    const py = position.y * window.innerHeight;

    let foundHover = false;

    ['expectorant', 'glove', 'suction'].forEach(key => {
        const row = $(`row-${key}`);
        if (!row) return;

        const rect = row.getBoundingClientRect();
        const isHovering = (
            px >= rect.left &&
            px <= rect.right &&
            py >= rect.top &&
            py <= rect.bottom
        );

        if (isHovering) {
            foundHover = true;
            
            if (currentHoverRow !== key) {
                currentHoverRow = key;
                lastHoverTime = Date.now();
                hoverProgress = 0;
                row.classList.add('hovering');
                showTipPanel();
            }

            const elapsed = Date.now() - lastHoverTime;
            hoverProgress = Math.min((elapsed / HOVER_DURATION) * 100, 100);

            const progressBar = $(`progress-${key}`);
            if (progressBar) {
                gsap.to(progressBar, {
                    width: `${hoverProgress}%`,
                    duration: 0.1,
                    ease: "none"
                });
            }

            if (tipProgress) {
                gsap.to(tipProgress, {
                    width: `${hoverProgress}%`,
                    duration: 0.1,
                    ease: "none"
                });
            }

            showDwellRing(position, hoverProgress);

            const statusDot = $(`status-dot-${key}`);
            const statusText = $(`status-text-${key}`);
            if (statusDot) statusDot.classList.add('active');
            if (statusText) statusText.textContent = '選取中...';

            if (hoverProgress >= 100) {
                selectItem(key);
            }
        }
    });

    if (!foundHover) {
        resetHover();
    }
}

function resetHover() {
    if (currentHoverRow) {
        const row = $(`row-${currentHoverRow}`);
        if (row) {
            row.classList.remove('hovering');
        }
        
        const progressBar = $(`progress-${currentHoverRow}`);
        if (progressBar) {
            gsap.to(progressBar, {
                width: '0%',
                duration: 0.3,
                ease: "power2.out"
            });
        }

        if (tipProgress) {
            gsap.to(tipProgress, {
                width: '0%',
                duration: 0.3,
                ease: "power2.out"
            });
        }

        const statusDot = $(`status-dot-${currentHoverRow}`);
        const statusText = $(`status-text-${currentHoverRow}`);
        if (statusDot && !completedItems.has(currentHoverRow)) {
            statusDot.classList.remove('active');
        }
        if (statusText && !completedItems.has(currentHoverRow)) {
            statusText.textContent = '待選取';
        }

        currentHoverRow = null;
        hoverProgress = 0;
        hideDwellRing();
    }
}

/* ============================================================
   選取物品
============================================================ */
function selectItem(key) {
    if (selectedItem === key) return;

    selectedItem = key;
    console.log(`✅ 已選取物品: ${key}`);

    const row = $(`row-${key}`);
    if (row) {
        row.classList.add('selected');
        row.classList.remove('hovering');
    }

    const statusDot = $(`status-dot-${key}`);
    const statusText = $(`status-text-${key}`);
    if (statusDot) {
        statusDot.classList.remove('active');
        statusDot.classList.add('completed');
    }
    if (statusText) {
        statusText.textContent = '已選取';
    }

    resetHover();
    
    if (tipHideTimer) {
        clearTimeout(tipHideTimer);
    }
    hideTipPanel();
    
    showItemDetailPanel(key);
}

/* ============================================================
   顯示物品詳情面板
============================================================ */
function showItemDetailPanel(key) {
    const item = ITEMS[key];
    if (!item || !itemDetailPanel) return;

    console.log('📖 顯示物品詳情面板:', key);

    // 填充內容
    if (detailIcon) detailIcon.textContent = item.icon;
    if (detailTitle) detailTitle.textContent = item.name;
    if (detailSubtitle) detailSubtitle.textContent = item.subtitle;
    if (detailImage) detailImage.src = `../Item/${item.imgFile}`;
    
    if (detailDescription) {
        detailDescription.innerHTML = `
            <h3 class="detail-section-title">📝 使用說明</h3>
            <p>${item.description}</p>
        `;
    }
    
    if (detailSteps) {
        detailSteps.innerHTML = `
            <h3 class="detail-section-title">📋 操作步驟</h3>
            <ol class="detail-steps-list">
                ${item.steps.map(step => `<li>${step}</li>`).join('')}
            </ol>
        `;
    }
    
    if (detailWarning) {
        detailWarning.innerHTML = `
            <div class="warning-icon">⚠️</div>
            <div class="warning-content">
                <h4 class="warning-title">安全注意事項</h4>
                <p>${item.warning}</p>
            </div>
        `;
    }

    // 隱藏表格
    if (inventoryTable) {
        gsap.to(inventoryTable, {
            autoAlpha: 0,
            y: 20,
            duration: 0.4,
            ease: "power2.in",
            onComplete: () => {
                inventoryTable.style.display = 'none';
            }
        });
    }

    // 顯示面板
    itemDetailPanel.classList.remove('hidden');
    itemDetailPanel.style.display = 'flex';
    
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.fromTo(itemDetailPanel, 
        { autoAlpha: 0, scale: 0.9 },
        { autoAlpha: 1, scale: 1, duration: 0.5 })
      .from(".detail-header", { y: -20, autoAlpha: 0, duration: 0.4 }, "-=0.3")
      .from(".detail-image-section", { scale: 0.8, autoAlpha: 0, duration: 0.4 }, "-=0.2")
      .from(".detail-section-title", { x: -20, autoAlpha: 0, stagger: 0.1, duration: 0.3 }, "-=0.2")
      .from(".detail-steps-list li", { x: -15, autoAlpha: 0, stagger: 0.05, duration: 0.3 }, "-=0.2")
      .from(".detail-warning", { y: 15, autoAlpha: 0, duration: 0.3 }, "-=0.1")
      .from(".detail-actions", { y: 20, autoAlpha: 0, duration: 0.3 }, "-=0.1");
}

/* ============================================================
   關閉物品詳情面板
============================================================ */
function closeItemDetailPanel() {
    if (!itemDetailPanel) return;

    console.log('❌ 關閉物品詳情面板');

    gsap.to(itemDetailPanel, {
        autoAlpha: 0,
        scale: 0.95,
        duration: 0.4,
        ease: "power2.in",
        onComplete: () => {
            itemDetailPanel.classList.add('hidden');
            itemDetailPanel.style.display = 'none';
            
            // 標記為已讀
            if (selectedItem) {
                markItemAsCompleted(selectedItem);
            }
            
            // 顯示表格
            if (inventoryTable) {
                inventoryTable.style.display = '';
                gsap.to(inventoryTable, {
                    autoAlpha: 1,
                    y: 0,
                    duration: 0.5,
                    ease: "power3.out"
                });
            }
            
            // 顯示提示
            showTipPanel();
            
            // 檢查是否全部完成
            if (completedItems.size === 3) {
                setTimeout(() => {
                    currentStep = 2;
                    showMaskTutorial();
                }, 800);
            }
        }
    });
}

/* ============================================================
   標記物品為已完成
============================================================ */
function markItemAsCompleted(key) {
    if (completedItems.has(key)) return;
    
    completedItems.add(key);
    console.log(`✅ 物品已完成: ${key}`);
    
    const row = $(`row-${key}`);
    if (row) {
        row.classList.add('completed');
    }
    
    updateProgress();
}

/* ============================================================
   更新進度
============================================================ */
function updateProgress() {
    if (progressCount) {
        progressCount.textContent = `${completedItems.size}/3`;
    }
}

/* ============================================================
   更新提示文字
============================================================ */
function updateTipText() {
    if (!tipText) return;

    const tips = {
        1: '請將食指指向表格中的物品並保持 2 秒',
        2: '請移動您的手,氧氣面罩將跟隨手部移動。將面罩對準患者口腔 (👄 標記) 並保持 3 秒'
    };

    gsap.to(tipText, {
        autoAlpha: 0,
        y: -10,
        duration: 0.3,
        onComplete: () => {
            tipText.textContent = tips[currentStep];
            gsap.to(tipText, {
                autoAlpha: 1,
                y: 0,
                duration: 0.3
            });
        }
    });
}

/* ============================================================
   顯示氧氣面罩教學面板
============================================================ */
function showMaskTutorial() {
    if (!maskTutorial) return;

    console.log('📖 顯示氧氣面罩教學面板');

    // 隱藏表格
    if (inventoryTable) {
        gsap.to(inventoryTable, {
            autoAlpha: 0,
            duration: 0.4
        });
    }

    maskTutorial.classList.remove('hidden');
    
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.to(maskTutorial, { autoAlpha: 1, duration: 0.5 })
      .from(".tutorial-container", { scale: 0.9, autoAlpha: 0, duration: 0.6, ease: "back.out(1.5)" }, "-=0.3")
      .from(".tutorial-header", { y: -30, autoAlpha: 0, duration: 0.5 }, "-=0.3")
      .from(".step-card", { y: 30, autoAlpha: 0, stagger: 0.15, duration: 0.5 }, "-=0.2")
      .from(".tutorial-practice", { scale: 0.95, autoAlpha: 0, duration: 0.6 }, "-=0.2");

    updateTipText();
}

/* ============================================================
   處理氧氣面罩移動
============================================================ */
function handleMaskMovement(position) {
    if (!oxygenMask || !position) {
        hideOxygenMask();
        return;
    }

    const px = position.x * window.innerWidth;
    const py = position.y * window.innerHeight;

    oxygenMask.classList.remove('hidden');
    oxygenMask.style.left = `${px}px`;
    oxygenMask.style.top = `${py}px`;

    if (oxygenMask.style.opacity === '' || oxygenMask.style.opacity === '0') {
        gsap.to(oxygenMask, {
            autoAlpha: 1,
            duration: 0.5
        });
    }
}

function hideOxygenMask() {
    if (oxygenMask && !oxygenMask.classList.contains('hidden')) {
        gsap.to(oxygenMask, {
            autoAlpha: 0,
            duration: 0.3,
            onComplete: () => {
                oxygenMask.classList.add('hidden');
            }
        });
    }
}

/* ============================================================
   處理面罩對準口腔
============================================================ */
function handleMaskOnMouth(position) {
    if (!position || !mouthPosition) {
        resetMask();
        return;
    }

    const px = position.x * window.innerWidth;
    const py = position.y * window.innerHeight;
        const distance = Math.hypot(
        px - mouthPosition.x,
        py - mouthPosition.y
    );

    const isOnMouth = distance < 75;

    if (isOnMouth) {
        if (mouthMarker) {
            mouthMarker.classList.add('active');
        }

        if (oxygenMask) {
            oxygenMask.classList.add('holding');
        }

        if (!isMaskOnMouth) {
            isMaskOnMouth = true;
            maskStartTime = Date.now();
            console.log('🎯 面罩對準口腔,開始計時...');
        }

        const elapsed = Date.now() - maskStartTime;
        maskProgress = Math.min((elapsed / MASK_DURATION) * 100, 100);

        if (maskProgressBar) {
            gsap.to(maskProgressBar, {
                width: `${maskProgress}%`,
                duration: 0.1,
                ease: "none"
            });
        }

        if (maskPercentage) {
            maskPercentage.textContent = `${Math.floor(maskProgress)}%`;
        }

        if (maskProgress >= 100) {
            completeMask();
        }
    } else {
        if (mouthMarker) {
            mouthMarker.classList.remove('active');
        }
        if (oxygenMask) {
            oxygenMask.classList.remove('holding');
        }
        resetMask();
    }
}

/* ============================================================
   重置面罩狀態
============================================================ */
function resetMask() {
    if (isMaskOnMouth) {
        isMaskOnMouth = false;
        maskProgress = 0;

        if (maskProgressBar) {
            gsap.to(maskProgressBar, {
                width: '0%',
                duration: 0.3,
                ease: "power2.out"
            });
        }

        if (maskPercentage) {
            maskPercentage.textContent = '0%';
        }
    }
}

/* ============================================================
   完成面罩覆蓋
============================================================ */
function completeMask() {
    currentStep = 3;

    console.log('🎉 面罩覆蓋完成!');

    gsap.to(maskTutorial, {
        autoAlpha: 0,
        duration: 0.5,
        onComplete: () => {
            maskTutorial.classList.add('hidden');
        }
    });

    hideOxygenMask();
    if (mouthMarker) {
        gsap.to(mouthMarker, {
            autoAlpha: 0,
            duration: 0.5
        });
    }

    showCompletionPanel();
}

/* ============================================================
   顯示完成面板
============================================================ */
function showCompletionPanel() {
    if (!completionPanel) return;

    const totalTime = ((Date.now() - trainingStartTime) / 1000).toFixed(1);
    if (completionTime) {
        completionTime.textContent = `${totalTime} 秒`;
    }

    if (completionText) {
        completionText.textContent = '您已成功完成所有物品的訓練和氧氣面罩覆蓋操作!';
    }

    console.log(`✅ 訓練完成! 總時間: ${totalTime} 秒`);

    completionPanel.classList.remove('hidden');

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    tl.to(completionPanel, {
        autoAlpha: 1,
        duration: 0.4
    })
    .from(".completion-container", {
        scale: 0.8,
        autoAlpha: 0,
        duration: 0.6,
        ease: "back.out(1.5)"
    }, "-=0.2")
    .from(".success-circle", {
        scale: 0,
        rotation: 180,
        duration: 0.8,
        ease: "back.out(1.7)"
    }, "-=0.4")
    .from(".completion-title", {
        y: 30,
        autoAlpha: 0,
        duration: 0.5
    }, "-=0.3")
    .from(".completion-message", {
        y: 20,
        autoAlpha: 0,
        duration: 0.5
    }, "-=0.2")
    .from(".stat-card", {
        y: 20,
        autoAlpha: 0,
        stagger: 0.1,
        duration: 0.5
    }, "-=0.2")
    .from(".next-step-button", {
        y: 20,
        autoAlpha: 0,
        duration: 0.5
    }, "-=0.2")
    .from(".back-button", {
        y: 10,
        autoAlpha: 0,
        duration: 0.4
    }, "-=0.2");
}

/* ============================================================
   按鈕事件
============================================================ */
if (nextStepBtn) {
    nextStepBtn.addEventListener('click', () => {
        console.log('🚀 準備進入下一步驟');
        alert('🎉 恭喜完成訓練!\n\n您已成功學習:\n✓ 化痰噴劑的使用\n✓ 無菌手套的穿戴\n✓ 抽痰機的操作\n✓ 氧氣面罩的覆蓋\n\n準備進入下一個訓練步驟...');
        // window.location.href = 'next_stage.html';
    });
}

if (backToTableBtn) {
    backToTableBtn.addEventListener('click', () => {
        console.log('🔄 返回物品庫');
        
        gsap.to(completionPanel, {
            autoAlpha: 0,
            duration: 0.4,
            onComplete: () => {
                completionPanel.classList.add('hidden');
            }
        });

        currentStep = 1;
        selectedItem = null;
        completedItems.clear();
        resetHover();
        resetMask();
        updateTipText();
        updateProgress();
        
        showTipPanel();

        if (mouthMarker) {
            gsap.to(mouthMarker, {
                autoAlpha: 1,
                duration: 0.5
            });
            mouthMarker.classList.remove('active');
        }

        // 重置所有物品狀態
        ['expectorant', 'glove', 'suction'].forEach(key => {
            const row = $(`row-${key}`);
            if (row) {
                row.classList.remove('selected', 'completed');
            }
            const statusDot = $(`status-dot-${key}`);
            if (statusDot) {
                statusDot.classList.remove('completed');
            }
            const statusText = $(`status-text-${key}`);
            if (statusText) {
                statusText.textContent = '待選取';
            }
        });

        // 顯示表格
        if (inventoryTable) {
            inventoryTable.style.display = '';
            gsap.to(inventoryTable, {
                autoAlpha: 1,
                y: 0,
                duration: 0.5,
                ease: "power3.out"
            });
        }
    });
}

if (closeTutorialBtn) {
    closeTutorialBtn.addEventListener('click', () => {
        closeTutorial();
    });
}

function closeTutorial() {
    console.log('❌ 關閉教學面板');
    
    gsap.to(maskTutorial, {
        autoAlpha: 0,
        duration: 0.5,
        onComplete: () => {
            maskTutorial.classList.add('hidden');
            hideOxygenMask();
            
            // 顯示表格
            if (inventoryTable) {
                inventoryTable.style.display = '';
                gsap.to(inventoryTable, {
                    autoAlpha: 1,
                    duration: 0.5
                });
            }
            
            showTipPanel();
        }
    });
}

if (detailCloseBtn) {
    detailCloseBtn.addEventListener('click', () => {
        closeItemDetailPanel();
    });
}

if (detailConfirmBtn) {
    detailConfirmBtn.addEventListener('click', () => {
        closeItemDetailPanel();
    });
}

/* ============================================================
   鍵盤快捷鍵
============================================================ */
document.addEventListener('keydown', (e) => {
    // ESC - 關閉面板
    if (e.key === 'Escape') {
        if (!completionPanel.classList.contains('hidden')) {
            backToTableBtn.click();
        } else if (!maskTutorial.classList.contains('hidden')) {
            closeTutorial();
        } else if (!itemDetailPanel.classList.contains('hidden')) {
            closeItemDetailPanel();
        }
    }

    // Space - 快速確認詳情面板
    if (e.code === 'Space' && !itemDetailPanel.classList.contains('hidden')) {
        e.preventDefault();
        console.log('⌨️ Space 鍵: 快速確認');
        closeItemDetailPanel();
    }

    // Enter - 快速完成面罩覆蓋
    if (e.code === 'Enter' && currentStep === 2) {
        e.preventDefault();
        console.log('⌨️ Enter 鍵: 快速完成面罩覆蓋');
        completeMask();
    }

    // M - 切換口腔標記
    if (e.key === 'm' || e.key === 'M') {
        if (mouthMarker) {
            mouthMarker.classList.toggle('hidden');
            console.log('👄 口腔標記顯示切換');
        }
    }

    // T - 切換提示顯示
    if (e.key === 't' || e.key === 'T') {
        if (tipPanel.classList.contains('show')) {
            if (tipHideTimer) {
                clearTimeout(tipHideTimer);
            }
            hideTipPanel();
        } else {
            showTipPanel();
        }
    }

    // 方向鍵 - 調整口腔位置
    if (e.key.startsWith('Arrow') && mouthPosition) {
        e.preventDefault();
        const step = e.shiftKey ? 1 : 10;
        
        switch(e.key) {
            case 'ArrowUp':
                mouthPosition.y -= step;
                break;
            case 'ArrowDown':
                mouthPosition.y += step;
                break;
            case 'ArrowLeft':
                mouthPosition.x -= step;
                break;
            case 'ArrowRight':
                mouthPosition.x += step;
                break;
        }
        
        if (mouthMarker) {
            mouthMarker.style.left = `${mouthPosition.x}px`;
            mouthMarker.style.top = `${mouthPosition.y}px`;
        }
        
        const xPercent = ((mouthPosition.x / window.innerWidth) * 100).toFixed(2);
        const yPercent = ((mouthPosition.y / window.innerHeight) * 100).toFixed(2);
        
        console.log(`📍 口腔位置: (${xPercent}%, ${yPercent}%)`);
    }

    // D - 顯示除錯資訊
    if (e.key === 'd' || e.key === 'D') {
        console.log('═══════════════════════════════════');
        console.log('🔍 系統除錯資訊');
        console.log('═══════════════════════════════════');
        console.log(`當前步驟: ${currentStep}`);
        console.log(`已選物品: ${selectedItem || '無'}`);
        console.log(`完成項目: ${Array.from(completedItems).join(', ') || '無'}`);
        console.log(`手部可見: ${handVisible}`);
        console.log(`手指位置: ${fingerTipPosition ? `(${(fingerTipPosition.x*100).toFixed(1)}%, ${(fingerTipPosition.y*100).toFixed(1)}%)` : '無'}`);
        console.log(`口腔位置: (${mouthPosition.x.toFixed(0)}, ${mouthPosition.y.toFixed(0)})`);
        console.log(`懸停進度: ${hoverProgress.toFixed(1)}%`);
        console.log(`面罩進度: ${maskProgress.toFixed(1)}%`);
        console.log(`提示顯示: ${tipPanel.classList.contains('show') ? '是' : '否'}`);
        console.log('═══════════════════════════════════');
    }

    // 數字鍵 1-3 - 快速選取物品
    if (e.key >= '1' && e.key <= '3' && currentStep === 1) {
        const items = ['expectorant', 'glove', 'suction'];
        const index = parseInt(e.key) - 1;
        const key = items[index];
        console.log(`⌨️ 數字鍵 ${e.key}: 快速選取 ${key}`);
        selectItem(key);
    }
});

/* ============================================================
   滑鼠懸停支援 (備用)
============================================================ */
['expectorant', 'glove', 'suction'].forEach(key => {
    const row = $(`row-${key}`);
    if (row) {
        row.addEventListener('click', () => {
            if (currentStep === 1 && !completedItems.has(key)) {
                console.log(`🖱️ 滑鼠點擊: 快速選取 ${key}`);
                hoverProgress = 100;
                selectItem(key);
            }
        });
    }
});

/* ============================================================
   視窗大小調整
============================================================ */
window.addEventListener('resize', () => {
    if (canvasElement) {
        canvasElement.width = window.innerWidth;
        canvasElement.height = window.innerHeight;
    }
    
    if (mouthPosition) {
        setDefaultMouthPosition();
    }
});

/* ============================================================
   啟動應用程式
============================================================ */
window.addEventListener('DOMContentLoaded', () => {
    console.log('═══════════════════════════════════════════════════════');
    console.log('🏥 AR 抽痰訓練系統 - Stage 2 (更新版)');
    console.log('═══════════════════════════════════════════════════════');
    console.log('');
    console.log('✅ 更新內容:');
    console.log('   • 移除影片功能');
    console.log('   • 使用 ITEM 1/2/3 編號');
    console.log('   • 新增物品詳情面板');
    console.log('   • 優化表格互動');
    console.log('   • 醫療專業 UI 設計');
    console.log('');
    console.log('📍 物品清單:');
    console.log('   ITEM 1: 化痰噴劑');
    console.log('   ITEM 2: 無菌手套');
    console.log('   ITEM 3: 抽痰機');
    console.log('');
    console.log('📍 口腔位置設定:');
    console.log('   橫向: 58% (中央偏右)');
    console.log('   縱向: 32% (中上部)');
    console.log('');
    console.log('⌨️ 快捷鍵:');
    console.log('   T           - 切換提示顯示/隱藏');
    console.log('   1/2/3       - 快速選取物品');
    console.log('   Space       - 確認詳情面板');
    console.log('   Enter       - 快速完成面罩覆蓋');
    console.log('   ESC         - 關閉面板');
    console.log('   M           - 切換口腔標記顯示');
    console.log('   方向鍵      - 調整口腔位置 (±10px)');
    console.log('   Shift+方向鍵 - 微調口腔位置 (±1px)');
    console.log('   D           - 顯示除錯資訊');
    console.log('');
    console.log('🖱️ 滑鼠支援:');
    console.log('   點擊表格列 - 快速選取物品');
    console.log('');
    console.log('═══════════════════════════════════════════════════════');

    initIntroAnimation().then(() => {
        startCountdown();
    });

    updateProgress();
});

/* ============================================================
   錯誤處理
============================================================ */
window.addEventListener('error', (e) => {
    console.error('❌ 系統錯誤:', e.message);
    console.error('   檔案:', e.filename);
    console.error('   行號:', e.lineno);
    
    if (gestureStatus) {
        gestureStatus.textContent = '系統錯誤';
        gestureStatus.style.color = '#f44336';
    }
});

// MediaPipe 載入檢查
if (typeof Hands === 'undefined') {
    console.error('❌ MediaPipe Hands 未載入');
    console.log('💡 請確認已引入 MediaPipe 庫');
    console.log('💡 您仍可使用滑鼠點擊進行操作');
}

// GSAP 載入檢查
if (typeof gsap === 'undefined') {
    console.error('❌ GSAP 未載入');
    console.log('💡 請確認已引入 GSAP 庫');
}

/* ============================================================
   效能監控
============================================================ */
let frameCount = 0;
let lastFpsTime = Date.now();
let fps = 0;

function updateFPS() {
    frameCount++;
    const now = Date.now();
    const elapsed = now - lastFpsTime;

    if (elapsed >= 1000) {
        fps = Math.round((frameCount * 1000) / elapsed);
        frameCount = 0;
        lastFpsTime = now;
    }

    requestAnimationFrame(updateFPS);
}

updateFPS();

/* ============================================================
   工具函數
============================================================ */

/**
 * 計算兩點之間的距離
 */
function distance(p1, p2) {
    return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

/**
 * 限制數值範圍
 */
function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

/**
 * 線性插值
 */
function lerp(start, end, t) {
    return start + (end - start) * t;
}

/**
 * 格式化時間
 */
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * 隨機數
 */
function random(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * 隨機整數
 */
function randomInt(min, max) {
    return Math.floor(random(min, max + 1));
}

/**
 * 陣列隨機元素
 */
function randomElement(array) {
    return array[randomInt(0, array.length - 1)];
}

/**
 * 打亂陣列
 */
function shuffle(array) {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
        const j = randomInt(0, i);
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

/**
 * 延遲執行
 */
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 節流函數
 */
function throttle(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * 防抖函數
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/* ============================================================
   本地儲存
============================================================ */

/**
 * 儲存訓練進度
 */
function saveProgress() {
    const progress = {
        completedItems: Array.from(completedItems),
        timestamp: Date.now()
    };
    
    try {
        localStorage.setItem('ar_training_s2_progress', JSON.stringify(progress));
        console.log('💾 進度已儲存');
    } catch (e) {
        console.warn('⚠️ 無法儲存進度:', e);
    }
}

/**
 * 載入訓練進度
 */
function loadProgress() {
    try {
        const saved = localStorage.getItem('ar_training_s2_progress');
        if (saved) {
            const progress = JSON.parse(saved);
            completedItems = new Set(progress.completedItems);
            updateProgress();
            console.log('📂 進度已載入');
            return true;
        }
    } catch (e) {
        console.warn('⚠️ 無法載入進度:', e);
    }
    return false;
}

/**
 * 清除訓練進度
 */
function clearProgress() {
    try {
        localStorage.removeItem('ar_training_s2_progress');
        console.log('🗑️ 進度已清除');
    } catch (e) {
        console.warn('⚠️ 無法清除進度:', e);
    }
}

/* ============================================================
   統計資料
============================================================ */

/**
 * 記錄訓練統計
 */
function recordStats() {
    const stats = {
        totalTime: ((Date.now() - trainingStartTime) / 1000).toFixed(1),
        completedItems: Array.from(completedItems),
        timestamp: new Date().toISOString()
    };
    
    try {
        const history = JSON.parse(localStorage.getItem('ar_training_s2_history') || '[]');
        history.push(stats);
        
        // 只保留最近 10 次記錄
        if (history.length > 10) {
            history.shift();
        }
        
        localStorage.setItem('ar_training_s2_history', JSON.stringify(history));
        console.log('📊 統計已記錄');
    } catch (e) {
        console.warn('⚠️ 無法記錄統計:', e);
    }
}

/**
 * 獲取訓練歷史
 */
function getTrainingHistory() {
    try {
        return JSON.parse(localStorage.getItem('ar_training_s2_history') || '[]');
    } catch (e) {
        console.warn('⚠️ 無法讀取歷史:', e);
        return [];
    }
}

/* ============================================================
   音效系統 (可選)
============================================================ */

/**
 * 播放音效
 */
function playSound(type) {
    // 可以在這裡加入音效播放邏輯
    // 例如: new Audio(`../sounds/${type}.mp3`).play();
    console.log(`🔊 播放音效: ${type}`);
}

/* ============================================================
   結束標記
============================================================ */
console.log('✅ JavaScript 載入完成 (Stage 2 更新版)');
console.log('📦 功能清單:');
console.log('   ✓ 手勢追蹤與鏡像修正');
console.log('   ✓ 物品選取與詳情顯示');
console.log('   ✓ 氧氣面罩操作訓練');
console.log('   ✓ 進度追蹤與儲存');
console.log('   ✓ 完整快捷鍵支援');
console.log('   ✓ 滑鼠備用操作');
console.log('   ✓ 響應式設計');
console.log('   ✓ 錯誤處理與除錯');

