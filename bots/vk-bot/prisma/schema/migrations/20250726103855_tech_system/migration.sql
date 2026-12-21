/*
  Warnings:

  - You are about to drop the column `name` on the `discord_users` table. All the data in the column will be lost.
  - You are about to drop the column `count` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `received` on the `users` table. All the data in the column will be lost.
  - You are about to drop the `discord_private_rooms` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `moderators` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[vk_id]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `username` to the `discord_users` table without a default value. This is not possible if the table is not empty.
  - Added the required column `vk_id` to the `users` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX `users_id_key` ON `users`;

-- AlterTable
ALTER TABLE `discord_users` DROP COLUMN `name`,
    ADD COLUMN `username` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `errors` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `keyboards` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `records` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `techquestions` MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE `users` DROP COLUMN `count`,
    DROP COLUMN `received`,
    ADD COLUMN `is_badge_received` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `is_moderator` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `score` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `vk_id` INTEGER NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    MODIFY `last_message` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    MODIFY `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- DropTable
DROP TABLE `discord_private_rooms`;

-- DropTable
DROP TABLE `moderators`;

-- CreateTable
CREATE TABLE `moderation_log` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `moderator_id` INTEGER NOT NULL,
    `action` ENUM('KICK', 'MUTE', 'UNMUTE', 'MSGDEL', 'PINMSG', 'UNPINMSG', 'ADDLINK', 'DELLINK', 'INVITE', 'AFKKICK') NOT NULL,
    `chat_id` INTEGER NOT NULL,
    `datetime` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `user_id` INTEGER NULL,
    `content` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `techadmins` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `vk_id` INTEGER NOT NULL,
    `discord_id` VARCHAR(191) NULL,
    `server` INTEGER NOT NULL,
    `post` VARCHAR(191) NULL,
    `nickname` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `access` INTEGER NOT NULL DEFAULT -1,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX `techadmins_vk_id_key`(`vk_id`),
    UNIQUE INDEX `techadmins_discord_id_key`(`discord_id`),
    UNIQUE INDEX `techadmins_nickname_key`(`nickname`),
    UNIQUE INDEX `techadmins_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `techsheets` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `sheet_id` VARCHAR(191) NOT NULL,
    `server` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX `techsheets_id_key`(`id`),
    UNIQUE INDEX `techsheets_sheet_id_key`(`sheet_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `discord_guilds` (
    `id` VARCHAR(32) NOT NULL,
    `name` VARCHAR(32) NOT NULL,
    `prefix` VARCHAR(2) NOT NULL DEFAULT '/',
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX `discord_guilds_id_key`(`id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `discord_config_logger` (
    `id` VARCHAR(32) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `discord_config_logger_id_key`(`id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `discord_config_logger_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `logger_id` VARCHAR(191) NOT NULL,
    `event_type` ENUM('JOIN_VOICE', 'LEFT_VOICE', 'MOVE_VOICE', 'MUTE_VOICE', 'ROLE_CREATE', 'ROLE_DELETE', 'ROLE_UPDATE', 'EMOJI_CREATE', 'EMOJI_DELETE', 'EMOJI_UPDATE', 'GUILD_BAN_ADD', 'GUILD_BAN_REMOVE', 'GUILD_UPDATE', 'INVITE_CREATE', 'INVITE_DELETE', 'CHANNEL_CREATE', 'CHANNEL_DELETE', 'CHANNEL_UPDATE', 'MESSAGE_DELETE', 'MESSAGE_UPDATE', 'MESSAGE_DELETE_BULK', 'STICKER_CREATE', 'STICKER_DELETE', 'STICKER_UPDATE', 'GUILD_MEMBER_ADD', 'GUILD_MEMBER_REMOVE', 'GUILD_MEMBER_UPDATE') NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `channels` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `techconferences` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `peer_id` INTEGER NOT NULL,
    `peer_user_id` INTEGER NOT NULL,
    `type` ENUM('ARIZONA', 'RODINA', 'ALL') NOT NULL,
    `access` JSON NOT NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX `techconferences_peer_id_key`(`peer_id`),
    UNIQUE INDEX `techconferences_peer_user_id_key`(`peer_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `users_vk_id_key` ON `users`(`vk_id`);

-- AddForeignKey
ALTER TABLE `discord_config_logger` ADD CONSTRAINT `discord_config_logger_id_fkey` FOREIGN KEY (`id`) REFERENCES `discord_guilds`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `discord_config_logger_events` ADD CONSTRAINT `discord_config_logger_events_logger_id_fkey` FOREIGN KEY (`logger_id`) REFERENCES `discord_config_logger`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
