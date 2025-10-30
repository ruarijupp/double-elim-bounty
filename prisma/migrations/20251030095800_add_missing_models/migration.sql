-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN "bracketType" TEXT;
ALTER TABLE "Tournament" ADD COLUMN "endDate" DATETIME;
ALTER TABLE "Tournament" ADD COLUMN "isTeamBased" BOOLEAN;
ALTER TABLE "Tournament" ADD COLUMN "location" TEXT;
ALTER TABLE "Tournament" ADD COLUMN "startDate" DATETIME;

-- CreateTable
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "handle" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Participant" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tournamentId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    CONSTRAINT "Participant_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Participant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Match" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tournamentId" INTEGER NOT NULL,
    "round" INTEGER NOT NULL,
    "bracketType" TEXT NOT NULL,
    "order" INTEGER,
    "slotIndexA" INTEGER,
    "slotIndexB" INTEGER,
    "nextMatchIdWinner" INTEGER,
    "nextSlotIndexWinner" INTEGER,
    "nextMatchIdLoser" INTEGER,
    "nextSlotIndexLoser" INTEGER,
    "status" TEXT,
    "completed" BOOLEAN,
    "playerOneId" INTEGER,
    "playerTwoId" INTEGER,
    "winnerId" INTEGER,
    CONSTRAINT "Match_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Match_playerOneId_fkey" FOREIGN KEY ("playerOneId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Match_playerTwoId_fkey" FOREIGN KEY ("playerTwoId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Match_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Match" ("bracketType", "completed", "id", "nextMatchIdLoser", "nextMatchIdWinner", "nextSlotIndexLoser", "nextSlotIndexWinner", "order", "round", "slotIndexA", "slotIndexB", "status", "tournamentId") SELECT "bracketType", "completed", "id", "nextMatchIdLoser", "nextMatchIdWinner", "nextSlotIndexLoser", "nextSlotIndexWinner", "order", "round", "slotIndexA", "slotIndexB", "status", "tournamentId" FROM "Match";
DROP TABLE "Match";
ALTER TABLE "new_Match" RENAME TO "Match";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "User_handle_key" ON "User"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
