-- MySQL dump 10.13  Distrib 8.0.44, for Linux (x86_64)
--
-- Host: localhost    Database: arizona_admins
-- ------------------------------------------------------
-- Server version	8.0.44-0ubuntu0.24.04.2

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `admarchive`
--

DROP TABLE IF EXISTS `admarchive`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admarchive` (
  `id` int NOT NULL AUTO_INCREMENT,
  `server` int NOT NULL DEFAULT '0',
  `admin` int NOT NULL DEFAULT '0',
  `vk` int NOT NULL DEFAULT '0',
  `lvl` int NOT NULL DEFAULT '0',
  `reason` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `fdate` int NOT NULL DEFAULT '0',
  `ldate` int NOT NULL DEFAULT '0',
  `usernick` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `access` int NOT NULL DEFAULT '1',
  `archive` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `sending` int NOT NULL DEFAULT '0',
  `hide` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21691 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `admform`
--

DROP TABLE IF EXISTS `admform`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admform` (
  `id` int NOT NULL AUTO_INCREMENT,
  `status` int NOT NULL DEFAULT '0',
  `server` int NOT NULL DEFAULT '0',
  `vkid` int NOT NULL DEFAULT '0',
  `vkname` varchar(256) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'Пользователь',
  `isnew` int NOT NULL DEFAULT '0',
  `nick` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `newnick` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `name` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `birth` int NOT NULL DEFAULT '0',
  `city` varchar(256) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `reason` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `forum` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `accounts` varchar(2048) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Нет',
  `mails` varchar(2048) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Нет',
  `discord` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `start` int NOT NULL DEFAULT '0',
  `end` int NOT NULL DEFAULT '0',
  `lvl` int NOT NULL DEFAULT '0',
  `time` int NOT NULL DEFAULT '0',
  `admin` int NOT NULL DEFAULT '0',
  `ip` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11211 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `badges`
--

DROP TABLE IF EXISTS `badges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `badges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `describe` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `image` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `margin_list` int NOT NULL DEFAULT '2',
  `margin_user` int NOT NULL DEFAULT '5',
  `width_list` int NOT NULL DEFAULT '12',
  `width_user` int NOT NULL DEFAULT '25',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `conferences`
--

DROP TABLE IF EXISTS `conferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conferences` (
  `id` int NOT NULL AUTO_INCREMENT,
  `peer` int NOT NULL,
  `uid` int NOT NULL DEFAULT '0',
  `server` int NOT NULL,
  `name` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `access` int NOT NULL DEFAULT '0',
  `admin` int NOT NULL DEFAULT '0',
  `helper` int NOT NULL DEFAULT '0',
  `chief` int NOT NULL DEFAULT '0',
  `tech` int NOT NULL DEFAULT '0',
  `zapros` int NOT NULL DEFAULT '0',
  `develop` int NOT NULL DEFAULT '0',
  `techitog` int NOT NULL DEFAULT '0',
  `kick` int NOT NULL DEFAULT '0',
  `addhelp` int NOT NULL DEFAULT '0',
  `addadm` int NOT NULL DEFAULT '0',
  `inactive` int NOT NULL DEFAULT '0',
  `accept` int NOT NULL DEFAULT '0',
  `reg` int NOT NULL DEFAULT '0',
  `zaproswo` int NOT NULL DEFAULT '0',
  `admform` int NOT NULL DEFAULT '0',
  `badm` int NOT NULL DEFAULT '0',
  `info` int NOT NULL DEFAULT '0',
  `giveoff` int NOT NULL DEFAULT '0',
  `sayhello` int NOT NULL DEFAULT '1',
  `readonly` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=835 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `inactives`
--

DROP TABLE IF EXISTS `inactives`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inactives` (
  `id` int NOT NULL AUTO_INCREMENT,
  `server` int NOT NULL DEFAULT '0',
  `vkid` int NOT NULL DEFAULT '0',
  `nick` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `lvl` int NOT NULL DEFAULT '0',
  `reason` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `start` int NOT NULL DEFAULT '0',
  `end` int NOT NULL DEFAULT '0',
  `status` int NOT NULL DEFAULT '0',
  `admin` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=51072 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `keyboards`
--

DROP TABLE IF EXISTS `keyboards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `keyboards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `peer` int NOT NULL,
  `massive` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `is_delete` tinyint NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `logs`
--

DROP TABLE IF EXISTS `logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `server` int DEFAULT '0',
  `time` int NOT NULL,
  `vkuser` int NOT NULL,
  `log` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=363392 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `lvllist`
--

DROP TABLE IF EXISTS `lvllist`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lvllist` (
  `id` int NOT NULL AUTO_INCREMENT,
  `lvl` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `access` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `online`
--

DROP TABLE IF EXISTS `online`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `online` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nick` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `server` int DEFAULT NULL,
  `date` date DEFAULT NULL,
  `data` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=503710 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `serverlist`
--

DROP TABLE IF EXISTS `serverlist`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `serverlist` (
  `id` int NOT NULL AUTO_INCREMENT,
  `connected` tinyint(1) NOT NULL DEFAULT '0',
  `transfer` varchar(4096) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '{"status":false,"limit":0,"server":25, "count":0, "users": {}}',
  `scores` json DEFAULT NULL,
  `servername` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `acceptnick` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `forms` int NOT NULL DEFAULT '0',
  `public` int NOT NULL DEFAULT '0',
  `reprimands` int NOT NULL DEFAULT '3',
  `warns` int NOT NULL DEFAULT '2',
  `jb` int NOT NULL DEFAULT '3',
  `leader` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '{"2":{"days":0,"reputation":0},"3":{"days":0,"reputation":0},"4":{"days":0,"reputation":0}}',
  `obzvon` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '{"2":{"days":0,"reputation":0},"3":{"days":0,"reputation":0},"4":{"days":0,"reputation":0}}',
  `vosst` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '{"2":{"days":0,"reputation":0},"3":{"days":0,"reputation":0},"4":{"days":0,"reputation":0}}',
  `perevod` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '{"2":{"days":0,"reputation":0},"3":{"days":0,"reputation":0},"4":{"days":0,"reputation":0}}',
  `judge` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '{"2":{"days":0,"reputation":0},"3":{"days":0,"reputation":0},"4":{"days":0,"reputation":0}}',
  `lvlpass` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '{"1":0,"2":0,"3":0,"4":0}',
  `jbinfo` varchar(4096) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 0xE29AA0207B6E69636B7D2C20D0BDD0B020D092D0B0D18120D0BFD0BED181D182D183D0BFD0B8D0BBD0B020D0BDD0BED0B2D0B0D18F20D0B6D0B0D0BBD0BED0B1D0B020E29AA02020F09F918020D0A1D181D18BD0BBD0BAD0B03A207B75726C7D20E28FB020D092D180D0B5D0BCD18F20D0BED182D0B2D0B5D182D0B020D18120D0BCD0BED0BCD0B5D0BDD182D0B020D0BFD0B5D180D0B5D0B4D0B0D187D0B83A20323420D187D0B0D181D0B0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11136 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `regtime` int NOT NULL DEFAULT '0',
  `vkid` int NOT NULL,
  `vkname` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `vkpic` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `registration` int NOT NULL DEFAULT '0',
  `nick` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `server` int NOT NULL DEFAULT '0',
  `lvl` int NOT NULL DEFAULT '0',
  `post` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `prefix` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `accept` int NOT NULL DEFAULT '0',
  `scores` int NOT NULL DEFAULT '0',
  `access` int NOT NULL DEFAULT '0',
  `dateassign` int NOT NULL DEFAULT '0',
  `promoted` int NOT NULL DEFAULT '0',
  `gamerep` int NOT NULL DEFAULT '0',
  `plusrep` int NOT NULL DEFAULT '0',
  `nowreputation` int NOT NULL DEFAULT '0',
  `days` int NOT NULL DEFAULT '0',
  `reprimands` int NOT NULL DEFAULT '0',
  `warns` int NOT NULL DEFAULT '0',
  `jb` int NOT NULL DEFAULT '0',
  `forum` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `discord` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `country` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `city` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `birthdate` int NOT NULL DEFAULT '0',
  `destination` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Не указано',
  `checkmark` varchar(1111) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT '0',
  `inactive` int NOT NULL DEFAULT '0',
  `nowinactive` int NOT NULL DEFAULT '0',
  `note` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `realname` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT 'Не указано',
  PRIMARY KEY (`id`),
  UNIQUE KEY `vkid` (`vkid`)
) ENGINE=InnoDB AUTO_INCREMENT=15467 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-12-06 19:33:19
