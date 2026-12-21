/*
  Warnings:

  - You are about to drop the `tech_questions` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE `errors` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `keyboards` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `records` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `users` MODIFY `last_message` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- DropTable
DROP TABLE `tech_questions`;

-- CreateTable
CREATE TABLE `techquestions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `is_closed` BOOLEAN NOT NULL DEFAULT false,
    `is_game` BOOLEAN NOT NULL DEFAULT false,
    `is_checked` BOOLEAN NOT NULL DEFAULT false,
    `quested` VARCHAR(1111) NOT NULL,
    `lvl` INTEGER NOT NULL DEFAULT 0,
    `nickname` VARCHAR(1111) NULL,
    `server` INTEGER NOT NULL,
    `text` TEXT NOT NULL,
    `closed_id` INTEGER NULL,
    `closed_text` VARCHAR(1111) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `closed_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
