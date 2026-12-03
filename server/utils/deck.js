const COLORS = ['red', 'blue', 'green', 'yellow'];
const ACTION_VALUES = ['skip', 'reverse', 'draw2'];
const NUMBER_VALUES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Creates an authoritative UNO deck scaled to player count.
 * @param {number} playerCount - Total number of players participating.
 * @returns {Array} Shuffled deck of cards.
 */
const createDeck = (playerCount = 4) => {
  // Calculate how many 108-card decks are required (1 deck per 10 players)
  const deckMultiplier = Math.max(1, Math.ceil(playerCount / 10));
  const fullDeck = [];

  for (let d = 0; d < deckMultiplier; d++) {
    COLORS.forEach((color) => {
      // One '0' card per color
      fullDeck.push({
        id: `${color}_0_d${d}_${Math.random().toString(36).substring(2, 9)}`,
        color,
        value: '0'
      });

      // Two of each number 1-9 per color
      NUMBER_VALUES.slice(1).forEach((val) => {
        fullDeck.push({
          id: `${color}_${val}_a_d${d}_${Math.random().toString(36).substring(2, 9)}`,
          color,
          value: val
        });
        fullDeck.push({
          id: `${color}_${val}_b_d${d}_${Math.random().toString(36).substring(2, 9)}`,
          color,
          value: val
        });
      });

      // Two of each Action card per color
      ACTION_VALUES.forEach((val) => {
        fullDeck.push({
          id: `${color}_${val}_a_d${d}_${Math.random().toString(36).substring(2, 9)}`,
          color,
          value: val
        });
        fullDeck.push({
          id: `${color}_${val}_b_d${d}_${Math.random().toString(36).substring(2, 9)}`,
          color,
          value: val
        });
      });
    });

    // 4 Wild Cards & 4 Wild Draw Four Cards per deck multiplier
    for (let i = 0; i < 4; i++) {
      fullDeck.push({
        id: `wild_${i}_d${d}_${Math.random().toString(36).substring(2, 9)}`,
        color: 'wild',
        value: 'wild'
      });
      fullDeck.push({
        id: `wild_draw4_${i}_d${d}_${Math.random().toString(36).substring(2, 9)}`,
        color: 'wild',
        value: 'wild_draw4'
      });
    }
  }

  return shuffle(fullDeck);
};

const shuffle = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

module.exports = {
  createDeck,
  shuffle
};