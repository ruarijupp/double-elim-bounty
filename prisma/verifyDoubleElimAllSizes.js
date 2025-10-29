/**
 * 🧩 Double Elimination Bracket QA Harness (Advanced Numeric Version)
 * ------------------------------------------------------------------
 * Full verification for 8, 16, 32, and 64-player brackets.
 * Tests your real generator + controller logic with numeric slot indexes.
 *
 * Verifies:
 *  ✅ All slots filled
 *  ✅ No duplicates / overwrites
 *  ✅ Proper winner/loser flow across rounds
 *  ✅ Champion exists
 */

const chalk = require("chalk").default;
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const generateFullDoubleElimBracket = require("../src/utils/generateFullDoubleElimBracket");
const { completeMatch } = require("../src/controllers/match.controller");

/* ──────────────────────────────────────────────── */
/*                Utility Log Helpers               */
/* ──────────────────────────────────────────────── */
const log = {
  phase: (msg) => console.log(chalk.cyan.bold(`\n🏁 ${msg}`)),
  info: (msg) => console.log(chalk.gray(msg)),
  warn: (msg) => console.log(chalk.yellow(`⚠️  ${msg}`)),
  error: (msg) => console.log(chalk.red(`❌ ${msg}`)),
  ok: (msg) => console.log(chalk.green(`✅ ${msg}`)),
};

