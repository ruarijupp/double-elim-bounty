/**
 * 🎱 generateFullDoubleElimBracket.js
 * ------------------------------------------------------------
 * Deterministic Digital-Pool-style generator with numeric slot indexing.
 * Each match slot (A/B) gets a unique integer index.
 * Winner/loser paths use numeric linking instead of fragile A/B strings.
 */

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const layoutMaps = require("./layoutMaps");

/* ─────────────────────────────────────────────────────────────── */
/*                    Helper: Safe index resolver                  */
/* ─────────────────────────────────────────────────────────────── */
function getMatch(byBracket, bracketType, round, index) {
  const roundMatches = byBracket[bracketType]?.[round] || [];
  return roundMatches[index] || roundMatches[index - 1] || null;
}

/* ─────────────────────────────────────────────────────────────── */
/*                          MAIN EXPORT                            */
/* ─────────────────────────────────────────────────────────────── */
async function generateFullDoubleElimBracket(tournamentId) {
  console.log("🧩 Generating DOUBLE_ELIM bracket (numeric slot indexing)…");

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
  });
  if (!tournament) throw new Error("Tournament not found");

  const size = tournament.bracketSize;
  const map = layoutMaps[size];
  if (!map) throw new Error(`Missing layout map for size ${size}`);

  /* 1️⃣  Clear previous matches */
  await prisma.match.deleteMany({ where: { tournamentId } });

  const allMatches = [];
  let globalSlotCounter = 0; // unique slot indexer

  /* 2️⃣  Build raw matches (WINNERS) */
  for (const [roundStr, arr] of Object.entries(map.winnerPositions)) {
    const round = Number(roundStr);
    for (let i = 0; i < arr.length; i++) {
      const slotA = ++globalSlotCounter;
      const slotB = ++globalSlotCounter;
      allMatches.push({
        tournamentId,
        round,
        order: i + 1,
        bracketType: "WINNERS",
        status: "PENDING",
        completed: false,
        slotIndexA: slotA,
        slotIndexB: slotB,
      });
    }
  }

  /* 3️⃣  Build raw matches (LOSERS) */
  for (const [roundStr, arr] of Object.entries(map.loserPositions)) {
    const round = Number(roundStr);
    for (let i = 0; i < arr.length; i++) {
      const slotA = ++globalSlotCounter;
      const slotB = ++globalSlotCounter;
      allMatches.push({
        tournamentId,
        round,
        order: i + 1,
        bracketType: "LOSERS",
        status: "PENDING",
        completed: false,
        slotIndexA: slotA,
        slotIndexB: slotB,
      });
    }
  }

  /* 4️⃣  Add grand final match */
  const gfSlotA = ++globalSlotCounter;
  const gfSlotB = ++globalSlotCounter;
  allMatches.push({
    tournamentId,
    round: 1,
    order: 1,
    bracketType: "GRAND_FINAL",
    status: "PENDING",
    completed: false,
    slotIndexA: gfSlotA,
    slotIndexB: gfSlotB,
  });

  /* 5️⃣  Insert all matches */
  const created = await prisma.$transaction(
    allMatches.map((m) => prisma.match.create({ data: m }))
  );

  /* 6️⃣  Build lookup maps */
  const byBracket = { WINNERS: {}, LOSERS: {}, GRAND_FINAL: {} };
  for (const m of created) {
    if (!byBracket[m.bracketType][m.round]) byBracket[m.bracketType][m.round] = [];
    byBracket[m.bracketType][m.round].push(m);
  }

  const updates = [];

  /* ============================================================
     7️⃣  WINNERS → next WINNERS
  ============================================================ */
  for (const [roundStr] of Object.entries(map.winnerPositions)) {
    const round = Number(roundStr);
    const fromMatches = byBracket.WINNERS[round] || [];
    const toMatches = byBracket.WINNERS[round + 1] || [];
    fromMatches.forEach((m, i) => {
      const next = toMatches[Math.floor(i / 2)];
      const slotField = i % 2 === 0 ? "slotIndexA" : "slotIndexB";
      if (next) {
        console.log(`🔗 W${round}-M${m.order} → W${next.round}-M${next.order} (${slotField})`);
        updates.push(
          prisma.match.update({
            where: { id: m.id },
            data: {
              nextMatchIdWinner: next.id,
              nextSlotIndexWinner: next[slotField],
            },
          })
        );
      }
    });
  }

  /* ============================================================
     8️⃣  WINNERS → LOSERS
  ============================================================ */
  if (map.winnerToLoserLinks?.length) {
    for (const link of map.winnerToLoserLinks) {
      const from = getMatch(byBracket, "WINNERS", link.fromRound, link.fromIndex);
      const to = getMatch(byBracket, "LOSERS", link.toRound, link.toIndex);
      if (from && to) {
        const slotField = link.fromIndex % 2 === 0 ? "slotIndexA" : "slotIndexB";
        console.log(
          `🔻 W${link.fromRound}-M${link.fromIndex + 1} loser → L${link.toRound}-M${link.toIndex + 1} (${slotField})`
        );
        updates.push(
          prisma.match.update({
            where: { id: from.id },
            data: {
              nextMatchIdLoser: to.id,
              nextSlotIndexLoser: to[slotField],
            },
          })
        );
      }
    }
  }

  /* ============================================================
     9️⃣  LOSERS → LOSERS
  ============================================================ */
  if (map.loserToLoserLinks?.length) {
    for (const link of map.loserToLoserLinks) {
      const from = getMatch(byBracket, "LOSERS", link.fromRound, link.fromIndex);
      const to = getMatch(byBracket, "LOSERS", link.toRound, link.toIndex);
      if (from && to) {
        const slotField = link.fromIndex % 2 === 0 ? "slotIndexA" : "slotIndexB";
        console.log(
          `🔗 L${link.fromRound}-M${link.fromIndex + 1} → L${link.toRound}-M${link.toIndex + 1} (${slotField})`
        );
        updates.push(
          prisma.match.update({
            where: { id: from.id },
            data: {
              nextMatchIdWinner: to.id,
              nextSlotIndexWinner: to[slotField],
            },
          })
        );
      }
    }
  }

  /* ============================================================
     🔟  FINALS
  ============================================================ */
  const lastWinnerRound = Math.max(...Object.keys(map.winnerPositions).map(Number));
  const lastLoserRound = Math.max(...Object.keys(map.loserPositions).map(Number));
  const finalWinner = getMatch(byBracket, "WINNERS", lastWinnerRound, 0);
  const finalLoser = getMatch(byBracket, "LOSERS", lastLoserRound, 0);
  const grandFinal = getMatch(byBracket, "GRAND_FINAL", 1, 0);

  if (finalWinner && grandFinal) {
    console.log(`🏁 W${lastWinnerRound}-M${finalWinner.order} → GRAND FINAL (A)`);
    updates.push(
      prisma.match.update({
        where: { id: finalWinner.id },
        data: {
          nextMatchIdWinner: grandFinal.id,
          nextSlotIndexWinner: grandFinal.slotIndexA,
        },
      })
    );
  }

  if (finalLoser && grandFinal) {
    console.log(`🏁 L${lastLoserRound}-M${finalLoser.order} → GRAND FINAL (B)`);
    updates.push(
      prisma.match.update({
        where: { id: finalLoser.id },
        data: {
          nextMatchIdWinner: grandFinal.id,
          nextSlotIndexWinner: grandFinal.slotIndexB,
        },
      })
    );
  }

  await prisma.$transaction(updates);
  console.log(`✅ Double-elimination bracket generated for ${size} players.\n`);
}

module.exports = generateFullDoubleElimBracket;
