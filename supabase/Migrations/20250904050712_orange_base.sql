/*
  # Indian Rummy Multiplayer Database Schema

  1. New Tables
    - `profiles` - User profiles with display names
    - `game_rooms` - Game room management with codes and status
    - `room_players` - Players in each room with their hands
    - `game_states` - Current game state for each room
    - `game_actions` - Real-time action log for synchronization

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
    - Ensure players can only access their own games

  3. Real-time Features
    - Game state updates
    - Player actions
    - Room management
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table for user management
CREATE TABLE IF NOT EXISTS profiles (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  display_name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Game rooms table
CREATE TABLE IF NOT EXISTS game_rooms (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_code text UNIQUE NOT NULL,
  host_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'finished')),
  max_players integer DEFAULT 2,
  current_players integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE game_rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read game rooms"
  ON game_rooms
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Host can update room"
  ON game_rooms
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = host_id);

CREATE POLICY "Users can create rooms"
  ON game_rooms
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = host_id);

-- Room players table
CREATE TABLE IF NOT EXISTS room_players (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid REFERENCES game_rooms(id) ON DELETE CASCADE NOT NULL,
  player_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  player_name text NOT NULL,
  is_host boolean DEFAULT false,
  hand jsonb DEFAULT '[]'::jsonb,
  connected boolean DEFAULT true,
  turn_order integer,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(room_id, player_id)
);

ALTER TABLE room_players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players can read room data"
  ON room_players
  FOR SELECT
  TO authenticated
  USING (
    player_id = auth.uid() OR 
    room_id IN (SELECT room_id FROM room_players WHERE player_id = auth.uid())
  );

CREATE POLICY "Players can update own data"
  ON room_players
  FOR UPDATE
  TO authenticated
  USING (player_id = auth.uid());

CREATE POLICY "Players can join rooms"
  ON room_players
  FOR INSERT
  TO authenticated
  WITH CHECK (player_id = auth.uid());

-- Game states table
CREATE TABLE IF NOT EXISTS game_states (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid REFERENCES game_rooms(id) ON DELETE CASCADE UNIQUE NOT NULL,
  deck jsonb DEFAULT '[]'::jsonb,
  open_deck jsonb DEFAULT '[]'::jsonb,
  current_player_id uuid REFERENCES profiles(id),
  game_phase text DEFAULT 'waiting' CHECK (game_phase IN ('waiting', 'dealing', 'playing', 'finished')),
  winner_id uuid REFERENCES profiles(id),
  joker_card jsonb,
  round_number integer DEFAULT 1,
  last_action text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE game_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players can read game state"
  ON game_states
  FOR SELECT
  TO authenticated
  USING (
    room_id IN (SELECT room_id FROM room_players WHERE player_id = auth.uid())
  );

CREATE POLICY "Players can update game state"
  ON game_states
  FOR UPDATE
  TO authenticated
  USING (
    room_id IN (SELECT room_id FROM room_players WHERE player_id = auth.uid())
  );

CREATE POLICY "Host can create game state"
  ON game_states
  FOR INSERT
  TO authenticated
  WITH CHECK (
    room_id IN (SELECT id FROM game_rooms WHERE host_id = auth.uid())
  );

-- Game actions table for real-time synchronization
CREATE TABLE IF NOT EXISTS game_actions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid REFERENCES game_rooms(id) ON DELETE CASCADE NOT NULL,
  player_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  action_type text NOT NULL CHECK (action_type IN ('draw_closed', 'draw_open', 'discard', 'declare', 'join_room', 'leave_room')),
  action_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE game_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players can read room actions"
  ON game_actions
  FOR SELECT
  TO authenticated
  USING (
    room_id IN (SELECT room_id FROM room_players WHERE player_id = auth.uid())
  );

CREATE POLICY "Players can create actions"
  ON game_actions
  FOR INSERT
  TO authenticated
  WITH CHECK (player_id = auth.uid());

-- Game results table for history
CREATE TABLE IF NOT EXISTS game_results (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid REFERENCES game_rooms(id) ON DELETE CASCADE NOT NULL,
  winner_id uuid REFERENCES profiles(id),
  game_data jsonb NOT NULL,
  round_number integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE game_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players can read game results"
  ON game_results
  FOR SELECT
  TO authenticated
  USING (
    room_id IN (SELECT room_id FROM room_players WHERE player_id = auth.uid())
  );

CREATE POLICY "Players can create game results"
  ON game_results
  FOR INSERT
  TO authenticated
  WITH CHECK (
    room_id IN (SELECT room_id FROM room_players WHERE player_id = auth.uid())
  );

-- Functions for room management
CREATE OR REPLACE FUNCTION generate_room_code()
RETURNS text AS $$
BEGIN
  RETURN upper(substring(md5(random()::text) from 1 for 6));
END;
$$ LANGUAGE plpgsql;

-- Function to update room player count
CREATE OR REPLACE FUNCTION update_room_player_count()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE game_rooms 
    SET current_players = (
      SELECT count(*) FROM room_players WHERE room_id = NEW.room_id
    ),
    updated_at = now()
    WHERE id = NEW.room_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE game_rooms 
    SET current_players = (
      SELECT count(*) FROM room_players WHERE room_id = OLD.room_id
    ),
    updated_at = now()
    WHERE id = OLD.room_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update player count
DROP TRIGGER IF EXISTS update_room_player_count_trigger ON room_players;
CREATE TRIGGER update_room_player_count_trigger
  AFTER INSERT OR DELETE ON room_players
  FOR EACH ROW EXECUTE FUNCTION update_room_player_count();