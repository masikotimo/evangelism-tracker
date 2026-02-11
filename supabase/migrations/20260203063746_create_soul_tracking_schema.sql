/*
  # Soul Tracking & Discipleship System Schema

  ## Overview
  This migration creates the core schema for tracking souls won through church evangelism,
  organized by Missional Communities (MCs) and Zones.

  ## New Tables

  ### 1. `zones`
  Represents geographical or organizational zones within the church
  - `id` (uuid, primary key) - Unique identifier
  - `name` (text) - Zone name
  - `description` (text, optional) - Zone description
  - `created_at` (timestamptz) - Record creation timestamp

  ### 2. `missional_communities`
  Small groups of believers who meet for prayer, fellowship, and evangelism
  - `id` (uuid, primary key) - Unique identifier
  - `name` (text) - MC name
  - `zone_id` (uuid, foreign key) - Reference to zones table
  - `leader_name` (text, optional) - MC leader's name
  - `description` (text, optional) - MC description
  - `created_at` (timestamptz) - Record creation timestamp

  ### 3. `souls`
  Records of people who have newly accepted Christ
  - `id` (uuid, primary key) - Unique identifier
  - `full_name` (text) - Person's full name
  - `phone_number` (text) - Contact phone number
  - `date_won` (date) - Date the soul accepted Christ
  - `mc_id` (uuid, foreign key) - Reference to missional_communities table
  - `follow_up_status` (text) - Current follow-up status (not_contacted, called, visited, discipled)
  - `follow_up_notes` (text, optional) - Notes from follow-up attempts
  - `last_follow_up_date` (timestamptz, optional) - Date of last follow-up attempt
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Enable Row Level Security (RLS) on all tables
  - Add policies for authenticated users to:
    - Read all records
    - Insert new records
    - Update existing records
    - Delete records (for data management)
*/

-- Create zones table
CREATE TABLE IF NOT EXISTS zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Create missional_communities table
CREATE TABLE IF NOT EXISTS missional_communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  zone_id uuid REFERENCES zones(id) ON DELETE CASCADE NOT NULL,
  leader_name text DEFAULT '',
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Create souls table
CREATE TABLE IF NOT EXISTS souls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  phone_number text NOT NULL,
  date_won date NOT NULL,
  mc_id uuid REFERENCES missional_communities(id) ON DELETE CASCADE NOT NULL,
  follow_up_status text DEFAULT 'not_contacted' CHECK (follow_up_status IN ('not_contacted', 'called', 'visited', 'discipled')),
  follow_up_notes text DEFAULT '',
  last_follow_up_date timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_mc_zone_id ON missional_communities(zone_id);
CREATE INDEX IF NOT EXISTS idx_souls_mc_id ON souls(mc_id);
CREATE INDEX IF NOT EXISTS idx_souls_date_won ON souls(date_won);
CREATE INDEX IF NOT EXISTS idx_souls_follow_up_status ON souls(follow_up_status);

-- Enable Row Level Security
ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE missional_communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE souls ENABLE ROW LEVEL SECURITY;

-- Zones policies
CREATE POLICY "Authenticated users can read zones"
  ON zones FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert zones"
  ON zones FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update zones"
  ON zones FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete zones"
  ON zones FOR DELETE
  TO authenticated
  USING (true);

-- Missional Communities policies
CREATE POLICY "Authenticated users can read missional communities"
  ON missional_communities FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert missional communities"
  ON missional_communities FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update missional communities"
  ON missional_communities FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete missional communities"
  ON missional_communities FOR DELETE
  TO authenticated
  USING (true);

-- Souls policies
CREATE POLICY "Authenticated users can read souls"
  ON souls FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert souls"
  ON souls FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update souls"
  ON souls FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete souls"
  ON souls FOR DELETE
  TO authenticated
  USING (true);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add trigger to souls table
DROP TRIGGER IF EXISTS update_souls_updated_at ON souls;
CREATE TRIGGER update_souls_updated_at
  BEFORE UPDATE ON souls
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();