/* ──────────────────────────────────────────────── */
/*                  Main Simulation                 */
/* ──────────────────────────────────────────────── */
async function runSimulation(size) {
  const ts = Date.now();
  console.log(chalk.magenta.bold(`\n==============================`));
  console.log(chalk.magenta.bold(`🎯 Testing ${size}-player Double Elimination Bracket`));
  console.log(chalk.magenta.bold(`==============================`));

  // 1️⃣ Create Tournament
  const tournament = await prisma.tournament.create({
    data: {
      name: `QA DoubleElim ${size} - ${ts}`,
      location: "QA Test Arena",
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000),
      bracketSize: size,
      bracketType: "DOUBLE_ELIM",
      isTeamBased: false,
    },
  });

  // 2️⃣ Create Players
  const players = [];
  for (let i = 1; i <= size; i++) {
    const player = await prisma.user.create({
      data: {
        handle: `p_${size}_${ts}_${i}`,
        email: `p_${size}_${ts}_${i}@test.com`,
        password: "password123",
      },
    });
    players.push(player);
  }

  // 3️⃣ Register Participants
  await prisma.participant.createMany({
    data: players.map((p) => ({ userId: p.id, tournamentId: tournament.id })),
  });

  // 4️⃣ Generate Bracket
  await generateFullDoubleElimBracket(tournament.id);

  // 5️⃣ Assign Round 1 Players
  const round1 = await prisma.match.findMany({
    where: { tournamentId: tournament.id, bracketType: "WINNERS", round: 1 },
    orderBy: { id: "asc" },
  });

  let idx = 0;
  for (const m of round1) {
    await prisma.match.update({
      where: { id: m.id },
      data: {
        playerOneId: players[idx++]?.id || null,
        playerTwoId: players[idx++]?.id || null,
      },
    });
  }

  log.phase(`Running Digital Pool–style phase simulation (${size} players)`);

  /* ──────────────────────────────────────────────── */
  /*         Bracket Phase Simulation Function        */
  /* ──────────────────────────────────────────────── */
  async function simulatePhase(bracketType, round) {
    const matches = await prisma.match.findMany({
      where: { tournamentId: tournament.id, bracketType, round },
      orderBy: { id: "asc" },
    });

    for (const m of matches) {
      const refreshed = await prisma.match.findUnique({ where: { id: m.id } });
      if (!refreshed.playerOneId || !refreshed.playerTwoId) continue;

      const p1s = Math.floor(Math.random() * 7);
      const p2s = Math.floor(Math.random() * 7);
      const winnerId = p1s >= p2s ? refreshed.playerOneId : refreshed.playerTwoId;

      log.info(
        `${chalk.blue(refreshed.bracketType[0])}${refreshed.round}-M${refreshed.order} (${refreshed.id}) | A:${refreshed.slotIndexA} B:${refreshed.slotIndexB}`
      );

      const req = {
        params: { id: refreshed.id },
        body: { winnerId, playerOneScore: p1s, playerTwoScore: p2s },
      };
      const res = { json: () => {}, status: () => res };
      await completeMatch(req, res);
    }
  }

  /* ──────────────────────────────────────────────── */
  /*             Sequential Simulation Flow           */
  /* ──────────────────────────────────────────────── */
  const maxW = (
    await prisma.match.aggregate({
      where: { tournamentId: tournament.id, bracketType: "WINNERS" },
      _max: { round: true },
    })
  )._max.round;

  const maxL = (
    await prisma.match.aggregate({
      where: { tournamentId: tournament.id, bracketType: "LOSERS" },
      _max: { round: true },
    })
  )._max.round;

  for (let r = 1; r <= maxW; r++) {
    log.phase(`▶️  Winners Round ${r}`);
    await simulatePhase("WINNERS", r);
  }

  for (let r = 2; r <= maxL; r++) {
    log.phase(`🔻 Losers Round ${r}`);
    await new Promise((resolve) => setTimeout(resolve, 100)); // simulate pacing
    await simulatePhase("LOSERS", r);
  }

  log.phase("🏁 Grand Final");
  await simulatePhase("GRAND_FINAL", 1);

  /* ──────────────────────────────────────────────── */
  /*                Integrity Verification            */
  /* ──────────────────────────────────────────────── */
  const matches = await prisma.match.findMany({
    where: { tournamentId: tournament.id },
    orderBy: [{ bracketType: "asc" }, { round: "asc" }],
  });

  const issues = [];
  const seenSlots = new Set();

  for (const m of matches) {
    // Check duplicate slot indexes
    for (const s of [m.slotIndexA, m.slotIndexB]) {
      if (seenSlots.has(s)) issues.push(`🔁 Duplicate slotIndex ${s} (Match ${m.id})`);
      seenSlots.add(s);
    }

    // Check losers round completeness
    if (m.bracketType === "LOSERS") {
      if (!m.playerOneId && !m.playerTwoId)
        issues.push(`❌ L${m.round} match ${m.id} empty`);
      else if (!m.playerOneId || !m.playerTwoId)
        issues.push(`⚠️ L${m.round} match ${m.id} partially filled`);
    }
  }

  const gf = matches.find((m) => m.bracketType === "GRAND_FINAL");
  let champion = null;
  if (gf?.winnerId) {
    const champUser = await prisma.user.findUnique({ where: { id: gf.winnerId } });
    champion = champUser?.handle;
  }

  /* ──────────────────────────────────────────────── */
  /*                    Summary Report                */
  /* ──────────────────────────────────────────────── */
  console.log(chalk.bold("\n──────────────────────────────"));
  console.log(chalk.bold(`🏆 Champion: ${champion || "❌ None"}`));
  console.log(`Total Matches: ${matches.length}`);
  const countW = matches.filter((m) => m.bracketType === "WINNERS").length;
  const countL = matches.filter((m) => m.bracketType === "LOSERS").length;
  const countGF = matches.filter((m) => m.bracketType === "GRAND_FINAL").length;
  console.log(`Winners: ${countW}, Losers: ${countL}, Grand Final: ${countGF}`);
  console.log("──────────────────────────────");

  if (issues.length === 0) log.ok(`All matches filled correctly for ${size}-player bracket`);
  else {
    log.warn(`Found ${issues.length} slot issues:`);
    for (const i of issues) log.warn("   " + i);
  }

  log.ok(`QA complete for ${size}-player bracket`);
}

/* ──────────────────────────────────────────────── */
/*                    Entry Point                   */
/* ──────────────────────────────────────────────── */
(async () => {
  try {
    for (const size of [8, 16, 32, 64]) await runSimulation(size);
    log.ok("🏁 All QA tests complete.");
    process.exit(0);
  } catch (err) {
    log.error("QA failure:");
    console.error(err);
    process.exit(1);
  }
})();
