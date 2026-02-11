/*
  # Add baptized column to souls

  1. Changes
    - Add `baptized` boolean column to `souls` table
    - Default value is `false` for existing and new records
    - Column is NOT NULL with default
    - Add index on baptized column for efficient filtering

  2. Notes
    - This allows tracking of baptism status for each soul
    - The index improves query performance when filtering by baptized status
*/

ALTER TABLE souls
  ADD COLUMN IF NOT EXISTS baptized boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN souls.baptized IS 'Whether the person has been baptized';

CREATE INDEX IF NOT EXISTS idx_souls_baptized ON souls(baptized);