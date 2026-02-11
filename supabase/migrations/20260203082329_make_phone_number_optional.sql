/*
  # Make Phone Number Optional

  ## Changes
  Updates the souls table to make phone_number field optional since some people may not have a phone.

  ## Modifications
  - Alter phone_number column to allow NULL values
  - Set default to empty string for consistency
*/

ALTER TABLE souls ALTER COLUMN phone_number DROP NOT NULL;
ALTER TABLE souls ALTER COLUMN phone_number SET DEFAULT '';
