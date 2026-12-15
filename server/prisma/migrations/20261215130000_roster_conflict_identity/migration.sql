ALTER TABLE [RosterConflict]
  ADD [identityKey] NVARCHAR(191) NULL;

CREATE UNIQUE INDEX [RosterConflict_rosterId_identityKey_key]
  ON [RosterConflict] ([rosterId], [identityKey]);
