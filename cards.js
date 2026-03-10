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
    const effectData = {
        "skip": { name: "跳過", ruby: "スキップ", text: "一人飛ばす", img: "⏭️" },
        "draw2": { name: "二枚拾", ruby: "ドローツー", text: "二枚引く", img: "➕2️⃣" },
        "reverse": { name: "反転", ruby: "リバース", text: "順序逆転", img: "🔄" },
        null: { name: "通常札", ruby: "つうじょう", text: "効果なし", img: "🃏" }
    };
    const effectKeys = [null, null, null, "skip", "draw2", "reverse"];

    for (let i = 0; i < 100; i++) {
        const num = Math.floor(Math.random() * 21) - 5; 
        const colorCount = Math.floor(Math.random() * 4);
        const selectedColors = Object.keys(COLOR_MAP).map(Number)
            .sort(() => 0.5 - Math.random()).slice(0, colorCount).sort((a, b) => a - b);
        
        const effectKey = effectKeys[Math.floor(Math.random() * effectKeys.length)];
        const info = effectData[effectKey];

        deck.push({
            id: id++,
            name: info.name,
            ruby: info.ruby,
            number: num,
            colors: selectedColors,
            effect: effectKey,
            text: info.text,
            image: info.img
        });
    }
    return deck;
}