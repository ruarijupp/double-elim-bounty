const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const generateFullDoubleElimBracket = require('./src/utils/generateFullDoubleElimBracket');

(async () => {
  const sizes = [8, 16, 32, 64];

  for (const size of sizes) {
    console.log(`\n==============================`);
    console.log(`🎯 Testing ${size}-player Double Elimination Bracket`);
    console.log(`==============================`);

    const tournament = await prisma.tournament.create({
      data: { name: `Test ${size}`, format: 'DOUBLE_ELIM', bracketSize: size },
    });

    try {
      await generateFullDoubleElimBracket(tournament.id);
      console.log(`✅ ${size}-player bracket generated successfully`);
    } catch (err) {
      console.error(`❌ ${size}-player bracket failed:`, err.message);
    }
  }

  await prisma.$disconnect();
})();
