-- MySQL dump 10.13  Distrib 8.0.44, for Linux (x86_64)
--
-- Host: localhost    Database: arizona_leaders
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
-- Table structure for table `conferences`
--

DROP TABLE IF EXISTS `conferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conferences` (
  `id` int NOT NULL,
  `mainpeer` int NOT NULL,
  `rootpeer` int NOT NULL,
  `server` int NOT NULL,
  `spheres` json NOT NULL DEFAULT (json_array()),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `financelogs`
--

DROP TABLE IF EXISTS `financelogs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `financelogs` (
  `idfin` int NOT NULL AUTO_INCREMENT,
  `idServer` int NOT NULL,
  `idfrac` int NOT NULL,
  `nick` varchar(50) DEFAULT NULL,
  `datelog` datetime NOT NULL,
  `operation` varchar(15) NOT NULL,
  `count` int NOT NULL,
  `countall` int NOT NULL,
  PRIMARY KEY (`idfin`)
) ENGINE=InnoDB AUTO_INCREMENT=85165 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `fractions`
--

DROP TABLE IF EXISTS `fractions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `fractions` (
  `idfrac` int NOT NULL AUTO_INCREMENT,
  `fractionname` varchar(15) NOT NULL,
  `fullname` varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  `projectType` int NOT NULL DEFAULT '1',
  `logpars` varchar(50) NOT NULL,
  `isPrivate` tinyint(1) NOT NULL DEFAULT '0',
  `isGos` tinyint(1) NOT NULL DEFAULT '0',
  `showInFractionList` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`idfrac`)
) ENGINE=InnoDB AUTO_INCREMENT=619 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `inactives`
--

DROP TABLE IF EXISTS `inactives`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inactives` (
  `idinact` int NOT NULL AUTO_INCREMENT,
  `idlead` int NOT NULL,
  `firstinactive` date NOT NULL,
  `lastinactive` date NOT NULL,
  `lastInactiveBase` date DEFAULT NULL,
  `reason` varchar(75) NOT NULL,
  `urlforum` varchar(100) DEFAULT NULL,
  `status` int NOT NULL DEFAULT '0',
  `usercheck` varchar(60) DEFAULT NULL,
  `accepttime` datetime DEFAULT NULL,
  PRIMARY KEY (`idinact`)
) ENGINE=InnoDB AUTO_INCREMENT=1637 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `leaderlogs`
--

DROP TABLE IF EXISTS `leaderlogs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `leaderlogs` (
  `idLeaderLog` int NOT NULL AUTO_INCREMENT,
  `idLeader` int NOT NULL,
  `idWhoChangeLeader` int NOT NULL,
  `whoChangeLeader` varchar(50) NOT NULL,
  `whoChangeLeaderAdmin` int NOT NULL DEFAULT '0',
  `permWhoChangeLeader` varchar(50) DEFAULT NULL,
  `idServerChanges` int NOT NULL DEFAULT '0',
  `typeLog` varchar(50) NOT NULL,
  `valueChange` varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `oldValue` varchar(75) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `newValue` varchar(75) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `reason` varchar(75) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `showLogLeader` tinyint(1) NOT NULL DEFAULT '1',
  `datetimeChange` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idLeaderLog`)
) ENGINE=InnoDB AUTO_INCREMENT=53717 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `leaders`
--

DROP TABLE IF EXISTS `leaders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `leaders` (
  `idlead` int NOT NULL AUTO_INCREMENT,
  `iduser` int NOT NULL,
  `nickleader` varchar(60) DEFAULT NULL,
  `idAccount` int NOT NULL,
  `serverLeader` int NOT NULL,
  `rank` int NOT NULL,
  `vidfrac` int NOT NULL,
  `postdate` date NOT NULL,
  `postreason` varchar(200) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  `balls` int NOT NULL DEFAULT '0',
  `vigs` int NOT NULL DEFAULT '0',
  `preds` int NOT NULL DEFAULT '0',
  `defends` int NOT NULL DEFAULT '0',
  `dayssrok` int NOT NULL DEFAULT '30',
  `about` varchar(256) DEFAULT NULL,
  `active` int NOT NULL DEFAULT '1',
  `lastdate` date DEFAULT NULL,
  `lastreason` varchar(200) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `dateadd` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `logupdate` datetime NOT NULL DEFAULT '2024-01-01 00:00:00',
  `regIp` varchar(40) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `lastIp` varchar(40) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  PRIMARY KEY (`idlead`),
  KEY `vidfrac` (`vidfrac`),
  KEY `iduser` (`iduser`)
) ENGINE=InnoDB AUTO_INCREMENT=8499 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `logspanel`
--

DROP TABLE IF EXISTS `logspanel`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `logspanel` (
  `idlog` int NOT NULL AUTO_INCREMENT,
  `idlead` int NOT NULL,
  `type` int NOT NULL,
  `date` datetime NOT NULL,
  `text` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`idlog`),
  KEY `idlead` (`idlead`)
) ENGINE=InnoDB AUTO_INCREMENT=5150132 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `permisions`
--

