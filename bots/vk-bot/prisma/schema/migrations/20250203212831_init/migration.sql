/*
  Warnings:

  - You are about to drop the `conference` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `level_lists` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `server_list` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE `errors` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `keyboards` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `records` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `tech_questions` MODIFY `closed_text` VARCHAR(1111) NULL,
    MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `users` MODIFY `last_message` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- DropTable
DROP TABLE `conference`;

-- DropTable
DROP TABLE `level_lists`;

-- DropTable
DROP TABLE `server_list`;
