/**
 * game.js - 数字円カラー・手札最適化版
 */

if (typeof COLOR_MAP === 'undefined') {
    window.COLOR_MAP = {
        0: { name: 'black',  code: '#202020' },
        1: { name: 'white',  code: '#ffffff' },
        2: { name: 'red',    code: '#e74c3c' },
        3: { name: 'blue',   code: '#3498db' },
        4: { name: 'yellow', code: '#f1c40f' },
        5: { name: 'green',  code: '#2ecc71' },
        6: { name: 'purple', code: '#9b59b6' },
        7: { name: 'orange', code: '#e67e22' }
    };
}

let deck = [];
let players = [];
let currentPlayerIndex = 0;
let centerCard = null;
let discardPile = [];
let passCount = 0;
let lastPlayerToPlay = null;
let hasDrawnInTurn = false;
let isReversed = false;

const PLAYER_COUNT = 4;
const CARD_WIDTH = 160;
const CARD_HEIGHT = 110;
const MAX_HAND_SIZE = 15;

function getTextWidth(text, font) {
    const canvas = getTextWidth.canvas || (getTextWidth.canvas = document.createElement("canvas"));
    const context = canvas.getContext("2d");
    context.font = font;
    return context.measureText(text).width;
}

function autoAdjustFontSize(element, maxFontSize) {
    if (!element) return;
    const text = element.innerText.trim();
    if (!text) return;
    const maxWidth = element.clientWidth - 4;
    let fontSize = maxFontSize;
    while (fontSize > 6) {
        const width = getTextWidth(text, `${fontSize}px sans-serif`);
        if (width <= maxWidth) break;
        fontSize--;
    }
    element.style.fontSize = `${fontSize}px`;
}

/**
 * name用: 15文字以下は縮小、16文字以上就是改行
 */
function autoAdjustName(element) {
    if (!element) return;
    const text = element.innerText.trim();
    if (!text) return;
    
    const maxWidth = element.clientWidth - 4;
    const maxHeight = element.clientHeight;
    
    // 15文字以下は縮小のみ
    if (text.length <= 15) {
        let fontSize = 14;
        while (fontSize > 6) {
            const width = getTextWidth(text, `bold ${fontSize}px sans-serif`);
            if (width <= maxWidth) break;
            fontSize--;
        }
        element.style.fontSize = `${fontSize}px`;
        element.style.lineHeight = '1.1';
    } else {
        // 16文字以上就是改行
        element.style.whiteSpace = 'normal';
        element.style.wordWrap = 'break-word';
        
        // 改行しながらフォントサイズも縮小
        let fontSize = 14;
        while (fontSize > 6) {
            element.style.fontSize = `${fontSize}px`;
            element.style.lineHeight = '1.1';
            
            // 改行なしで収まるか確認
            const singleLineWidth = getTextWidth(text, `bold ${fontSize}px sans-serif`);
            if (singleLineWidth <= maxWidth) {
                // 1行で収まる
                break;
            }
            
            // 2行で収まるか確認
            const halfLength = Math.ceil(text.length / 2);
            const line1 = text.substring(0, halfLength);
            const line2 = text.substring(halfLength);
            const maxLineWidth = Math.max(
                getTextWidth(line1, `bold ${fontSize}px sans-serif`),
                getTextWidth(line2, `bold ${fontSize}px sans-serif`)
            );
            
            // 2行でも高さ不足の場合はフォントサイズを落とす
            const requiredHeight = fontSize * 2.2;
            if (maxLineWidth <= maxWidth && requiredHeight <= maxHeight) {
                // 2行で収まる
                break;
            }
            fontSize--;
        }
    }
}

/**
 * ruby用: 縮小のみ（改行なし）、nameより小さめ
 */
function autoAdjustRuby(element) {
    if (!element) return;
    const text = element.innerText.trim();
    if (!text) return;
    
    const maxWidth = element.clientWidth - 4;
    let fontSize = 9; // nameより小さめ
    while (fontSize > 4) {
        const width = getTextWidth(text, `${fontSize}px sans-serif`);
        if (width <= maxWidth) break;
        fontSize--;
    }
    element.style.fontSize = `${fontSize}px`;
}

/**
 * text用: 改行しつつ、枠をはみ出ないよう縮小
 */
