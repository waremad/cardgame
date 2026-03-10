/**
 * game.js - JSONデータベース・物理幅計算による自動縮小対応版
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

async function initGame() {
    try {
        const response = await fetch('cards.json');
        if (!response.ok) throw new Error('JSON load failed');
        const cardDatabase = await response.json();
        
        deck = [];
        let idCounter = 1;
        const MIN_DECK_SIZE = 30;

        while (deck.length < MIN_DECK_SIZE) {
            for (const template of cardDatabase) {
                deck.push({ ...template, id: idCounter++ });
                if (deck.length >= MIN_DECK_SIZE) break;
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
        if(logEl) logEl.innerHTML = ''; 
        addLog("システム", `山札${deck.length}枚で開始`, "system");
        render();
        
    } catch (error) {
        console.error("Error:", error);
        alert("cards.json の読み込みに失敗しました。Live Server等のサーバー環境で実行してください。");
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
    if (!player) return;
    const cardIndex = player.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return;

    const card = player.hand[cardIndex];
    if (canPlay(card)) {
        discardPile.push(centerCard);
        centerCard = card; 
        player.hand.splice(cardIndex, 1); 
        lastPlayerToPlay = currentPlayerIndex;
        passCount = 0; 
        addLog(player.name, `${card.name}(${card.number})`, "play");
        
        if (card.effect) applyEffect(card.effect);
        if (player.hand.length === 0) { alert(`${player.name} の勝利！`); initGame(); return; }
        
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
        case "skip": addLog("効果", "スキップ", "system"); currentPlayerIndex = getNextIndex(); break;
        case "draw2":
            let target = getNextIndex();
            addLog("効果", `${players[target].name} +2枚`, "system");
            for(let i=0; i<2; i++) executeDraw(target);
            break;
        case "reverse": isReversed = !isReversed; addLog("効果", "反転", "system"); break;
    }
}

function executeDraw(pIdx) {
    if (deck.length === 0 && discardPile.length > 0) {
        deck = [...discardPile]; discardPile = []; shuffle(deck);
    }
    if (deck.length > 0) players[pIdx].hand.push(deck.pop());
}

function drawCard() {
    executeDraw(currentPlayerIndex);
    hasDrawnInTurn = true;
    addLog(players[currentPlayerIndex].name, "引く", "draw");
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
    centerCard = { id: 0, colors: [], number: 0, name: "流場", ruby: "ながれば", text: "リセット", image: "🌊" };
    passCount = 0;
    if (lastPlayerToPlay !== null) currentPlayerIndex = lastPlayerToPlay;
    lastPlayerToPlay = null;
    hasDrawnInTurn = false;
    addLog("システム", "場が流れました", "system");
    render();
}

function addLog(pName, msg, type) {
    const log = document.getElementById('game-log');
    if(!log) return;
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `<strong>${pName}:</strong> ${msg}`;
    log.appendChild(entry);
    log.scrollTop = log.scrollHeight;
}

function applyStyleToElement(el, colors) {
    if (!el) return;
    el.classList.remove('is-transparent');
    el.style.background = "";

    if (!colors || colors.length === 0) {
        el.classList.add('is-transparent');
    } else if (colors.length === 1) {
        el.style.background = COLOR_MAP[colors[0]].code;
    } else {
        const sorted = [...colors].sort((a,b)=>a-b);
        const stops = sorted.map((c, i) => {
            const code = COLOR_MAP[c].code;
            return `${code} ${(100/sorted.length)*i}%, ${code} ${(100/sorted.length)*(i+1)}%`;
        });
        el.style.background = `linear-gradient(135deg, ${stops.join(', ')})`;
    }
}

/**
 * カードHTML生成（物理幅計算による自動縮小）
 */
