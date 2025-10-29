const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const generateFullDoubleElimBracket = require("../utils/generateFullDoubleElimBracket");

async function generateBracketForTournament(req, res) {
  const { id } = req.params;
  try {
    await generateFullDoubleElimBracket(Number(id));
    res.json({ message: "✅ Bracket generated successfully" });
  } catch (err) {
    console.error("❌ Error generating bracket:", err);
    res.status(500).json({ error: err.message });
  }
}

module.exports = { generateBracketForTournament };