function autoAdjustText(element) {
    if (!element) return;
    const text = element.innerText.trim();
    if (!text) return;
    
    const maxWidth = element.clientWidth - 4;
    const maxHeight = element.clientHeight;
    
    let fontSize = 10;
    let found = false;
    
    while (fontSize >= 6) {
        element.style.fontSize = `${fontSize}px`;
        element.style.lineHeight = '1.1';
        
        // テキストを分割して収まるか確認
        const lines = [];
        let currentLine = '';
        
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const testLine = currentLine + char;
            const width = getTextWidth(testLine, `${fontSize}px sans-serif`);
            
            if (width > maxWidth) {
                if (currentLine) {
                    lines.push(currentLine);
                    currentLine = char;
                } else {
                    // 1文字が収まらない
                    break;
                }
            } else {
                currentLine = testLine;
            }
        }
        
        if (currentLine) {
            lines.push(currentLine);
        }
        
        const requiredHeight = lines.length * fontSize * 1.2;
        
        if (lines.length > 0 && requiredHeight <= maxHeight) {
            found = true;
            break;
        }
        
        fontSize--;
    }
    
    if (!found) {
        // 最小フォントサイズでも収まらない場合は切り詰め
        element.style.fontSize = '6px';
        element.style.lineHeight = '1.1';
    }
}

/**
 * number用: 4文字以上で横幅を3文字分幅に縮小
 */
function autoAdjustNumber(element) {
    if (!element) return;
    const text = element.innerText.trim();
    if (!text) return;
    
    const maxWidth = element.clientWidth;
    
    // 4文字以上の場合のみ横幅を3文字分幅に縮小
    if (text.length >= 4) {
        // 3文字分の幅を基準にする
        const threeCharWidth = getTextWidth(text.substring(0, 3), '900 1.6rem sans-serif');
        const targetScale = threeCharWidth / getTextWidth(text, '900 1.6rem sans-serif');
        const finalScale = Math.min(targetScale, 1);
        element.style.transform = `scaleX(${finalScale})`;
        element.style.transformOrigin = 'center';
    } else {
        element.style.transform = '';
    }
}

/**
 * 手札の重なりを最適計算（1〜15 枚、スクロール不要）
 */
/**
 * 手札の重なりを最適計算（1〜15 枚、スクロール不要）
 */
function calculateOptimalOverlap(handSize, containerWidth) {
    if (handSize <= 1) return 0;
    
    // 15 枚でも収まるように計算
    const minVisibleWidth = 40; // 最小でも見える幅
    const maxOverlap = -(CARD_WIDTH - minVisibleWidth); // -120px
    
    // 必要な総幅
    const totalWidthNeeded = CARD_WIDTH + (handSize - 1) * (CARD_WIDTH + maxOverlap);
    
    if (totalWidthNeeded <= containerWidth) {
        // 15 枚でも収まる場合は、もう少し間隔を広げる
        const idealOverlap = (containerWidth - CARD_WIDTH) / (handSize - 1) - CARD_WIDTH;
        return Math.min(idealOverlap, -20); // -20px が最大（重ならない）
    } else {
        // ぎりぎり収める
        return maxOverlap;
    }
}

