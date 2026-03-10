// カードの基本データ
const COLORS = ['red', 'blue', 'green', 'yellow'];
const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function createDeck() {
    let deck = [];
    let id = 0;
    COLORS.forEach(color => {
        NUMBERS.forEach(num => {
            deck.push({
                id: id++,
                color: color,
                number: num
            });
        });
    });
    return deck;
}