DROP TABLE IF EXISTS `permisions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permisions` (
  `idperm` int NOT NULL AUTO_INCREMENT,
  `idrole` int NOT NULL,
  `ADD_LEADER` tinyint(1) NOT NULL DEFAULT '0',
  `CHANGE_LEADER` tinyint(1) NOT NULL DEFAULT '0',
  `REMOVE_LEADER` tinyint(1) NOT NULL DEFAULT '0',
  `SHOW_LEADER` tinyint(1) NOT NULL DEFAULT '0',
  `UP_LEADER` tinyint(1) NOT NULL DEFAULT '0',
  `CHANGE_USER` tinyint(1) NOT NULL DEFAULT '0',
  `REMOVE_USER` tinyint(1) NOT NULL DEFAULT '0',
  `CHANGE_MY_NICK` tinyint(1) NOT NULL DEFAULT '0',
  `RUK_SERVER` tinyint(1) NOT NULL DEFAULT '0',
  `ITS_LEADER` tinyint(1) NOT NULL DEFAULT '0',
  `SHOW_FRACTIONS` tinyint(1) NOT NULL DEFAULT '0',
  `ITS_ADMIN` tinyint(1) NOT NULL DEFAULT '0',
  `CHANGE_SETTINGS` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`idperm`),
  KEY `idrole` (`idrole`)
) ENGINE=InnoDB AUTO_INCREMENT=623 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `rankshistory`
--

DROP TABLE IF EXISTS `rankshistory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rankshistory` (
  `idRank` int NOT NULL AUTO_INCREMENT,
  `datetimeChange` datetime NOT NULL,
  `idServer` int NOT NULL,
  `nickLeader` varchar(50) NOT NULL,
  `nickPlayer` varchar(50) NOT NULL,
  `idFraction` int NOT NULL,
  `rankChange` varchar(10) DEFAULT NULL,
  `type` varchar(50) NOT NULL,
  `uvalreason` varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `sellCount` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`idRank`)
) ENGINE=InnoDB AUTO_INCREMENT=3532123 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `idrole` int NOT NULL AUTO_INCREMENT,
  `idServer` int DEFAULT NULL,
  `rolename` varchar(50) NOT NULL,
  `bffrole` varchar(50) NOT NULL,
  `srcrole` varchar(25) NOT NULL,
  `stage` int NOT NULL,
  `addrole` int NOT NULL DEFAULT '1',
  `spheresForRole` varchar(75) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `needServerSet` int NOT NULL DEFAULT '1',
  `canChangeRole` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`idrole`)
) ENGINE=InnoDB AUTO_INCREMENT=301150 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `servers`
--

