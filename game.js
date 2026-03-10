let deck = [];
let players = [];
let currentPlayerIndex = 0;
let centerCard = { colors: [], number: 0 }; 
let discardPile = [];
let passCount = 0; 
let lastPlayerToPlay = null; 
let hasDrawnInTurn = false;   

const PLAYER_COUNT = 4; 

function initGame() {
    deck = createDeck();
    shuffle(deck);
    discardPile = [];
    document.getElementById('game-log').innerHTML = ''; 
    
    players = [];
    for (let i = 0; i < PLAYER_COUNT; i++) {
        players.push({
            id: i,
            name: `Player ${i + 1}`,
            hand: deck.splice(0, 5) 
        });
    }
    
    centerCard = { colors: [], number: 0 }; 
    passCount = 0;
    lastPlayerToPlay = null;
    hasDrawnInTurn = false;
    
    addLog("システム", "ゲーム開始！", "system");
    render();
}

function addLog(playerName, message, type) {
    const logContent = document.getElementById('game-log');
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `<strong>${playerName}:</strong> ${message}`;
    logContent.appendChild(entry);
    logContent.scrollTop = logContent.scrollHeight; 
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function canPlay(card) {
    if (lastPlayerToPlay === null) return true;
    if (card.number >= centerCard.number) return true;
    const hasCommonColor = card.colors.some(c => centerCard.colors.includes(c));
    if (hasCommonColor) return true;
    return false;
}

function applyCardStyle(el, colors) {
    if (colors.length === 0) {
        el.style.background = "#555";
    } else if (colors.length === 1) {
        el.style.background = COLOR_MAP[colors[0]].code;
    } else {
        const sortedColors = [...colors].sort((a, b) => a - b);
        const stops = sortedColors.map((cIndex, i) => {
            const colorCode = COLOR_MAP[cIndex].code;
            const start = (100 / sortedColors.length) * i;
            const end = (100 / sortedColors.length) * (i + 1);
            return `${colorCode} ${start}%, ${colorCode} ${end}%`;
        });
        el.style.background = `linear-gradient(135deg, ${stops.join(', ')})`;
    }
}

function playCard(cardId) {
    const player = players[currentPlayerIndex];
    const cardIndex = player.hand.findIndex(c => c.id === cardId);
    const card = player.hand[cardIndex];

    if (canPlay(card)) {
        if (centerCard.colors.length > 0 || centerCard.number > 0) {
            discardPile.push(centerCard);
        }
        
        centerCard = card; 
        player.hand.splice(cardIndex, 1); 
        lastPlayerToPlay = currentPlayerIndex;
        passCount = 0; 
        
        addLog(player.name, `${card.number} を出しました (${card.colors.length}色持ち)`, "play");
        
        if (checkWin(player)) return;
        nextTurn();
    }
}

function drawCard() {
    if (deck.length === 0) {
        if (discardPile.length > 0) {
            deck = [...discardPile];
            discardPile = [];
            shuffle(deck);
            addLog("システム", "捨て札を山札に補充しました", "system");
        } else {
            hasDrawnInTurn = true;
            addLog(players[currentPlayerIndex].name, "山札がなく引けませんでした", "system");
            render();
            return;
        }
    }

    const newCard = deck.pop();
    players[currentPlayerIndex].hand.push(newCard);
    hasDrawnInTurn = true; 
    addLog(players[currentPlayerIndex].name, "カードを1枚引きました", "draw");
    render(); 
}

function passTurn() {
    if (!hasDrawnInTurn) return;
    
    addLog(players[currentPlayerIndex].name, "パスしました", "pass");

    // 誰かがカードを出している状態（場が進行中）の場合
    if (lastPlayerToPlay !== null) {
        passCount++;
        // 自分以外全員がパスしたなら、最後に出した人が親になる
        if (passCount >= PLAYER_COUNT - 1) {
            resetField();
            return;
        }
    } else {
        // 場が空の状態でのパスは、単に次の人に親の権利が移るだけ（passCountは増やさない）
        passCount = 0;
    }

    nextTurn();
}

function resetField() {
    // 場に出ているカードを捨て札へ
    if (centerCard.colors.length > 0 || centerCard.number > 0) {
        discardPile.push(centerCard);
    }
    centerCard = { colors: [], number: 0 }; 
    passCount = 0;
    
    // 最後に出した人を次の手番にする
    if (lastPlayerToPlay !== null) {
        currentPlayerIndex = lastPlayerToPlay;
    }
    
    lastPlayerToPlay = null; // 親フラグをリセット
    addLog("システム", "場が流れました。新しい親の番です", "system");
    hasDrawnInTurn = false;
    render();
}

function nextTurn() {
    currentPlayerIndex = (currentPlayerIndex + 1) % PLAYER_COUNT;
    hasDrawnInTurn = false; 
    render();
}

function checkWin(player) {
    if (player.hand.length === 0) {
        addLog("システム", `${player.name} の勝利！`, "system");
        alert(`${player.name} の勝利です！`);
        initGame();
        return true;
    }
    return false;
}

function render() {
    const currentPlayer = players[currentPlayerIndex];
    document.getElementById('turn-info').innerText = `${currentPlayer.name} の番です`;
    document.getElementById('deck-remaining').innerText = deck.length;

    const opponentsEl = document.getElementById('opponents-info');
    opponentsEl.innerHTML = '';
    players.forEach((p, index) => {
        const pEl = document.createElement('div');
        pEl.className = `opponent-card ${index === currentPlayerIndex ? 'active-turn' : ''}`;
        pEl.innerHTML = `
            <div class="opponent-name">${p.name}</div>
            <div class="opponent-count">${p.hand.length}枚</div>
        `;
        opponentsEl.appendChild(pEl);
    });

    const centerEl = document.getElementById('center-pile');
    centerEl.innerHTML = '';
    const cCardEl = document.createElement('div');
    cCardEl.className = 'card';
    cCardEl.innerHTML = `<span class="card-number">${centerCard.number}</span>`;
    applyCardStyle(cCardEl, centerCard.colors);
    centerEl.appendChild(cCardEl);

    const handEl = document.getElementById('player-hand');
    handEl.innerHTML = '';
    currentPlayer.hand.forEach(card => {
        const cardEl = document.createElement('div');
        const isPlayable = canPlay(card);
        cardEl.className = `card ${isPlayable ? 'playable' : 'disabled'}`;
        cardEl.innerHTML = `<span class="card-number">${card.number}</span>`;
        applyCardStyle(cardEl, card.colors);
        if (isPlayable) cardEl.onclick = () => playCard(card.id);
        handEl.appendChild(cardEl);
    });

    const drawBtn = document.getElementById('draw-btn');
    const passBtn = document.getElementById('pass-btn');
    drawBtn.disabled = hasDrawnInTurn;
    passBtn.disabled = !hasDrawnInTurn;
}

window.onload = initGame;