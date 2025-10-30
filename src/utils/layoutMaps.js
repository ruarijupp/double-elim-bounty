/**
 * 🎱 Double Elimination Layout Maps — Digital Pool Style (Programmatic, corrected)
 *
 * Generates links deterministically using the ratio: toIndex = Math.floor(i / (fromCount/toCount))
 */

function range(n) {
  return Array.from({ length: n }, (_, i) => i);
}

function linksFromTo(fromRound, fromCount, toRound, toCount, kind = "WINNERS") {
  // returns array of objects { fromRound, fromIndex: i, toRound, toIndex }
  // mapping each i in [0..fromCount-1] to j in [0..toCount-1] evenly.
  if (fromCount <= 0 || toCount <= 0) return [];
  const ratio = fromCount / toCount;
  return range(fromCount).map((i) => ({
    fromRound,
    fromIndex: i,
    toRound,
    toIndex: Math.floor(i / ratio),
  }));
}

const layoutMaps = {
  /* ---------------- 8-player (explicit small map) ---------------- */
  8: {
    winnerPositions: {
      1: [0, 1, 2, 3], // 4 matches
      2: [0, 1], // 2 matches
      3: [0], // winners final
    },
    loserPositions: {
      2: [0, 1], // drop-1 (W1 losers)
      3: [0, 1], // merge-1
      4: [0], // merge-2 (L3 winners + W3 loser)
    },
    grandFinalPosition: { 1: [0] },

    // explicit (small) — kept same semantics, but consistent
    winnerToLoserLinks: [
      // W1 -> L2 (8 players => W1 has 4 matches; losers->L2 matches: 4 -> 2)
      { fromRound: 1, fromIndex: 0, toRound: 2, toIndex: 0 },
      { fromRound: 1, fromIndex: 1, toRound: 2, toIndex: 0 },
      { fromRound: 1, fromIndex: 2, toRound: 2, toIndex: 1 },
      { fromRound: 1, fromIndex: 3, toRound: 2, toIndex: 1 },

      // W2 -> L3 (2 winners matches -> 2 L3 slots)
      { fromRound: 2, fromIndex: 0, toRound: 3, toIndex: 0 },
      { fromRound: 2, fromIndex: 1, toRound: 3, toIndex: 1 },

      // W3 -> L4
      { fromRound: 3, fromIndex: 0, toRound: 4, toIndex: 0 },
    ],

    loserToLoserLinks: [
      // L2 -> L3 (L2 has 2 matches -> L3 has 2 matches)
      { fromRound: 2, fromIndex: 0, toRound: 3, toIndex: 0 },
      { fromRound: 2, fromIndex: 1, toRound: 3, toIndex: 1 },

      // L3 -> L4 (L3 has 2 matches -> L4 has 1 match: indices 0,0)
      { fromRound: 3, fromIndex: 0, toRound: 4, toIndex: 0 },
      { fromRound: 3, fromIndex: 1, toRound: 4, toIndex: 0 },
    ],
  },

  /* ---------------- 16-player (programmatic) ---------------- */
  16: (() => {
    // winnerPositions / loserPositions already correct in shape
    const winnerPositions = {
      1: range(8),
      2: range(4),
      3: range(2),
      4: [0],
    };
    const loserPositions = {
      2: range(4), // drop-1
      3: range(4), // merge-1
      4: range(2), // drop-2
      5: range(2), // merge-2
      6: [0], // drop-3 + merge
    };

    // Build winner->loser links:
    // W1 (4 matches) -> L2 (4 matches?) careful: W1 has 8 matches? Actually W1 round contains 8 matches (players pairs)
    // Using the form used earlier: W1 -> L2: fromCount = winnerPositions[1].length (8)?? Wait winners at round1 are 8 matches.
    // For this generator we think in "matches per winners round": winnerPositions[1] length = 8 matches (correct).
    const w1_count = winnerPositions[1].length; // 8 matches
    const w2_count = winnerPositions[2].length; // 4 matches
    const w3_count = winnerPositions[3].length; // 2 matches
    const w4_count = winnerPositions[4].length; // 1 match

    const l2_count = loserPositions[2].length; // 4
    const l3_count = loserPositions[3].length; // 4
    const l4_count = loserPositions[4].length; // 2
    const l5_count = loserPositions[5].length; // 2
    const l6_count = loserPositions[6].length; // 1

    const winnerToLoserLinks = [
      // W1 -> L2: 8 -> 4
      ...linksFromTo(1, w1_count, 2, l2_count),
      // W2 -> L3: 4 -> 4 (one-to-one)
      ...linksFromTo(2, w2_count, 3, l3_count),
      // W3 -> L5: 2 -> 2 (one-to-one)
      ...linksFromTo(3, w3_count, 5, l5_count),
      // W4 -> L6: 1 -> 1
      ...linksFromTo(4, w4_count, 6, l6_count),
    ];

    const loserToLoserLinks = [
      // L2 -> L3: 4 -> 4 (one-to-one)
      ...linksFromTo(2, l2_count, 3, l3_count),
      // L3 -> L4: 4 -> 2
      ...linksFromTo(3, l3_count, 4, l4_count),
      // L4 -> L5: 2 -> 2
      ...linksFromTo(4, l4_count, 5, l5_count),
      // L5 -> L6: 2 -> 1
      ...linksFromTo(5, l5_count, 6, l6_count),
    ];

    return {
      winnerPositions,
      loserPositions,
      grandFinalPosition: { 1: [0] },
      winnerToLoserLinks,
      loserToLoserLinks,
    };
  })(),

  /* ---------------- 32-player (programmatic) ---------------- */
  32: (() => {
    const winnerPositions = {
      1: range(16),
      2: range(8),
      3: range(4),
      4: range(2),
      5: [0],
    };
    const loserPositions = {
      2: range(8),
      3: range(8),
      4: range(4),
      5: range(4),
      6: range(2),
      7: range(2),
      8: [0],
    };

    const w1_count = winnerPositions[1].length; //16
    const w2_count = winnerPositions[2].length; //8
    const w3_count = winnerPositions[3].length; //4
    const w4_count = winnerPositions[4].length; //2
    const w5_count = winnerPositions[5].length; //1

    const l2_count = loserPositions[2].length; //8
    const l3_count = loserPositions[3].length; //8
    const l4_count = loserPositions[4].length; //4
    const l5_count = loserPositions[5].length; //4
    const l6_count = loserPositions[6].length; //2
    const l7_count = loserPositions[7].length; //2
    const l8_count = loserPositions[8].length; //1

    const winnerToLoserLinks = [
      ...linksFromTo(1, w1_count, 2, l2_count),
      ...linksFromTo(2, w2_count, 3, l3_count),
      ...linksFromTo(3, w3_count, 5, l5_count),
      ...linksFromTo(4, w4_count, 7, l7_count),
      ...linksFromTo(5, w5_count, 8, l8_count),
    ];

    const loserToLoserLinks = [
      ...linksFromTo(2, l2_count, 3, l3_count),
      ...linksFromTo(3, l3_count, 4, l4_count),
      ...linksFromTo(4, l4_count, 5, l5_count),
      ...linksFromTo(5, l5_count, 6, l6_count),
      ...linksFromTo(6, l6_count, 7, l7_count),
      ...linksFromTo(7, l7_count, 8, l8_count),
    ];

    return {
      winnerPositions,
      loserPositions,
      grandFinalPosition: { 1: [0] },
      winnerToLoserLinks,
      loserToLoserLinks,
    };
  })(),

  /* ---------------- 64-player (programmatic) ---------------- */
  64: (() => {
    const winnerPositions = {
      1: range(32),
      2: range(16),
      3: range(8),
      4: range(4),
      5: range(2),
      6: [0],
    };
    const loserPositions = {
      2: range(16),
      3: range(16),
      4: range(8),
      5: range(8),
      6: range(4),
      7: range(4),
      8: range(2),
      9: range(2),
      10: [0],
    };

    const w1_count = winnerPositions[1].length; //32
    const w2_count = winnerPositions[2].length; //16
    const w3_count = winnerPositions[3].length; //8
    const w4_count = winnerPositions[4].length; //4
    const w5_count = winnerPositions[5].length; //2
    const w6_count = winnerPositions[6].length; //1

    const l2_count = loserPositions[2].length; //16
    const l3_count = loserPositions[3].length; //16
    const l4_count = loserPositions[4].length; //8
    const l5_count = loserPositions[5].length; //8
    const l6_count = loserPositions[6].length; //4
    const l7_count = loserPositions[7].length; //4
    const l8_count = loserPositions[8].length; //2
    const l9_count = loserPositions[9].length; //2
    const l10_count = loserPositions[10].length; //1

    const winnerToLoserLinks = [
      ...linksFromTo(1, w1_count, 2, l2_count),
      ...linksFromTo(2, w2_count, 3, l3_count),
      ...linksFromTo(3, w3_count, 5, l5_count),
      ...linksFromTo(4, w4_count, 7, l7_count),
      ...linksFromTo(5, w5_count, 9, l9_count),
      ...linksFromTo(6, w6_count, 10, l10_count),
    ];

    const loserToLoserLinks = [
      ...linksFromTo(2, l2_count, 3, l3_count),
      ...linksFromTo(3, l3_count, 4, l4_count),
      ...linksFromTo(4, l4_count, 5, l5_count),
      ...linksFromTo(5, l5_count, 6, l6_count),
      ...linksFromTo(6, l6_count, 7, l7_count),
      ...linksFromTo(7, l7_count, 8, l8_count),
      ...linksFromTo(8, l8_count, 9, l9_count),
      ...linksFromTo(9, l9_count, 10, l10_count),
    ];

    return {
      winnerPositions,
      loserPositions,
      grandFinalPosition: { 1: [0] },
      winnerToLoserLinks,
      loserToLoserLinks,
    };
  })(),
};

module.exports = layoutMaps;
