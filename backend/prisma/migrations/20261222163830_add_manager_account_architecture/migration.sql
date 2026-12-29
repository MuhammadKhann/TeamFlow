-- CreateEnum
CREATE TYPE "AccountRole" AS ENUM ('MANAGER', 'MEMBER');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "globalRole" "AccountRole" NOT NULL DEFAULT 'MEMBER';

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
