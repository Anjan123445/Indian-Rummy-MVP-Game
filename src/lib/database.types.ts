export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string
          created_at?: string
          updated_at?: string
        }
      }
      game_rooms: {
        Row: {
          id: string
          room_code: string
          host_id: string
          status: 'waiting' | 'playing' | 'finished'
          max_players: number
          current_players: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          room_code: string
          host_id: string
          status?: 'waiting' | 'playing' | 'finished'
          max_players?: number
          current_players?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          room_code?: string
          host_id?: string
          status?: 'waiting' | 'playing' | 'finished'
          max_players?: number
          current_players?: number
          created_at?: string
          updated_at?: string
        }
      }
      room_players: {
        Row: {
          id: string
          room_id: string
          player_id: string
          player_name: string
          is_host: boolean
          hand: Json
          connected: boolean
          turn_order: number | null
          joined_at: string
        }
        Insert: {
          id?: string
          room_id: string
          player_id: string
          player_name: string
          is_host?: boolean
          hand?: Json
          connected?: boolean
          turn_order?: number | null
          joined_at?: string
        }
        Update: {
          id?: string
          room_id?: string
          player_id?: string
          player_name?: string
          is_host?: boolean
          hand?: Json
          connected?: boolean
          turn_order?: number | null
          joined_at?: string
        }
      }
      game_states: {
        Row: {
          id: string
          room_id: string
          deck: Json
          open_deck: Json
          current_player_id: string | null
          game_phase: 'waiting' | 'dealing' | 'playing' | 'finished'
          winner_id: string | null
          joker_card: Json | null
          round_number: number
          last_action: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          room_id: string
          deck?: Json
          open_deck?: Json
          current_player_id?: string | null
          game_phase?: 'waiting' | 'dealing' | 'playing' | 'finished'
          winner_id?: string | null
          joker_card?: Json | null
          round_number?: number
          last_action?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          room_id?: string
          deck?: Json
          open_deck?: Json
          current_player_id?: string | null
          game_phase?: 'waiting' | 'dealing' | 'playing' | 'finished'
          winner_id?: string | null
          joker_card?: Json | null
          round_number?: number
          last_action?: string
          created_at?: string
          updated_at?: string
        }
      }
      game_actions: {
        Row: {
          id: string
          room_id: string
          player_id: string
          action_type: 'draw_closed' | 'draw_open' | 'discard' | 'declare' | 'join_room' | 'leave_room'
          action_data: Json
          created_at: string
        }
        Insert: {
          id?: string
          room_id: string
          player_id: string
          action_type: 'draw_closed' | 'draw_open' | 'discard' | 'declare' | 'join_room' | 'leave_room'
          action_data?: Json
          created_at?: string
        }
        Update: {
          id?: string
          room_id?: string
          player_id?: string
          action_type?: 'draw_closed' | 'draw_open' | 'discard' | 'declare' | 'join_room' | 'leave_room'
          action_data?: Json
          created_at?: string
        }
      }
      game_results: {
        Row: {
          id: string
          room_id: string
          winner_id: string | null
          game_data: Json
          round_number: number
          created_at: string
        }
        Insert: {
          id?: string
          room_id: string
          winner_id?: string | null
          game_data: Json
          round_number: number
          created_at?: string
        }
        Update: {
          id?: string
          room_id?: string
          winner_id?: string | null
          game_data?: Json
          round_number?: number
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_room_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}