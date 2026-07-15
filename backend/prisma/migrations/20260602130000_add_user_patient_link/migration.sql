ALTER TABLE `User` ADD COLUMN `patientId` INTEGER NULL;

CREATE INDEX `User_patientId_idx` ON `User`(`patientId`);

ALTER TABLE `User` ADD CONSTRAINT `User_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
