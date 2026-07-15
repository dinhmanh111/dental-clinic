ALTER TABLE `User` ADD COLUMN `doctorId` INTEGER NULL;
CREATE INDEX `User_doctorId_idx` ON `User`(`doctorId`);
ALTER TABLE `User` ADD CONSTRAINT `User_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Doctor`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
