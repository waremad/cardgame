// 指定された順序で色を定義 (1.黒 2.白 3.赤 4.青 5.黄 6.緑 7.紫 8.橙)
const COLOR_MAP = {
    0: { name: 'black',  code: '#202020' },
    1: { name: 'white',  code: '#ffffff' },
    2: { name: 'red',    code: '#e74c3c' },
    3: { name: 'blue',   code: '#3498db' },
    4: { name: 'yellow', code: '#f1c40f' },
    5: { name: 'green',  code: '#2ecc71' },
    6: { name: 'purple', code: '#9b59b6' },
    7: { name: 'orange', code: '#e67e22' }
};

function createDeck() {
    let deck = [];
    let id = 0;
    
    // --- 1. 通常のランダムデッキ生成 ---
    for (let num = 0; num <= 9; num++) {
        for (let i = 0; i < 4; i++) {
            const colorCount = Math.floor(Math.random() * 3) + 1; 
            const allIndices = Object.keys(COLOR_MAP).map(Number);
            // ランダムに選んだあと、数値順(指定の並び順)にソート
            const selectedColors = allIndices
                .sort(() => 0.5 - Math.random())
                .slice(0, colorCount)
                .sort((a, b) => a - b);

            deck.push({
                id: id++,
                number: num,
                colors: selectedColors
            });
        }
    }

    // --- 2. 特定の色数（0〜8色）のカードを追加 ---
    for (let count = 0; count <= 8; count++) {
        for (let i = 0; i < 5; i++) {
            const num = Math.floor(Math.random() * 10);
            const allIndices = Object.keys(COLOR_MAP).map(Number);
            // 指定数選んでから、数値順にソート
            const selectedColors = allIndices
                .sort(() => 0.5 - Math.random())
                .slice(0, count)
                .sort((a, b) => a - b);

            deck.push({
                id: id++,
                number: num,
                colors: selectedColors
            });
        }
    }

    return deck;
}