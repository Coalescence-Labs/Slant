-- AI Persona Visualizer Database Schema
-- Run this in your Supabase SQL editor to set up the database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Personalities table
CREATE TABLE IF NOT EXISTS personalities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  system_prompt TEXT NOT NULL,
  description TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Responses table
CREATE TABLE IF NOT EXISTS responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  personality_id UUID NOT NULL REFERENCES personalities(id) ON DELETE CASCADE,
  input_text TEXT NOT NULL,
  output_text TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insights table
CREATE TABLE IF NOT EXISTS insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  response_id UUID NOT NULL REFERENCES responses(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('description', 'comparison')),
  content TEXT NOT NULL,
  comparison_target_id UUID REFERENCES responses(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_personalities_created_by ON personalities(created_by);
CREATE INDEX IF NOT EXISTS idx_responses_personality_id ON responses(personality_id);
CREATE INDEX IF NOT EXISTS idx_responses_created_at ON responses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_insights_response_id ON insights(response_id);
CREATE INDEX IF NOT EXISTS idx_insights_type ON insights(type);

-- Row Level Security (RLS) Policies
-- Enable RLS
ALTER TABLE personalities ENABLE ROW LEVEL SECURITY;
ALTER TABLE responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE insights ENABLE ROW LEVEL SECURITY;

-- Policies for personalities (users can only see/edit their own)
CREATE POLICY "Users can view their own personalities"
  ON personalities FOR SELECT
  USING (auth.uid() = created_by);

CREATE POLICY "Users can insert their own personalities"
  ON personalities FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own personalities"
  ON personalities FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own personalities"
  ON personalities FOR DELETE
  USING (auth.uid() = created_by);

-- Policies for responses (users can see responses for their personalities)
CREATE POLICY "Users can view responses for their personalities"
  ON responses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM personalities
      WHERE personalities.id = responses.personality_id
      AND personalities.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can insert responses for their personalities"
  ON responses FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM personalities
      WHERE personalities.id = responses.personality_id
      AND personalities.created_by = auth.uid()
    )
  );

-- Policies for insights (users can see insights for their responses)
CREATE POLICY "Users can view insights for their responses"
  ON insights FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM responses
      JOIN personalities ON personalities.id = responses.personality_id
      WHERE responses.id = insights.response_id
      AND personalities.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can insert insights for their responses"
  ON insights FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM responses
      JOIN personalities ON personalities.id = responses.personality_id
      WHERE responses.id = insights.response_id
      AND personalities.created_by = auth.uid()
    )
  );

-- Note: For development/testing without authentication, you can temporarily disable RLS:
-- ALTER TABLE personalities DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE responses DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE insights DISABLE ROW LEVEL SECURITY;