function createCardHTML(card) {
    const isFilePath = (card.image && (card.image.includes('.') || card.image.includes('/')));
    const imageHTML = isFilePath 
        ? `<img src="${card.image}" class="card-img-file" onerror="this.style.display='none'">` 
        : `<span class="card-emoji">${card.image || ""}</span>`;

    // 物理幅に基づく縮小率計算
    const calculateScale = (text, fontSize, maxWidth) => {
        if (!text) return 1;
        let estimatedWidth = 0;
        for (let i = 0; i < text.length; i++) {
            estimatedWidth += text.charCodeAt(i) <= 255 ? fontSize * 0.5 : fontSize;
        }
        return estimatedWidth > maxWidth ? (maxWidth / estimatedWidth) : 1;
    };

    const rubyScale = calculateScale(card.ruby, 10, 75);
    const nameScale = calculateScale(card.name, 14, 75);

    return `
        <div class="card-left">
            <div class="card-number-wrapper">
                <div class="card-number-circle">
                    <span class="card-number">${card.number}</span>
                </div>
            </div>
            <div class="card-image-container">${imageHTML}</div>
        </div>
        <div class="card-right">
            <div class="info-box card-ruby">
                <span class="scale-inner" style="transform: scale(${rubyScale});">
                    ${card.ruby || "&nbsp;"}
                </span>
            </div>
            <div class="info-box card-name">
                <span class="scale-inner" style="transform: scale(${nameScale});">
                    ${card.name || ""}
                </span>
            </div>
            <div class="info-box card-text">
                <span class="scale-inner" style="transform: scale(${calculateScale(card.text, 10, 75)});">
                    ${card.text || ""}
                </span>
            </div>
        </div>
    `;
}

function render() {
    const cp = players[currentPlayerIndex];
    if (!cp) return;

    document.getElementById('turn-info').innerText = `${cp.name} の番`;
    document.getElementById('deck-remaining').innerText = deck.length;
    const arrow = document.getElementById('direction-arrow');
    if(arrow) arrow.innerText = isReversed ? "↑" : "↓";

    const oppEl = document.getElementById('opponents-info');
    if(oppEl) {
        oppEl.innerHTML = '';
        players.forEach((p, idx) => {
            const pEl = document.createElement('div');
            pEl.className = `opponent-card ${idx === currentPlayerIndex ? 'active-turn' : ''}`;
            pEl.innerHTML = `<div>${p.name}</div><div>${p.hand.length}枚</div>`;
            oppEl.appendChild(pEl);
        });
    }

    const centerEl = document.getElementById('center-pile');
    if(centerEl) {
        centerEl.innerHTML = '';
        const cCardEl = document.createElement('div');
        cCardEl.className = 'card';
        cCardEl.innerHTML = createCardHTML(centerCard);
        applyStyleToElement(cCardEl, centerCard.colors);
        applyStyleToElement(cCardEl.querySelector('.card-number-circle'), centerCard.colors);
        centerEl.appendChild(cCardEl);
    }

    const handEl = document.getElementById('player-hand');
    if(handEl) {
        handEl.innerHTML = '';
        const size = cp.hand.length;
        const overlap = size > 12 ? -100 : (size > 8 ? -85 : -70);
        cp.hand.forEach((card, idx) => {
            const cardEl = document.createElement('div');
            const playable = canPlay(card);
            cardEl.className = `card ${playable ? 'playable' : 'disabled'}`;
            cardEl.style.marginRight = idx === size - 1 ? "0" : `${overlap}px`;
            cardEl.style.zIndex = idx;
            cardEl.innerHTML = createCardHTML(card);
            applyStyleToElement(cardEl, card.colors);
            applyStyleToElement(cardEl.querySelector('.card-number-circle'), card.colors);
            cardEl.onclick = () => { if(playable) playCard(card.id); };
            handEl.appendChild(cardEl);
        });
    }

    const dBtn = document.getElementById('draw-btn');
    const pBtn = document.getElementById('pass-btn');
    if(dBtn) dBtn.disabled = hasDrawnInTurn;
    if(pBtn) pBtn.disabled = !hasDrawnInTurn;
}

window.onload = initGame;