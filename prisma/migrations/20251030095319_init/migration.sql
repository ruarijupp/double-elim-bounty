-- CreateTable
CREATE TABLE "Tournament" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "bracketSize" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "Match" (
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
    CONSTRAINT "Match_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
