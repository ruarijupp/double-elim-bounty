# 🧩 Double Elimination Bracket Bounty — $100

Fix the linking logic in `generateFullDoubleElimBracket.js` so that all matches and slots advance correctly
for bracket sizes 8, 16, 32, and 64.

## ✅ Provided
- `generateFullDoubleElimBracket.js` – current generator logic
- `layoutMaps.js` – mapping data
- `verifyDoubleElimAllSizes.js` – QA harness
- `schema.prisma` – minimal DB schema
- `index.js` – test runner

## 🧠 Your Task
Ensure that:
- Every winner and loser correctly links to its next match.
- `nextMatchIdWinner`, `nextSlotIndexWinner`, `nextMatchIdLoser`, and `nextSlotIndexLoser` are all valid.
- The verification script (`node prisma/verifyDoubleElimAllSizes.js`) passes for all bracket sizes.

## 🧪 How to Test
```bash
npm install
cp .env.example .env
npx prisma migrate dev
node prisma/verifyDoubleElimAllSizes.js
