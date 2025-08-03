-- Create database
CREATE DATABASE IF NOT EXISTS rideshare_db;
USE rideshare_db;

-- Drop tables in correct order (to avoid foreign key errors)
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS rides;
DROP TABLE IF EXISTS drivers;
DROP TABLE IF EXISTS passengers;

-- Create passengers table
CREATE TABLE passengers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    age INT NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create drivers table
CREATE TABLE drivers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    age INT NOT NULL,
    password VARCHAR(255) NOT NULL,
    car_model VARCHAR(255) NOT NULL,
    car_color VARCHAR(100) NOT NULL,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create rides table with seats_available column
CREATE TABLE rides (
    id INT AUTO_INCREMENT PRIMARY KEY,
    driver_id INT NOT NULL,
    departure_location VARCHAR(255) NOT NULL,
    destination VARCHAR(255) NOT NULL,
    date_time DATETIME NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    car_model VARCHAR(255) NOT NULL,
    car_color VARCHAR(100) NOT NULL,
    license_number VARCHAR(50) NOT NULL,
    seats_available INT NOT NULL DEFAULT 1,
    seats_total INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
);



-- Create bookings table with seats_booked column
CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ride_id INT NOT NULL,
    passenger_id INT NOT NULL,
    passenger_name VARCHAR(255) NOT NULL,
    passenger_phone VARCHAR(20) NOT NULL,
    seats_booked INT NOT NULL DEFAULT 1,
    booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
    FOREIGN KEY (passenger_id) REFERENCES passengers(id) ON DELETE CASCADE,
    UNIQUE KEY unique_booking (ride_id, passenger_id)
);

-- Create indexes for better performance
CREATE INDEX idx_rides_driver_id ON rides(driver_id);
CREATE INDEX idx_rides_destination ON rides(destination);
CREATE INDEX idx_rides_date_time ON rides(date_time);
CREATE INDEX idx_bookings_ride_id ON bookings(ride_id);
CREATE INDEX idx_bookings_passenger_id ON bookings(passenger_id);


-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: rideshare_db
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Dumping data for table `bookings`
--

LOCK TABLES `bookings` WRITE;
/*!40000 ALTER TABLE `bookings` DISABLE KEYS */;
INSERT INTO `bookings` VALUES (6,3,1,'John Wick','1234567890',4,'2025-08-03 02:06:52'),(8,4,2,'Edward Kenway','4567890123',3,'2025-08-03 02:07:40'),(9,1,3,'Desmond Miles','5678901234',3,'2025-08-03 02:08:17');
/*!40000 ALTER TABLE `bookings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `drivers`
--

LOCK TABLES `drivers` WRITE;
/*!40000 ALTER TABLE `drivers` DISABLE KEYS */;
INSERT INTO `drivers` VALUES (1,'John Wick','1234567890','demo@user1.com',23,'$2a$12$QyBeH7KTGdQ48uxL.phzoOMUC/9mEa8i6Wg1sUGOen.5jGTZdS9w6','BMW','Black','PB13XX','2025-08-03 01:46:12'),(2,'Ezio Auditore','2345678901','demo@user2.com',45,'$2a$12$.L81G.LkGAWkDMfjt8cwYeGy/oCQDC.PxLPcmY.PlwMbZe1SuG2dS','Mercedes','White','PB1322','2025-08-03 01:47:38'),(3,'Shay Cormac Patrick','3456789012','demo@user3.com',34,'$2a$12$gNvYeCA82y1ICjQ83XCXPeQ2w5eRVwcIbGCqoPUum1qiyJR/MuZXu','Bentley','Navy Blue','PB13XXX','2025-08-03 01:50:34');
/*!40000 ALTER TABLE `drivers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `passengers`
--

LOCK TABLES `passengers` WRITE;
/*!40000 ALTER TABLE `passengers` DISABLE KEYS */;
INSERT INTO `passengers` VALUES (1,'John Wick','1234567890','demo@user1.com',23,'$2a$12$bOt7Z/51Y/sEEpEqYETe9.NmOlptZAmqG1jCnkNdaSkssv86pgeSe','2025-08-03 01:45:37'),(2,'Edward Kenway','4567890123','demo@user4.com',31,'$2a$12$vvtIMCxhS4kYkAM0tGcvwuWpjTW9lOcndcr4nbSUdFjtWtOS7tWtC','2025-08-03 01:52:26'),(3,'Desmond Miles','5678901234','demo@user5.com',34,'$2a$12$oX2Fixl.sOSikPs9OOq2vutgqZBzFSccrM0I/9/WTPOie.tQrCUxq','2025-08-03 01:53:06');
/*!40000 ALTER TABLE `passengers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `rides`
--

LOCK TABLES `rides` WRITE;
/*!40000 ALTER TABLE `rides` DISABLE KEYS */;
INSERT INTO `rides` VALUES (1,1,'Main Street','Surrey','2025-08-20 18:48:00',20.00,'BMW','Black','PB13XX',0,3,'2025-08-03 01:46:36'),(2,2,'New Westminster','Calgary','2025-08-14 18:47:00',70.00,'Mercedes','White','PB1322',5,5,'2025-08-03 01:48:04'),(3,3,'Vancouver','Seattle, USA','2025-08-12 18:51:00',100.00,'Bentley','Navy Blue','PB13XXX',2,6,'2025-08-03 01:51:34'),(4,2,'Delta','Richmond','2025-08-12 18:59:00',20.00,'Mercedes','White','PB1322',5,8,'2025-08-03 01:59:13');
/*!40000 ALTER TABLE `rides` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-08-02 20:42:53

