const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function safeAdvance(matchId, slotRef, winnerId) {
  if (!matchId || !winnerId) return;
  const nextMatch = await prisma.match.findUnique({ where: { id: matchId } });
  if (!nextMatch) return;

  const fieldA = "playerOneId";
  const fieldB = "playerTwoId";
  let slotField = null;

  if (typeof slotRef === "number") {
    if (slotRef === nextMatch.slotIndexA) slotField = fieldA;
    else if (slotRef === nextMatch.slotIndexB) slotField = fieldB;
  } else if (slotRef === "A") slotField = fieldA;
  else if (slotRef === "B") slotField = fieldB;

  if (!slotField) {
    if (!nextMatch[fieldA]) slotField = fieldA;
    else if (!nextMatch[fieldB]) slotField = fieldB;
  }

  if (!slotField) return;

  await prisma.match.update({
    where: { id: matchId },
    data: { [slotField]: winnerId },
  });

  console.log(`✅ Advanced player ${winnerId} → match ${matchId} (${slotField})`);
}

async function completeMatch(req, res) {
  const { id } = req.params;
  const { winnerId, playerOneScore, playerTwoScore } = req.body;

  try {
    const match = await prisma.match.update({
      where: { id: Number(id) },
      data: {
        winnerId,
        playerOneScore,
        playerTwoScore,
        status: "COMPLETE",
        completed: true,
      },
    });

    if (match.nextMatchIdWinner && winnerId) {
      await safeAdvance(match.nextMatchIdWinner, match.nextSlotIndexWinner, winnerId);
    }

    if (match.nextMatchIdLoser && winnerId) {
      const loserId =
        match.playerOneId === winnerId ? match.playerTwoId : match.playerOneId;
      if (loserId) {
        await safeAdvance(match.nextMatchIdLoser, match.nextSlotIndexLoser, loserId);
      }
    }

    res.json({ success: true });
  } catch (err) {
    console.error("❌ Error completing match:", err);
    res.status(500).json({ error: "Internal server error" });
  }
}

module.exports = { safeAdvance, completeMatch };
