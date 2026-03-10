let deck = [];
let players = [];
let currentPlayerIndex = 0;
let centerCard = { color: 'gray', number: 0 }; 
let discardPile = [];
let passCount = 0; 
let lastPlayerToPlay = null; 
let hasDrawnInTurn = false;   

const PLAYER_COUNT = 4; 

function initGame() {
    deck = createDeck();
    shuffle(deck);
    
    players = [];
    for (let i = 0; i < PLAYER_COUNT; i++) {
        players.push({
            id: i,
            name: `Player ${i + 1}`,
            hand: deck.splice(0, 5) 
        });
    }
    
    centerCard = { color: 'gray', number: 0 };
    passCount = 0;
    lastPlayerToPlay = null;
    hasDrawnInTurn = false;
    
    showMessage("ゲーム開始！同じ色か、場以上の数字を出せます。");
    render();
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// 出せるかどうかの判定関数
function canPlay(card) {
    // 自分が親（場がリセットされた直後）なら何でも出せる
    if (centerCard.color === 'gray') return true;
    
    // 同じ色、または場以上の数字
    return card.color === centerCard.color || card.number >= centerCard.number;
}

function playCard(cardId) {
    const player = players[currentPlayerIndex];
    const cardIndex = player.hand.findIndex(c => c.id === cardId);
    const card = player.hand[cardIndex];

    if (canPlay(card)) {
        discardPile.push(centerCard); 
        centerCard = card; 
        player.hand.splice(cardIndex, 1); 
        
        lastPlayerToPlay = currentPlayerIndex;
        passCount = 0; 
        
        if (checkWin(player)) return;
        
        showMessage(`${player.name} が ${card.color} の ${card.number} を出しました。`);
        nextTurn();
    }
}

function drawCard() {
    const player = players[currentPlayerIndex];
    if (deck.length > 0) {
        const newCard = deck.pop();
        player.hand.push(newCard);
        hasDrawnInTurn = true; 
        showMessage("カードを引きました。出すかパスか選んでください。");
        render(); 
    } else {
        hasDrawnInTurn = true;
        showMessage("山札がないため、そのままパス可能です。");
        render();
    }
}

function passTurn() {
    if (!hasDrawnInTurn) return;

    passCount++;
    showMessage(`${players[currentPlayerIndex].name} がパスしました。`);

    // 自分以外の全員がパスした場合（他3名など）
    if (passCount >= PLAYER_COUNT - 1 && lastPlayerToPlay !== null) {
        resetField();
    } else {
        nextTurn();
    }
}

function resetField() {
    discardPile.push(centerCard);
    centerCard = { color: 'gray', number: 0 }; 
    passCount = 0;
    
    // 最後に出したプレイヤーの番にする
    currentPlayerIndex = lastPlayerToPlay;
    lastPlayerToPlay = null;
    
    showMessage("場が流れました。あなたの番です。");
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
        alert(`${player.name} の勝利です！`);
        initGame();
        return true;
    }
    return false;
}

function showMessage(msg) {
    const msgEl = document.getElementById('game-message');
    msgEl.innerText = msg;
}

function render() {
    const player = players[currentPlayerIndex];
    document.getElementById('turn-info').innerText = `${player.name} の番です`;
    
    const centerEl = document.getElementById('center-pile');
    centerEl.innerHTML = `<div class="card ${centerCard.color}">${centerCard.number}</div>`;

    const handEl = document.getElementById('player-hand');
    handEl.innerHTML = '';
    
    player.hand.forEach(card => {
        const cardEl = document.createElement('div');
        const isPlayable = canPlay(card);
        
        cardEl.className = `card ${card.color} ${isPlayable ? 'playable' : 'disabled'}`;
        cardEl.innerText = card.number;

        if (isPlayable) {
            cardEl.onclick = () => playCard(card.id);
        }
        handEl.appendChild(cardEl);
    });

    const drawBtn = document.getElementById('draw-btn');
    const passBtn = document.getElementById('pass-btn');

    // 1ターンに1回だけ引ける
    drawBtn.disabled = hasDrawnInTurn;
    // 引いた後のみパスできる
    passBtn.disabled = !hasDrawnInTurn;

    // 自分が親（場が0）のときはパス・ドロー不可（必ず出す）
    if (lastPlayerToPlay === null || lastPlayerToPlay === currentPlayerIndex) {
        passBtn.disabled = true;
        drawBtn.disabled = true;
    }
}

window.onload = initGame;