function render() {
    const cp = players[currentPlayerIndex];
    if (!cp) return;

    // 1. プレイヤー情報
    const oppEl = document.getElementById('opponents-info');
    if (oppEl) {
        oppEl.innerHTML = '';
        players.forEach((p, idx) => {
            const isActive = (idx === currentPlayerIndex);
            const pEl = document.createElement('div');
            pEl.className = `opponent-card ${isActive ? 'active-turn' : ''}`;
            const arrow = isReversed ? "↑" : "↓";
            pEl.innerHTML = `<div>${p.name} <small>(${p.hand.length}枚)</small></div>${isActive ? `<span class="turn-arrow">${arrow}</span>` : ''}`;
            oppEl.appendChild(pEl);
        });
    }

    // 2. 方向矢印
    const arrowContainer = document.getElementById('direction-arrow-container');
    if (arrowContainer) {
        arrowContainer.innerHTML = isReversed ? '↑↑↑' : '↓↓↓';
    }

    // 3. 場札
    const centerEl = document.getElementById('center-pile');
    if (centerEl) {
        centerEl.innerHTML = '';
        const cCardEl = document.createElement('div');
        cCardEl.className = 'card';
        cCardEl.style.position = 'relative';
        cCardEl.innerHTML = createCardHTML(centerCard);
        applyStyleToElement(cCardEl, centerCard.colors);
        centerEl.appendChild(cCardEl);
    }

    // 4. 手札（最適化レイアウト）
    const handEl = document.getElementById('player-hand');
    if (handEl) {
        handEl.innerHTML = '';
        const handSize = cp.hand.length;
        
        const mainBoard = document.querySelector('.main-board');
        const containerWidth = mainBoard ? mainBoard.clientWidth - 40 : window.innerWidth * 0.85;
        
        // 重なりを最適計算（1〜15 枚、スクロール不要）
        const overlap = calculateOptimalOverlap(handSize, containerWidth);
        
        // 横スクロールは常に無効
        handEl.classList.remove('scroll-enabled');
        handEl.style.width = '100%';
        handEl.style.overflowX = 'visible';

        if (handSize === 0) {
            handEl.innerHTML = '<div style="color:#666;text-align:center;padding-top:50px;font-size:1.2rem">手札なし</div>';
        } else {
            // 中央揃え計算
            const totalHandWidth = CARD_WIDTH + (handSize - 1) * (CARD_WIDTH + overlap);
            const offset = Math.max(0, (containerWidth - totalHandWidth) / 2);

            cp.hand.forEach((card, idx) => {
                const cardEl = document.createElement('div');
                const playable = canPlay(card);
                cardEl.className = `card ${playable ? 'playable' : 'disabled'}`;
                cardEl.style.left = `${offset + idx * (CARD_WIDTH + overlap)}px`;
                cardEl.style.zIndex = idx + 1;
                cardEl.innerHTML = createCardHTML(card);
                applyStyleToElement(cardEl, card.colors);
                cardEl.onclick = () => { 
                    if (playable) playCard(card.id); 
                };
                handEl.appendChild(cardEl);
            });
        }
    }

    // 5. ボタン
    const drawBtn = document.getElementById('draw-btn');
    const passBtn = document.getElementById('pass-btn');
    if (drawBtn) drawBtn.disabled = hasDrawnInTurn;
    if (passBtn) passBtn.disabled = !hasDrawnInTurn;
    
    const deckEl = document.getElementById('deck-remaining');
    const turnEl = document.getElementById('turn-info');
    if (deckEl) deckEl.innerText = deck.length;
    if (turnEl) turnEl.innerText = `${cp.name} の番`;

    // 6. フォント調整
    setTimeout(() => {
        // ruby: 縮小のみ（改行なし）、nameより小さめ
        document.querySelectorAll('.card-ruby').forEach(el => autoAdjustRuby(el));
        // name: 15文字以下は縮小、16文字以上就是改行
        document.querySelectorAll('.card-name').forEach(el => autoAdjustName(el));
        // text: 改行しつつ、枠をはみ出ないよう縮小
        document.querySelectorAll('.card-text').forEach(el => autoAdjustText(el));
        // number: 4文字以上で横幅を縮小
        document.querySelectorAll('.card-number').forEach(el => autoAdjustNumber(el));
    }, 0);
}

function createCardHTML(card) {
    if (!card) return '';
    const isFilePath = (card.image && (card.image.includes('.') || card.image.includes('/')));
    const imageHTML = isFilePath
        ? `<img src="${card.image}" class="card-img-file" onerror="this.style.display='none'">`
        : `<span class="card-emoji">${card.image || '🃏'}</span>`;
    
    return `
        <div class="card-inner">
            <div class="card-left">
                <div class="card-number-wrapper">
                    <div class="card-number-circle"><span class="card-number">${card.number}</span></div>
                </div>
                <div class="card-image-container">${imageHTML}</div>
            </div>
            <div class="card-right">
                <div class="info-box card-ruby">${card.ruby || ''}</div>
                <div class="info-box card-name">${card.name || ''}</div>
                <div class="info-box card-text">${card.text || ''}</div>
            </div>
        </div>
    `;
}

