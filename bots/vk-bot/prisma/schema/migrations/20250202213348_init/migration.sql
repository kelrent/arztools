-- CreateTable
CREATE TABLE `conference` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `peer` INTEGER NOT NULL,
    `uid` INTEGER NOT NULL DEFAULT -1,
    `server` INTEGER NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `access` INTEGER NOT NULL DEFAULT 0,
    `admin` BOOLEAN NOT NULL DEFAULT false,
    `helper` BOOLEAN NOT NULL DEFAULT false,
    `chief` BOOLEAN NOT NULL DEFAULT false,
    `tech` BOOLEAN NOT NULL DEFAULT false,
    `zapros` BOOLEAN NOT NULL DEFAULT false,
    `develop` BOOLEAN NOT NULL DEFAULT false,
    `techitog` BOOLEAN NOT NULL DEFAULT false,
    `kick` BOOLEAN NOT NULL DEFAULT false,
    `addhelp` BOOLEAN NOT NULL DEFAULT false,
    `addadm` BOOLEAN NOT NULL DEFAULT false,
    `inactive` BOOLEAN NOT NULL DEFAULT false,
    `accept` BOOLEAN NOT NULL DEFAULT false,
    `reg` BOOLEAN NOT NULL DEFAULT false,
    `zaproswo` BOOLEAN NOT NULL DEFAULT false,
    `admform` BOOLEAN NOT NULL DEFAULT false,
    `badm` BOOLEAN NOT NULL DEFAULT false,
    `info` BOOLEAN NOT NULL DEFAULT false,
    `giveoff` BOOLEAN NOT NULL DEFAULT false,
    `sayhello` BOOLEAN NOT NULL DEFAULT true,

    INDEX `idx_peer_server`(`peer`, `server`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `moderators` (
    `id` INTEGER NOT NULL,
    `kicked` INTEGER NOT NULL DEFAULT 0,
    `dells` INTEGER NOT NULL DEFAULT 0,
    `limited_kicked_at` DATETIME(0) NULL,
    `limited_dells_at` DATETIME(0) NULL,

    UNIQUE INDEX `moderators_id_key`(`id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `count` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `links` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `link` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 0,
    `last_message` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX `users_id_key`(`id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `errors` (
    `id` VARCHAR(191) NOT NULL,
    `chat_id` INTEGER NULL,
    `author_id` INTEGER NULL,
    `error_info` JSON NULL,
    `debug_info` JSON NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `server_list` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `number` INTEGER NOT NULL,
    `connected` BOOLEAN NOT NULL DEFAULT false,
    `transfer` JSON NOT NULL,
    `scores` JSON NULL,
    `name` VARCHAR(191) NOT NULL,
    `accept_nickname` VARCHAR(191) NULL,
    `forms` BOOLEAN NOT NULL DEFAULT false,
    `public` INTEGER NOT NULL DEFAULT 0,
    `reprimands` INTEGER NOT NULL DEFAULT 3,
    `warns` INTEGER NOT NULL DEFAULT 2,
    `complaint` INTEGER NOT NULL DEFAULT 3,
    `leader` JSON NOT NULL,
    `interview` JSON NOT NULL,
    `recovery` JSON NOT NULL,
    `judge` JSON NOT NULL,
    `transfer_admins` JSON NOT NULL,
    `level_password` JSON NOT NULL,
    `complaint_text` VARCHAR(191) NOT NULL DEFAULT '⚠ {nick}, на Вас поступила новая жалоба ⚠

👀 Ссылка: {url}
⏰ Время ответа с момента передачи: 24 часа',

    UNIQUE INDEX `server_list_number_key`(`number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `keyboards` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `peer_id` INTEGER NOT NULL,
    `keyboard` JSON NOT NULL,
    `is_deleted` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX `keyboards_peer_id_key`(`peer_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `forum` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `type` ENUM('samp', 'mobile', 'crmp') NOT NULL DEFAULT 'samp',
    `number` INTEGER NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `main_url` VARCHAR(191) NULL,
    `tech_url` VARCHAR(191) NULL,
    `tech_name` VARCHAR(191) NULL,

    UNIQUE INDEX `forum_number_key`(`number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `forum_sections` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `forum_id` INTEGER NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `url` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `forum_sections_forum_id_url_key`(`forum_id`, `url`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `forum_aliases` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` JSON NOT NULL,
    `value` JSON NOT NULL,
    `level` INTEGER NOT NULL DEFAULT 0,
    `full_name` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `discord_private_rooms` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `guild_id` VARCHAR(191) NOT NULL,
    `owner_id` VARCHAR(191) NOT NULL,
    `channel_id` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `discord_users` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `auth_id` INTEGER NULL,
    `is_boost` BOOLEAN NOT NULL DEFAULT false,
    `voice_balls` DOUBLE NOT NULL DEFAULT 0,
    `total` INTEGER NOT NULL DEFAULT 0,
    `last_connection` DATETIME(0) NULL,
    `last_session` INTEGER NOT NULL DEFAULT 0,
    `message_balls` DOUBLE NOT NULL DEFAULT 0,

    UNIQUE INDEX `discord_users_id_key`(`id`),
    UNIQUE INDEX `discord_users_auth_id_key`(`auth_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `level_lists` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `level` INTEGER NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `access` VARCHAR(191) NULL,

    UNIQUE INDEX `level_lists_id_key`(`id`),
    UNIQUE INDEX `level_lists_level_key`(`level`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tech_questions` (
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
    `closed_text` VARCHAR(191) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `closed_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `forum_sections` ADD CONSTRAINT `forum_sections_forum_id_fkey` FOREIGN KEY (`forum_id`) REFERENCES `forum`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
