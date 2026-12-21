CREATE INDEX IF NOT EXISTS edu_game_participants_room_token_idx ON edu_game_participants (room_id, token_hash);
CREATE INDEX IF NOT EXISTS edu_game_sessions_room_token_idx ON edu_game_sessions (room_id, token_hash);
