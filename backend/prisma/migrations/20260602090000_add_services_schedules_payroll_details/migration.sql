-- Extend doctor profile for payroll coefficients
ALTER TABLE `Doctor` ADD COLUMN `degree` VARCHAR(191) NOT NULL DEFAULT 'Đại học';

-- Enums are represented as VARCHAR-compatible enum columns in MySQL.
CREATE TABLE `Service` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `Service_code_key`(`code`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ServicePrice` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `serviceId` INTEGER NOT NULL,
  `price` DECIMAL(12, 2) NOT NULL,
  `startDate` DATETIME(3) NOT NULL,
  `endDate` DATETIME(3) NULL,
  `note` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  INDEX `ServicePrice_serviceId_idx`(`serviceId`),
  INDEX `ServicePrice_startDate_endDate_idx`(`startDate`, `endDate`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Holiday` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `date` DATETIME(3) NOT NULL,
  `reason` VARCHAR(191) NOT NULL,
  `scope` ENUM('CLINIC', 'DOCTOR') NOT NULL DEFAULT 'CLINIC',
  `doctorId` INTEGER NULL,
  `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `Holiday_date_scope_doctorId_key`(`date`, `scope`, `doctorId`),
  INDEX `Holiday_doctorId_idx`(`doctorId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `WorkShift` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `startTime` VARCHAR(191) NOT NULL,
  `endTime` VARCHAR(191) NOT NULL,
  `coefficient` DECIMAL(4, 2) NOT NULL DEFAULT 1.0,
  `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `WorkShift_code_key`(`code`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `DoctorSchedule` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `doctorId` INTEGER NOT NULL,
  `workShiftId` INTEGER NOT NULL,
  `workDate` DATETIME(3) NOT NULL,
  `status` ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `DoctorSchedule_doctorId_workShiftId_workDate_key`(`doctorId`, `workShiftId`, `workDate`),
  INDEX `DoctorSchedule_doctorId_idx`(`doctorId`),
  INDEX `DoctorSchedule_workShiftId_idx`(`workShiftId`),
  INDEX `DoctorSchedule_workDate_idx`(`workDate`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `DoctorCoefficient` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `degree` VARCHAR(191) NOT NULL,
  `coefficient` DECIMAL(4, 2) NOT NULL,
  `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `DoctorCoefficient_degree_key`(`degree`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `BaseHourlyRate` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `amount` DECIMAL(12, 2) NOT NULL,
  `startDate` DATETIME(3) NOT NULL,
  `endDate` DATETIME(3) NULL,
  `note` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  INDEX `BaseHourlyRate_startDate_endDate_idx`(`startDate`, `endDate`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ShiftPatientDifficulty` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `doctorScheduleId` INTEGER NOT NULL,
  `patientId` INTEGER NOT NULL,
  `difficultyLevel` ENUM('NORMAL', 'MEDIUM', 'HARD', 'VERY_HARD') NOT NULL DEFAULT 'NORMAL',
  `coefficient` DECIMAL(3, 2) NOT NULL DEFAULT 0,
  `note` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `ShiftPatientDifficulty_doctorScheduleId_patientId_key`(`doctorScheduleId`, `patientId`),
  INDEX `ShiftPatientDifficulty_patientId_idx`(`patientId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `PayrollItem` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `payrollId` INTEGER NOT NULL,
  `doctorScheduleId` INTEGER NOT NULL,
  `actualHours` DECIMAL(5, 2) NOT NULL,
  `shiftCoefficient` DECIMAL(4, 2) NOT NULL,
  `patientCoefficientTotal` DECIMAL(5, 2) NOT NULL,
  `convertedHours` DECIMAL(6, 2) NOT NULL,
  `doctorCoefficient` DECIMAL(4, 2) NOT NULL,
  `hourlyRate` DECIMAL(12, 2) NOT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `PayrollItem_payrollId_doctorScheduleId_key`(`payrollId`, `doctorScheduleId`),
  INDEX `PayrollItem_doctorScheduleId_idx`(`doctorScheduleId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ServicePrice` ADD CONSTRAINT `ServicePrice_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `Service`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Holiday` ADD CONSTRAINT `Holiday_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Doctor`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `DoctorSchedule` ADD CONSTRAINT `DoctorSchedule_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Doctor`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `DoctorSchedule` ADD CONSTRAINT `DoctorSchedule_workShiftId_fkey` FOREIGN KEY (`workShiftId`) REFERENCES `WorkShift`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ShiftPatientDifficulty` ADD CONSTRAINT `ShiftPatientDifficulty_doctorScheduleId_fkey` FOREIGN KEY (`doctorScheduleId`) REFERENCES `DoctorSchedule`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ShiftPatientDifficulty` ADD CONSTRAINT `ShiftPatientDifficulty_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `PayrollItem` ADD CONSTRAINT `PayrollItem_payrollId_fkey` FOREIGN KEY (`payrollId`) REFERENCES `Payroll`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `PayrollItem` ADD CONSTRAINT `PayrollItem_doctorScheduleId_fkey` FOREIGN KEY (`doctorScheduleId`) REFERENCES `DoctorSchedule`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
