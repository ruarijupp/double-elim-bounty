/**
 * 🎱 Double Elimination Layout Maps — Digital Pool Style (Final)
 * ------------------------------------------------------------
 * Alternating "drop" (losers arrive) and "merge" (losers advance)
 * phases for each winners round.  Every loser round is either fed
 * from a winners drop or from a previous loser merge — never both.
 */

const layoutMaps = {
  /* ============================================================
     🧩 8-Player Double Elimination
  ============================================================ */
  8: {
    winnerPositions: {
      1: [0, 1, 2, 3], // 4 matches
      2: [0, 1],        // 2 matches
      3: [0],           // Winners final
    },
    loserPositions: {
      2: [0, 1], // Drop-1  (W1 losers)
      3: [0, 1], // Merge-1 (L2 winners + W2 losers)
      4: [0],    // Merge-2 (L3 winners + W3 loser)
    },
    grandFinalPosition: { 1: [0] },

    winnerToLoserLinks: [
      // W1 → L2
      { fromRound: 1, fromIndex: 0, toRound: 2, toIndex: 0 },
      { fromRound: 1, fromIndex: 1, toRound: 2, toIndex: 0 },
      { fromRound: 1, fromIndex: 2, toRound: 2, toIndex: 1 },
      { fromRound: 1, fromIndex: 3, toRound: 2, toIndex: 1 },

      // W2 → L3
      { fromRound: 2, fromIndex: 0, toRound: 3, toIndex: 0 },
      { fromRound: 2, fromIndex: 1, toRound: 3, toIndex: 1 },

      // W3 → L4
      { fromRound: 3, fromIndex: 0, toRound: 4, toIndex: 0 },
    ],

    loserToLoserLinks: [
      // L2 → L3
      { fromRound: 2, fromIndex: 0, toRound: 3, toIndex: 0 },
      { fromRound: 2, fromIndex: 1, toRound: 3, toIndex: 1 },
      // L3 → L4
      { fromRound: 3, fromIndex: 0, toRound: 4, toIndex: 0 },
      { fromRound: 3, fromIndex: 1, toRound: 4, toIndex: 0 },
    ],
  },

  /* ============================================================
     🧩 16-Player Double Elimination
  ============================================================ */
  16: {
    winnerPositions: {
      1: Array.from({ length: 8 }, (_, i) => i),
      2: Array.from({ length: 4 }, (_, i) => i),
      3: Array.from({ length: 2 }, (_, i) => i),
      4: [0],
    },
    loserPositions: {
      2: [0, 1, 2, 3], // Drop-1
      3: [0, 1, 2, 3], // Merge-1
      4: [0, 1],       // Drop-2
      5: [0, 1],       // Merge-2
      6: [0],          // Drop-3 (losers of W3) + Merge with L5
    },
    grandFinalPosition: { 1: [0] },

    winnerToLoserLinks: [
      // W1 → L2
      ...Array.from({ length: 8 }, (_, i) => ({
        fromRound: 1,
        fromIndex: i,
        toRound: 2,
        toIndex: Math.floor(i / 2),
      })),
      // W2 → L3
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 2,
        fromIndex: i,
        toRound: 3,
        toIndex: Math.floor(i / 2),
      })),
      // W3 → L5
      ...Array.from({ length: 2 }, (_, i) => ({
        fromRound: 3,
        fromIndex: i,
        toRound: 5,
        toIndex: i,
      })),
      // W4 → L6
      { fromRound: 4, fromIndex: 0, toRound: 6, toIndex: 0 },
    ],

    loserToLoserLinks: [
      // L2 → L3
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 2,
        fromIndex: i,
        toRound: 3,
        toIndex: i,
      })),
      // L3 → L4
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 3,
        fromIndex: i,
        toRound: 4,
        toIndex: Math.floor(i / 2),
      })),
      // L4 → L5
      ...Array.from({ length: 2 }, (_, i) => ({
        fromRound: 4,
        fromIndex: i,
        toRound: 5,
        toIndex: i,
      })),
      // L5 → L6
      { fromRound: 5, fromIndex: 0, toRound: 6, toIndex: 0 },
      { fromRound: 5, fromIndex: 1, toRound: 6, toIndex: 0 },
    ],
  },

  /* ============================================================
     🧩 32-Player Double Elimination
  ============================================================ */
  32: {
    winnerPositions: {
      1: Array.from({ length: 16 }, (_, i) => i),
      2: Array.from({ length: 8 }, (_, i) => i),
      3: Array.from({ length: 4 }, (_, i) => i),
      4: Array.from({ length: 2 }, (_, i) => i),
      5: [0],
    },
    loserPositions: {
      2: Array.from({ length: 8 }, (_, i) => i), // Drop-1
      3: Array.from({ length: 8 }, (_, i) => i), // Merge-1
      4: Array.from({ length: 4 }, (_, i) => i), // Drop-2
      5: Array.from({ length: 4 }, (_, i) => i), // Merge-2
      6: Array.from({ length: 2 }, (_, i) => i), // Drop-3
      7: Array.from({ length: 2 }, (_, i) => i), // Merge-3
      8: [0], // Drop-4
    },
    grandFinalPosition: { 1: [0] },

    winnerToLoserLinks: [
      // W1 → L2
      ...Array.from({ length: 16 }, (_, i) => ({
        fromRound: 1,
        fromIndex: i,
        toRound: 2,
        toIndex: Math.floor(i / 2),
      })),
      // W2 → L3
      ...Array.from({ length: 8 }, (_, i) => ({
        fromRound: 2,
        fromIndex: i,
        toRound: 3,
        toIndex: Math.floor(i / 2),
      })),
      // W3 → L5
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 3,
        fromIndex: i,
        toRound: 5,
        toIndex: Math.floor(i / 2),
      })),
      // W4 → L7
      ...Array.from({ length: 2 }, (_, i) => ({
        fromRound: 4,
        fromIndex: i,
        toRound: 7,
        toIndex: i,
      })),
      // W5 → L8
      { fromRound: 5, fromIndex: 0, toRound: 8, toIndex: 0 },
    ],

    loserToLoserLinks: [
      // L2 → L3
      ...Array.from({ length: 8 }, (_, i) => ({
        fromRound: 2,
        fromIndex: i,
        toRound: 3,
        toIndex: i,
      })),
      // L3 → L4
      ...Array.from({ length: 8 }, (_, i) => ({
        fromRound: 3,
        fromIndex: i,
        toRound: 4,
        toIndex: Math.floor(i / 2),
      })),
      // L4 → L5
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 4,
        fromIndex: i,
        toRound: 5,
        toIndex: i,
      })),
      // L5 → L6
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 5,
        fromIndex: i,
        toRound: 6,
        toIndex: Math.floor(i / 2),
      })),
      // L6 → L7
      ...Array.from({ length: 2 }, (_, i) => ({
        fromRound: 6,
        fromIndex: i,
        toRound: 7,
        toIndex: i,
      })),
      // L7 → L8
      { fromRound: 7, fromIndex: 0, toRound: 8, toIndex: 0 },
      { fromRound: 7, fromIndex: 1, toRound: 8, toIndex: 0 },
    ],
  },

  /* ============================================================
     🧩 64-Player Double Elimination
  ============================================================ */
  64: {
    winnerPositions: {
      1: Array.from({ length: 32 }, (_, i) => i),
      2: Array.from({ length: 16 }, (_, i) => i),
      3: Array.from({ length: 8 }, (_, i) => i),
      4: Array.from({ length: 4 }, (_, i) => i),
      5: Array.from({ length: 2 }, (_, i) => i),
      6: [0],
    },
    loserPositions: {
      2: Array.from({ length: 16 }, (_, i) => i),
      3: Array.from({ length: 16 }, (_, i) => i),
      4: Array.from({ length: 8 }, (_, i) => i),
      5: Array.from({ length: 8 }, (_, i) => i),
      6: Array.from({ length: 4 }, (_, i) => i),
      7: Array.from({ length: 4 }, (_, i) => i),
      8: Array.from({ length: 2 }, (_, i) => i),
      9: Array.from({ length: 2 }, (_, i) => i),
      10: [0],
    },
    grandFinalPosition: { 1: [0] },

    winnerToLoserLinks: [
      // W1 → L2
      ...Array.from({ length: 32 }, (_, i) => ({
        fromRound: 1,
        fromIndex: i,
        toRound: 2,
        toIndex: Math.floor(i / 2),
      })),
      // W2 → L3
      ...Array.from({ length: 16 }, (_, i) => ({
        fromRound: 2,
        fromIndex: i,
        toRound: 3,
        toIndex: Math.floor(i / 2),
      })),
      // W3 → L5
      ...Array.from({ length: 8 }, (_, i) => ({
        fromRound: 3,
        fromIndex: i,
        toRound: 5,
        toIndex: Math.floor(i / 2),
      })),
      // W4 → L7
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 4,
        fromIndex: i,
        toRound: 7,
        toIndex: Math.floor(i / 2),
      })),
      // W5 → L9
      ...Array.from({ length: 2 }, (_, i) => ({
        fromRound: 5,
        fromIndex: i,
        toRound: 9,
        toIndex: i,
      })),
      // W6 → L10
      { fromRound: 6, fromIndex: 0, toRound: 10, toIndex: 0 },
    ],

    loserToLoserLinks: [
      // Drop / Merge progression
      ...Array.from({ length: 16 }, (_, i) => ({
        fromRound: 2,
        fromIndex: i,
        toRound: 3,
        toIndex: i,
      })),
      ...Array.from({ length: 16 }, (_, i) => ({
        fromRound: 3,
        fromIndex: i,
        toRound: 4,
        toIndex: Math.floor(i / 2),
      })),
      ...Array.from({ length: 8 }, (_, i) => ({
        fromRound: 4,
        fromIndex: i,
        toRound: 5,
        toIndex: i,
      })),
      ...Array.from({ length: 8 }, (_, i) => ({
        fromRound: 5,
        fromIndex: i,
        toRound: 6,
        toIndex: Math.floor(i / 2),
      })),
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 6,
        fromIndex: i,
        toRound: 7,
        toIndex: i,
      })),
      ...Array.from({ length: 4 }, (_, i) => ({
        fromRound: 7,
        fromIndex: i,
        toRound: 8,
        toIndex: Math.floor(i / 2),
      })),
      ...Array.from({ length: 2 }, (_, i) => ({
        fromRound: 8,
        fromIndex: i,
        toRound: 9,
        toIndex: i,
      })),
      { fromRound: 9, fromIndex: 0, toRound: 10, toIndex: 0 },
      { fromRound: 9, fromIndex: 1, toRound: 10, toIndex: 0 },
    ],
  },
};

module.exports = layoutMaps;