async function initGame() {
    try {
        const response = await fetch('cards.json');
        const cardDatabase = await response.json();
        deck = [];
        let idCounter = 1;
        const minDeckSize = PLAYER_COUNT * 20 + 20;
        while (deck.length < minDeckSize) {
            for (const template of cardDatabase) {
                deck.push({ ...template, id: idCounter++ });
                if (deck.length >= minDeckSize) break;
            }
        }
        shuffle(deck);
        players = [];
        for (let i = 0; i < PLAYER_COUNT; i++) {
            players.push({ id: i, name: `Player ${i + 1}`, hand: deck.splice(0, 5) });
        }
        centerCard = { id: 0, colors: [], number: 0, name: "開始札", ruby: "かいしふだ", text: "ゲームスタート！", image: "🏁" };
        lastPlayerToPlay = null;
        passCount = 0;
        hasDrawnInTurn = false;
        currentPlayerIndex = 0;
        isReversed = false;
        const logEl = document.getElementById('game-log');
        if (logEl) logEl.innerHTML = '';
        addLog("システム", "ゲームを開始しました", "system");
        render();
    } catch (e) {
        console.error("初期化エラー:", e);
        alert("ゲームの読み込みに失敗しました。");
    }
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function getNextIndex() {
    const step = isReversed ? -1 : 1;
    return (currentPlayerIndex + step + PLAYER_COUNT) % PLAYER_COUNT;
}

function playCard(cardId) {
    const player = players[currentPlayerIndex];
    const idx = player.hand.findIndex(c => c.id === cardId);
    if (idx === -1) return;
    const card = player.hand[idx];
    if (canPlay(card)) {
        discardPile.push(centerCard);
        centerCard = card;
        player.hand.splice(idx, 1);
        lastPlayerToPlay = currentPlayerIndex;
        passCount = 0;
        addLog(player.name, `${card.name} をプレイ`, "play");
        if (card.effect) applyEffect(card.effect);
        if (player.hand.length === 0) {
            alert(`${player.name} の勝利！`);
            setTimeout(initGame, 1000);
            return;
        }
        currentPlayerIndex = getNextIndex();
        hasDrawnInTurn = false;
        render();
    }
}

function canPlay(card) {
    if (!card || !centerCard) return false;
    if (lastPlayerToPlay === null) return true;
    if (card.number >= centerCard.number) return true;
    return card.colors.some(c => centerCard.colors.includes(c));
}

function applyEffect(effect) {
    switch (effect) {
        case "skip":
            addLog("効果", "次のプレイヤーをスキップ", "system");
            currentPlayerIndex = getNextIndex();
            break;
        case "draw2":
            let target = getNextIndex();
            addLog("効果", `${players[target].name} が 2 枚引く`, "system");
            for (let i = 0; i < 2; i++) executeDraw(target);
            break;
        case "reverse":
            isReversed = !isReversed;
            addLog("効果", "ターン順序が反転", "system");
            break;
    }
}

function executeDraw(pIdx) {
    if (deck.length === 0 && discardPile.length > 0) {
        deck = [...discardPile];
        discardPile = [];
        shuffle(deck);
        addLog("システム", "山札をシャッフル", "system");
    }
    if (deck.length > 0) {
        const card = deck.pop();
        players[pIdx].hand.push(card);
        return card;
    }
    return null;
}

function drawCard() {
    if (hasDrawnInTurn) return;
    const drawn = executeDraw(currentPlayerIndex);
    if (drawn) {
        hasDrawnInTurn = true;
        addLog(players[currentPlayerIndex].name, "1 枚引いた", "draw");
    }
    render();
}

function passTurn() {
    if (!hasDrawnInTurn) return;
    addLog(players[currentPlayerIndex].name, "パス", "pass");
    if (lastPlayerToPlay !== null && ++passCount >= PLAYER_COUNT - 1) {
        resetField();
        return;
    }
    currentPlayerIndex = getNextIndex();
    hasDrawnInTurn = false;
    render();
}

function resetField() {
    centerCard = { id: 0, colors: [], number: 0, name: "流場", ruby: "ながれば", text: "場リセット", image: "🌊" };
    passCount = 0;
    if (lastPlayerToPlay !== null) currentPlayerIndex = lastPlayerToPlay;
    lastPlayerToPlay = null;
    hasDrawnInTurn = false;
    addLog("システム", "場をリセット", "system");
    render();
}

function addLog(pName, msg, type) {
    const log = document.getElementById('game-log');
    if (!log) return;
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `<strong>${pName}:</strong> ${msg}`;
    log.appendChild(entry);
    log.scrollTop = log.scrollHeight;
}

/**
 * ★★ 修正：カードと数字円の両方に色を適用 ★★
 */
function applyStyleToElement(el, colors) {
    if (!el) return;
    
    const inner = el.querySelector('.card-inner');
    const numberCircle = el.querySelector('.card-number-circle');
    
    if (!inner || !numberCircle) return;
    
    el.classList.remove('is-transparent');
    
    if (!colors || colors.length === 0) {
        // 透明カード
        el.classList.add('is-transparent');
        inner.style.background = "";
        numberCircle.style.background = "";
        numberCircle.classList.add('is-transparent');
    } else if (colors.length === 1) {
        // 単色
        const colorCode = COLOR_MAP[colors[0]].code;
        inner.style.background = colorCode;
        numberCircle.style.background = colorCode;
        numberCircle.classList.remove('is-transparent');
    } else {
        // 複数色：グラデーション
        const stops = colors.map((c, i) => {
            const start = (100 / colors.length) * i;
            const end = (100 / colors.length) * (i + 1);
            return `${COLOR_MAP[c].code} ${start}%, ${COLOR_MAP[c].code} ${end}%`;
        });
        const gradient = `linear-gradient(135deg, ${stops.join(', ')})`;
        inner.style.background = gradient;
        numberCircle.style.background = gradient;
        numberCircle.classList.remove('is-transparent');
    }
}

window.addEventListener('resize', () => {
    if (window._resizeTimer) clearTimeout(window._resizeTimer);
    window._resizeTimer = setTimeout(render, 150);
});

window.onload = initGame;