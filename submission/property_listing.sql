-- Azure Las Pinas Real Estate Listing and Inquiry System
-- MySQL schema export. Provision the administrator using npm run db:seed.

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
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `agents` (
  `agentId` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `contactNumber` varchar(30) NOT NULL,
  PRIMARY KEY (`agentId`),
  UNIQUE KEY `IDX_f535e5b2c0f0dc7b7fc656ebc9` (`userId`),
  UNIQUE KEY `REL_f535e5b2c0f0dc7b7fc656ebc9` (`userId`),
  CONSTRAINT `FK_f535e5b2c0f0dc7b7fc656ebc91` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inquiries` (
  `inquiryId` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `propertyId` int NOT NULL,
  `message` text NOT NULL,
  `reply` text DEFAULT NULL,
  `inquiryDate` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `inquiryStatus` enum('Pending','Responded','Closed') NOT NULL DEFAULT 'Pending',
  PRIMARY KEY (`inquiryId`),
  KEY `FK_f4e1f635f2d312e6ae95c8a3a58` (`userId`),
  KEY `FK_3c90e8061b392ff6c388a52fed2` (`propertyId`),
  CONSTRAINT `FK_3c90e8061b392ff6c388a52fed2` FOREIGN KEY (`propertyId`) REFERENCES `properties` (`propertyId`) ON DELETE RESTRICT,
  CONSTRAINT `FK_f4e1f635f2d312e6ae95c8a3a58` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `properties` (
  `propertyId` int NOT NULL AUTO_INCREMENT,
  `propertyName` varchar(150) NOT NULL,
  `propertyTypeId` int NOT NULL,
  `bedrooms` int unsigned NOT NULL,
  `price` decimal(14,2) NOT NULL,
  `location` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `imageUrl` varchar(2048) DEFAULT NULL,
  `propertyStatus` enum('Available','Unavailable','Archived') NOT NULL,
  `agentId` int NOT NULL,
  PRIMARY KEY (`propertyId`),
  KEY `FK_3e26ce84675ec56ba2e81f9a8bb` (`propertyTypeId`),
  KEY `FK_353db6091069783cf1673cc82f6` (`agentId`),
  CONSTRAINT `FK_353db6091069783cf1673cc82f6` FOREIGN KEY (`agentId`) REFERENCES `agents` (`agentId`) ON DELETE RESTRICT,
  CONSTRAINT `FK_3e26ce84675ec56ba2e81f9a8bb` FOREIGN KEY (`propertyTypeId`) REFERENCES `property_types` (`propertyTypeId`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `property_types` (
  `propertyTypeId` int NOT NULL AUTO_INCREMENT,
  `typeName` varchar(80) NOT NULL,
  `typeDescription` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`propertyTypeId`),
  UNIQUE KEY `IDX_005cc03ef0dbf4d4bdc4908818` (`typeName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `userId` int NOT NULL AUTO_INCREMENT,
  `fullName` varchar(120) NOT NULL,
  `email` varchar(254) NOT NULL,
  `passwordHash` varchar(60) DEFAULT NULL,
  `userRole` enum('Seeker','Agent','Admin') NOT NULL DEFAULT 'Seeker',
  `isActive` tinyint NOT NULL DEFAULT 1,
  `googleSubject` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`userId`),
  UNIQUE KEY `IDX_97672ac88f789774dd47f7c8be` (`email`),
  UNIQUE KEY `IDX_93a009ec6a8776b148dec266b5` (`googleSubject`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
CREATE TABLE `viewings` (
  `viewingId` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `propertyId` int NOT NULL,
  `scheduledAt` datetime NOT NULL,
  `requestedAt` datetime DEFAULT NULL,
  `status` enum('Pending','Confirmed','Completed','Cancelled','RescheduleRequested','CancellationRequested') NOT NULL DEFAULT 'Pending',
  PRIMARY KEY (`viewingId`),
  KEY `FK_5530f6760b28f2e3e80119310f9` (`userId`),
  KEY `FK_c688c12cbf853c2f9290e374b1f` (`propertyId`),
  CONSTRAINT `FK_5530f6760b28f2e3e80119310f9` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT,
  CONSTRAINT `FK_c688c12cbf853c2f9290e374b1f` FOREIGN KEY (`propertyId`) REFERENCES `properties` (`propertyId`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;