DROP TABLE IF EXISTS `servers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `servers` (
  `idServer` int NOT NULL AUTO_INCREMENT,
  `serverName` varchar(75) NOT NULL,
  `projectType` int NOT NULL DEFAULT '1',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `logs` tinyint(1) NOT NULL DEFAULT '1',
  `serverIdInLogs` int NOT NULL,
  `LEAD_GOS_MAX_VIGS` int NOT NULL DEFAULT '3',
  `LEAD_GOS_MAX_PREDS` int NOT NULL DEFAULT '2',
  `ZAM_GOS_MAX_VIGS` int NOT NULL DEFAULT '3',
  `ZAM_GOS_MAX_PREDS` int NOT NULL DEFAULT '2',
  `LEAD_NEL_MAX_VIGS` tinyint(1) NOT NULL DEFAULT '3',
  `LEAD_NEL_MAX_PREDS` tinyint(1) NOT NULL DEFAULT '2',
  `ZAM_NEL_MAX_VIGS` int NOT NULL DEFAULT '3',
  `ZAM_NEL_MAX_PREDS` int NOT NULL DEFAULT '2',
  `LEAD_GOS_STANDART_BALLS` int NOT NULL DEFAULT '0',
  `ZAM_GOS_STANDART_BALLS` int NOT NULL DEFAULT '0',
  `LEAD_NEL_STANDART_BALLS` int NOT NULL DEFAULT '0',
  `ZAM_NEL_STANDART_BALLS` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`idServer`)
) ENGINE=InnoDB AUTO_INCREMENT=503 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `spheres`
--

DROP TABLE IF EXISTS `spheres`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `spheres` (
  `idsphere` int NOT NULL,
  `idServer` int NOT NULL,
  `namesphere` varchar(50) NOT NULL,
  `bff` varchar(10) NOT NULL,
  `projectType` int NOT NULL DEFAULT '1',
  `fractionsInSphere` varchar(150) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  `spheresControle` varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  `techSphere` int NOT NULL DEFAULT '0',
  `showInListSpheres` int NOT NULL DEFAULT '1',
  `showLeadersFractionsSphere` int NOT NULL DEFAULT '1',
  `setSphereForLeader` int NOT NULL DEFAULT '1',
  `iconSphere` varchar(50) DEFAULT NULL,
  `colorSphere` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`idsphere`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3;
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
  `idds` varchar(50) DEFAULT NULL,
  `vkid` varchar(50) DEFAULT NULL,
  `nick` varchar(50) NOT NULL,
  `primeServer` int DEFAULT NULL,
  `roleid` int NOT NULL DEFAULT '1',
  `sphereid` varchar(40) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `admin` int NOT NULL DEFAULT '0',
  `remove` int NOT NULL DEFAULT '0',
  `datereg` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `typereg` int NOT NULL DEFAULT '1',
  `prim` varchar(150) DEFAULT NULL,
  `lastonline` datetime NOT NULL DEFAULT '2024-01-01 00:00:00',
  `lastchangenick` datetime NOT NULL DEFAULT '2024-01-01 00:00:00',
  `dateChangeRole` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `roleid` (`roleid`),
  KEY `sphereid` (`sphereid`)
) ENGINE=InnoDB AUTO_INCREMENT=7217 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--

--
-- Table structure for table `userslogs`
--

DROP TABLE IF EXISTS `userslogs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `userslogs` (
  `idUsersLog` int NOT NULL AUTO_INCREMENT,
  `idWhoChangeUser` int NOT NULL,
  `idUser` int NOT NULL,
  `whoChangeUser` varchar(50) NOT NULL,
  `whoChangeUserAdmin` int NOT NULL DEFAULT '0',
  `permWhoChangeUser` varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci DEFAULT NULL,
  `idServerChanges` int NOT NULL DEFAULT '0',
  `typeLog` varchar(50) NOT NULL,
  `oldValue` varchar(75) NOT NULL,
  `newValue` varchar(75) NOT NULL,
  `reason` varchar(75) DEFAULT NULL,
  `datetimeChange` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idUsersLog`),
  KEY `iduser` (`idWhoChangeUser`),
  KEY `iduserred` (`idUser`)
) ENGINE=InnoDB AUTO_INCREMENT=7679 DEFAULT CHARSET=utf8mb3;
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

-- Dump completed on 2025-12-06 19:35:19
