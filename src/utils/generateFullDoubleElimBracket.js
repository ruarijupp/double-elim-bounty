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
function getMatch(byBracket, bracketType, round, order) {
  const roundMatches = byBracket[bracketType]?.[round] || [];
  return roundMatches.find((m) => m.order === order) || null;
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
    allMatches.map((m) => prisma.match.create({ data: m })),
  );

  /* 6️⃣  Build lookup maps */
  const byBracket = { WINNERS: {}, LOSERS: {}, GRAND_FINAL: {} };
  for (const m of created) {
    if (!byBracket[m.bracketType][m.round])
      byBracket[m.bracketType][m.round] = [];
    byBracket[m.bracketType][m.round].push(m);
  }

  const updates = [];

  // Link winners bracket
  for (const round of Object.keys(byBracket.WINNERS).map(Number)) {
    for (const match of byBracket.WINNERS[round]) {
      const nextRound = round + 1;
      const nextMatchOrder = Math.ceil(match.order / 2);
      const nextMatch = getMatch(
        byBracket,
        "WINNERS",
        nextRound,
        nextMatchOrder,
      );
      if (nextMatch) {
        const slot = match.order % 2 === 1 ? "slotIndexA" : "slotIndexB";
        updates.push(
          prisma.match.update({
            where: { id: match.id },
            data: {
              nextMatchIdWinner: nextMatch.id,
              nextSlotIndexWinner: nextMatch[slot],
            },
          }),
        );
      }
    }
  }

  // Link losers
  const loserRounds = Object.keys(byBracket.LOSERS).map(Number);
  for (const round of loserRounds) {
    for (const match of byBracket.LOSERS[round]) {
      const fromWinner = map.winnerToLoserLinks.find(
        (l) => l.toRound === round && l.toIndex + 1 === match.order,
      );
      const fromLoser = map.loserToLoserLinks.find(
        (l) => l.toRound === round && l.toIndex + 1 === match.order,
      );

      // --- FIXED LOSER LINKING LOGIC (correctly sets nextMatchIdLoser OR nextMatchIdWinner) --- //
      const incomingCounts = {}; // track how many incoming links a destination loser match has

      // For each loser match, gather both winner→loser and loser→loser links that target it.
      // Assign the first incoming to slotIndexA and the second to slotIndexB.
      // But write the correct field on the source match:
      // - if the source is from WINNERS: write nextMatchIdLoser / nextSlotIndexLoser
      // - if the source is from LOSERS:  write nextMatchIdWinner / nextSlotIndexWinner
      const loserRounds = Object.keys(byBracket.LOSERS).map(Number);
      for (const round of loserRounds) {
        for (const match of byBracket.LOSERS[round]) {
          // Build incoming links with their source type annotated
          const winnerLinks = (map.winnerToLoserLinks || [])
            .filter((l) => l.toRound === round && l.toIndex + 1 === match.order)
            .map((l) => ({ ...l, sourceType: "WINNERS" }));

          const loserLinks = (map.loserToLoserLinks || [])
            .filter((l) => l.toRound === round && l.toIndex + 1 === match.order)
            .map((l) => ({ ...l, sourceType: "LOSERS" }));

          const linksIn = [...winnerLinks, ...loserLinks];

          for (const link of linksIn) {
            const sourceType = link.sourceType; // 'WINNERS' or 'LOSERS'
            const sourceRound = link.fromRound;
            const sourceOrder = link.fromIndex + 1;

            const sourceMatch = getMatch(
              byBracket,
              sourceType,
              sourceRound,
              sourceOrder,
            );
            if (!sourceMatch) continue;

            // Decide whether to use slotIndexA or slotIndexB for this destination match
            const destKey = `${match.bracketType}-${match.round}-${match.order}`;
            if (!incomingCounts[destKey]) incomingCounts[destKey] = 0;
            const useSlot =
              incomingCounts[destKey] === 0 ? "slotIndexA" : "slotIndexB";
            incomingCounts[destKey]++;

            if (sourceType === "WINNERS") {
              // Winner match's loser should drop into this losers match
              updates.push(
                prisma.match.update({
                  where: { id: sourceMatch.id },
                  data: {
                    nextMatchIdLoser: match.id,
                    nextSlotIndexLoser: match[useSlot],
                  },
                }),
              );
            } else {
              // Source is a LOSERS match; its *winner* should advance within the losers bracket
              updates.push(
                prisma.match.update({
                  where: { id: sourceMatch.id },
                  data: {
                    nextMatchIdWinner: match.id,
                    nextSlotIndexWinner: match[useSlot],
                  },
                }),
              );
            }
          }
        }
      }
    }
  }

  // Link finals
  const lastWinner =
    byBracket.WINNERS[
      Math.max(...Object.keys(byBracket.WINNERS).map(Number))
    ][0];
  const lastLoser =
    byBracket.LOSERS[Math.max(...Object.keys(byBracket.LOSERS).map(Number))][0];
  const grandFinal = byBracket.GRAND_FINAL[1][0];

  updates.push(
    prisma.match.update({
      where: { id: lastWinner.id },
      data: {
        nextMatchIdWinner: grandFinal.id,
        nextSlotIndexWinner: grandFinal.slotIndexA,
      },
    }),
  );

  updates.push(
    prisma.match.update({
      where: { id: lastLoser.id },
      data: {
        nextMatchIdWinner: grandFinal.id,
        nextSlotIndexWinner: grandFinal.slotIndexB,
      },
    }),
  );

  await prisma.$transaction(updates);
  console.log(`✅ Double-elimination bracket generated for ${size} players.\n`);
}

module.exports = generateFullDoubleElimBracket;
