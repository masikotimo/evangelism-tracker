/*
  # Update RLS Policies for Public Access

  ## Changes
  This migration updates all Row Level Security policies to allow public access
  (both authenticated and anonymous users) to perform all operations on the soul tracking tables.

  ## Security Note
  This allows anyone to read, insert, update, and delete records without authentication.
  This is suitable for internal church applications where authentication is not required.

  ## Tables Updated
  - zones
  - missional_communities
  - souls
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can read zones" ON zones;
DROP POLICY IF EXISTS "Authenticated users can insert zones" ON zones;
DROP POLICY IF EXISTS "Authenticated users can update zones" ON zones;
DROP POLICY IF EXISTS "Authenticated users can delete zones" ON zones;

DROP POLICY IF EXISTS "Authenticated users can read missional communities" ON missional_communities;
DROP POLICY IF EXISTS "Authenticated users can insert missional communities" ON missional_communities;
DROP POLICY IF EXISTS "Authenticated users can update missional communities" ON missional_communities;
DROP POLICY IF EXISTS "Authenticated users can delete missional communities" ON missional_communities;

DROP POLICY IF EXISTS "Authenticated users can read souls" ON souls;
DROP POLICY IF EXISTS "Authenticated users can insert souls" ON souls;
DROP POLICY IF EXISTS "Authenticated users can update souls" ON souls;
DROP POLICY IF EXISTS "Authenticated users can delete souls" ON souls;

-- Create new public access policies for zones
CREATE POLICY "Anyone can read zones"
  ON zones FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert zones"
  ON zones FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update zones"
  ON zones FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete zones"
  ON zones FOR DELETE
  USING (true);

-- Create new public access policies for missional_communities
CREATE POLICY "Anyone can read missional communities"
  ON missional_communities FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert missional communities"
  ON missional_communities FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update missional communities"
  ON missional_communities FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete missional communities"
  ON missional_communities FOR DELETE
  USING (true);

-- Create new public access policies for souls
CREATE POLICY "Anyone can read souls"
  ON souls FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert souls"
  ON souls FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update souls"
  ON souls FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete souls"
  ON souls FOR DELETE
  USING (true);
