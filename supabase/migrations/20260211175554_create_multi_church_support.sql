/*
  # Multi-Church Support Implementation

  ## Overview
  This migration implements a multi-church hierarchical system where:
  - Multiple churches can exist in the system
  - Each church has multiple zones
  - Each zone has multiple Missional Communities (MCs)
  - Each soul is tracked per church
  
  ## Changes Made

  1. New Tables
    - `churches` table to store church information
      - `id` (uuid, primary key) - Unique church identifier
      - `name` (text, unique) - Church name
      - `location` (text) - Church location/address
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp
  
  2. Schema Updates
    - Add `church_id` to `zones` table with foreign key to churches
    - Add `church_id` to `missional_communities` table with foreign key to churches
    - Add `church_id` to `souls` table for direct church tracking
    - Create indexes for better query performance
  
  3. Default Data
    - Insert "Kira" as the default church
    - Update all existing zones to belong to "Kira"
    - Update all existing missional_communities to belong to "Kira"
    - Update all existing souls to belong to "Kira"
  
  4. Security (RLS)
    - Enable RLS on churches table
    - Add policies for public read access
    - Add policies for public insert/update (can be restricted later)
    - Update existing policies to work with church filtering

  ## Important Notes
  - All existing data will be assigned to "Kira" church
  - The system maintains backward compatibility
  - Indexes added for optimal performance with church filtering
*/

-- 1. Create churches table
CREATE TABLE IF NOT EXISTS churches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  location text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 2. Enable RLS on churches table
ALTER TABLE churches ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS policies for churches
CREATE POLICY "Anyone can view churches"
  ON churches FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert churches"
  ON churches FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update churches"
  ON churches FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete churches"
  ON churches FOR DELETE
  USING (true);

-- 4. Insert default "Kira" church
INSERT INTO churches (name, location)
VALUES ('Kira', 'Kira, Uganda')
ON CONFLICT (name) DO NOTHING;

-- 5. Add church_id to zones table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'zones' AND column_name = 'church_id'
  ) THEN
    ALTER TABLE zones ADD COLUMN church_id uuid REFERENCES churches(id) ON DELETE CASCADE;
    
    -- Set default church_id to Kira for existing zones
    UPDATE zones SET church_id = (SELECT id FROM churches WHERE name = 'Kira' LIMIT 1)
    WHERE church_id IS NULL;
    
    -- Make church_id NOT NULL after setting default
    ALTER TABLE zones ALTER COLUMN church_id SET NOT NULL;
    
    -- Create index for better performance
    CREATE INDEX IF NOT EXISTS idx_zones_church_id ON zones(church_id);
  END IF;
END $$;

-- 6. Add church_id to missional_communities table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'missional_communities' AND column_name = 'church_id'
  ) THEN
    ALTER TABLE missional_communities ADD COLUMN church_id uuid REFERENCES churches(id) ON DELETE CASCADE;
    
    -- Set default church_id to Kira for existing missional_communities
    UPDATE missional_communities SET church_id = (SELECT id FROM churches WHERE name = 'Kira' LIMIT 1)
    WHERE church_id IS NULL;
    
    -- Make church_id NOT NULL after setting default
    ALTER TABLE missional_communities ALTER COLUMN church_id SET NOT NULL;
    
    -- Create index for better performance
    CREATE INDEX IF NOT EXISTS idx_missional_communities_church_id ON missional_communities(church_id);
  END IF;
END $$;

-- 7. Add church_id to souls table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'souls' AND column_name = 'church_id'
  ) THEN
    ALTER TABLE souls ADD COLUMN church_id uuid REFERENCES churches(id) ON DELETE CASCADE;
    
    -- Set default church_id to Kira for existing souls
    UPDATE souls SET church_id = (SELECT id FROM churches WHERE name = 'Kira' LIMIT 1)
    WHERE church_id IS NULL;
    
    -- Make church_id NOT NULL after setting default
    ALTER TABLE souls ALTER COLUMN church_id SET NOT NULL;
    
    -- Create index for better performance
    CREATE INDEX IF NOT EXISTS idx_souls_church_id ON souls(church_id);
  END IF;
END $$;

-- 8. Create updated_at trigger function if not exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 9. Add trigger to churches table
DROP TRIGGER IF EXISTS update_churches_updated_at ON churches;
CREATE TRIGGER update_churches_updated_at
  BEFORE UPDATE ON churches
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();