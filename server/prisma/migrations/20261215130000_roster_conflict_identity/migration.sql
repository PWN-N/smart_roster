ALTER TABLE `RosterConflict`
  ADD COLUMN `identityKey` VARCHAR(191) NULL;

CREATE UNIQUE INDEX `RosterConflict_rosterId_identityKey_key`
  ON `RosterConflict` (`rosterId`, `identityKey`);
