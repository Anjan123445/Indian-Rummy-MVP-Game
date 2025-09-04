import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Card, GameState, PlayerAction } from '../types';
import { createDeck, sortCards, markDynamicJokers } from '../utils/cardUtils';
import { isValidDeclaration, calculatePoints, findAllMelds } from '../utils/meldUtils';
import { v4 as uuidv4 } from 'uuid';

interface MultiplayerGameState {
  roomId: string | null;
  roomCode: string | null;
  players: Array<{
    id: string;
    name: string;
    isHost: boolean;
    connected: boolean;
    turnOrder: number;
  }>;
  gameState: GameState | null;
  isHost: boolean;
  currentUserId: string | null;
  playerHand: Card[];
  opponentHand: Card[];
  loading: boolean;
  error: string | null;
}

export function useMultiplayerGame(userId: string | null) {
  const [state, setState] = useState<MultiplayerGameState>({
    roomId: null,
    roomCode: null,
    players: [],
    gameState: null,
    isHost: false,
    currentUserId: userId,
    playerHand: [],
    opponentHand: [],
    loading: false,
    error: null,
  });

  // Subscribe to real-time updates
  useEffect(() => {
    if (!state.roomId) return;

    const gameStateChannel = supabase
      .channel(`game-state-${state.roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_states',
          filter: `room_id=eq.${state.roomId}`,
        },
        (payload) => {
          if (payload.new) {
            updateLocalGameState(payload.new as any);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_players',
          filter: `room_id=eq.${state.roomId}`,
        },
        () => {
          loadPlayers();
        }
      )
      .subscribe();

    const actionsChannel = supabase
      .channel(`game-actions-${state.roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'game_actions',
          filter: `room_id=eq.${state.roomId}`,
        },
        (payload) => {
          handleGameAction(payload.new as any);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(gameStateChannel);
      supabase.removeChannel(actionsChannel);
    };
  }, [state.roomId]);

  const updateLocalGameState = useCallback((dbGameState: any) => {
    setState(prev => ({
      ...prev,
      gameState: {
        deck: dbGameState.deck || [],
        openDeck: dbGameState.open_deck || [],
        playerHand: prev.playerHand,
        aiHand: prev.opponentHand,
        currentPlayer: dbGameState.current_player_id === userId ? 'player' : 'ai',
        gamePhase: dbGameState.game_phase,
        winner: dbGameState.winner_id === userId ? 'player' : dbGameState.winner_id ? 'ai' : null,
        jokerCard: dbGameState.joker_card,
        score: { player: 0, ai: 0 },
        gameHistory: [],
        lastAction: dbGameState.last_action || '',
        roundNumber: dbGameState.round_number || 1,
      }
    }));
  }, [userId]);

  const handleGameAction = useCallback((action: any) => {
    // Handle real-time game actions from other players
    if (action.player_id === userId) return; // Ignore own actions

    loadPlayerHands();
  }, [userId]);

  const loadPlayers = useCallback(async () => {
    if (!state.roomId) return;

    const { data: players, error } = await supabase
      .from('room_players')
      .select('*')
      .eq('room_id', state.roomId)
      .order('joined_at');

    if (error) {
      setState(prev => ({ ...prev, error: error.message }));
      return;
    }

    setState(prev => ({
      ...prev,
      players: players.map(p => ({
        id: p.player_id,
        name: p.player_name,
        isHost: p.is_host,
        connected: p.connected,
        turnOrder: p.turn_order || 0,
      })),
    }));
  }, [state.roomId]);

  const loadPlayerHands = useCallback(async () => {
    if (!state.roomId || !userId) return;

    const { data: players, error } = await supabase
      .from('room_players')
      .select('hand, player_id')
      .eq('room_id', state.roomId);

    if (error) return;

    const currentPlayer = players.find(p => p.player_id === userId);
    const opponent = players.find(p => p.player_id !== userId);

    if (currentPlayer) {
      setState(prev => ({
        ...prev,
        playerHand: sortCards(currentPlayer.hand as Card[] || []),
        opponentHand: (opponent?.hand as Card[] || []).map(() => ({ 
          id: 'back', suit: 'hearts', rank: 'A' 
        } as Card)),
      }));
    }
  }, [state.roomId, userId]);

  const createRoom = useCallback(async (playerName: string) => {
    if (!userId) throw new Error('Must be authenticated');

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Generate room code
      const { data: roomCodeData, error: roomCodeError } = await supabase
        .rpc('generate_room_code');

      if (roomCodeError) throw roomCodeError;

      // Create room
      const { data: room, error: roomError } = await supabase
        .from('game_rooms')
        .insert({
          room_code: roomCodeData,
          host_id: userId,
          status: 'waiting',
        })
        .select()
        .single();

      if (roomError) throw roomError;

      // Join room as host
      const { error: joinError } = await supabase
        .from('room_players')
        .insert({
          room_id: room.id,
          player_id: userId,
          player_name: playerName,
          is_host: true,
          turn_order: 0,
        });

      if (joinError) throw joinError;

      // Create initial game state
      const { error: gameStateError } = await supabase
        .from('game_states')
        .insert({
          room_id: room.id,
          game_phase: 'waiting',
          round_number: 1,
          last_action: `${playerName} created the room`,
        });

      if (gameStateError) throw gameStateError;

      setState(prev => ({
        ...prev,
        roomId: room.id,
        roomCode: room.room_code,
        isHost: true,
        loading: false,
      }));

      await loadPlayers();
    } catch (error: any) {
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        error: error.message 
      }));
    }
  }, [userId, loadPlayers]);

  const joinRoom = useCallback(async (roomCode: string, playerName: string) => {
    if (!userId) throw new Error('Must be authenticated');

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Find room by code
      const { data: room, error: roomError } = await supabase
        .from('game_rooms')
        .select('*')
        .eq('room_code', roomCode.toUpperCase())
        .single();

      if (roomError || !room) {
        throw new Error('Room not found');
      }

      if (room.current_players >= room.max_players) {
        throw new Error('Room is full');
      }

      if (room.status !== 'waiting') {
        throw new Error('Game already in progress');
      }

      // Join room
      const { error: joinError } = await supabase
        .from('room_players')
        .insert({
          room_id: room.id,
          player_id: userId,
          player_name: playerName,
          is_host: false,
          turn_order: room.current_players,
        });

      if (joinError) throw joinError;

      setState(prev => ({
        ...prev,
        roomId: room.id,
        roomCode: room.room_code,
        isHost: false,
        loading: false,
      }));

      await loadPlayers();
    } catch (error: any) {
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        error: error.message 
      }));
    }
  }, [userId, loadPlayers]);

  const startGame = useCallback(async () => {
    if (!state.roomId || !state.isHost) return;

    try {
      // Initialize game
      const deck = createDeck();
      const players = state.players.sort((a, b) => a.turnOrder - b.turnOrder);
      
      // Deal cards
      const hands: { [playerId: string]: Card[] } = {};
      players.forEach(player => {
        hands[player.id] = [];
        for (let i = 0; i < 13; i++) {
          hands[player.id].push(deck.pop()!);
        }
      });

      // Select joker card
      const jokerCard = deck.pop()!;
      
      // Start open deck
      const openDeck = [deck.pop()!];

      // Update player hands
      for (const player of players) {
        const markedHand = markDynamicJokers(hands[player.id], jokerCard);
        await supabase
          .from('room_players')
          .update({ hand: sortCards(markedHand) })
          .eq('room_id', state.roomId)
          .eq('player_id', player.id);
      }

      // Update game state
      await supabase
        .from('game_states')
        .update({
          deck,
          open_deck: openDeck,
          current_player_id: players[0].id,
          game_phase: 'playing',
          joker_card: jokerCard,
          last_action: `Game started! Joker: ${jokerCard.rank}`,
          updated_at: new Date().toISOString(),
        })
        .eq('room_id', state.roomId);

      // Update room status
      await supabase
        .from('game_rooms')
        .update({ status: 'playing' })
        .eq('id', state.roomId);

    } catch (error: any) {
      setState(prev => ({ ...prev, error: error.message }));
    }
  }, [state.roomId, state.isHost, state.players]);

  const executeAction = useCallback(async (action: PlayerAction) => {
    if (!state.roomId || !userId || !state.gameState) return;

    try {
      // Record action
      await supabase
        .from('game_actions')
        .insert({
          room_id: state.roomId,
          player_id: userId,
          action_type: action.type,
          action_data: action.card ? { card: action.card } : {},
        });

      // Update game state based on action
      if (action.type === 'draw_closed' || action.type === 'draw_open') {
        await handleDrawAction(action.type);
      } else if (action.type === 'discard' && action.card) {
        await handleDiscardAction(action.card);
      } else if (action.type === 'declare') {
        await handleDeclareAction();
      }

    } catch (error: any) {
      setState(prev => ({ ...prev, error: error.message }));
    }
  }, [state.roomId, userId, state.gameState]);

  const handleDrawAction = async (drawType: 'draw_closed' | 'draw_open') => {
    if (!state.roomId || !userId || !state.gameState) return;

    const { data: gameState, error } = await supabase
      .from('game_states')
      .select('*')
      .eq('room_id', state.roomId)
      .single();

    if (error || !gameState) return;

    let drawnCard: Card;
    let newDeck = [...(gameState.deck as Card[])];
    let newOpenDeck = [...(gameState.open_deck as Card[])];

    if (drawType === 'draw_open') {
      drawnCard = newOpenDeck.pop()!;
    } else {
      drawnCard = newDeck.pop()!;
    }

    // Update player's hand
    const { data: playerData } = await supabase
      .from('room_players')
      .select('hand')
      .eq('room_id', state.roomId)
      .eq('player_id', userId)
      .single();

    if (playerData) {
      const currentHand = playerData.hand as Card[];
      const markedCard = markDynamicJokers([drawnCard], gameState.joker_card as Card)[0];
      const newHand = sortCards([...currentHand, markedCard]);

      await supabase
        .from('room_players')
        .update({ hand: newHand })
        .eq('room_id', state.roomId)
        .eq('player_id', userId);
    }

    // Update game state
    await supabase
      .from('game_states')
      .update({
        deck: newDeck,
        open_deck: newOpenDeck,
        last_action: `Player drew from ${drawType === 'draw_open' ? 'open' : 'closed'} deck`,
        updated_at: new Date().toISOString(),
      })
      .eq('room_id', state.roomId);
  };

  const handleDiscardAction = async (card: Card) => {
    if (!state.roomId || !userId) return;

    // Update player's hand
    const { data: playerData } = await supabase
      .from('room_players')
      .select('hand')
      .eq('room_id', state.roomId)
      .eq('player_id', userId)
      .single();

    if (playerData) {
      const currentHand = playerData.hand as Card[];
      const newHand = currentHand.filter(c => c.id !== card.id);

      await supabase
        .from('room_players')
        .update({ hand: newHand })
        .eq('room_id', state.roomId)
        .eq('player_id', userId);
    }

    // Update game state
    const { data: gameState } = await supabase
      .from('game_states')
      .select('*')
      .eq('room_id', state.roomId)
      .single();

    if (gameState) {
      const newOpenDeck = [...(gameState.open_deck as Card[]), card];
      const nextPlayer = getNextPlayer();

      await supabase
        .from('game_states')
        .update({
          open_deck: newOpenDeck,
          current_player_id: nextPlayer?.id || null,
          last_action: `Player discarded ${card.rank} of ${card.suit}`,
          updated_at: new Date().toISOString(),
        })
        .eq('room_id', state.roomId);
    }
  };

  const handleDeclareAction = async () => {
    if (!state.roomId || !userId || !state.gameState) return;

    const isValid = isValidDeclaration(state.playerHand, state.gameState.jokerCard);
    
    if (isValid) {
      // Player wins
      await supabase
        .from('game_states')
        .update({
          game_phase: 'finished',
          winner_id: userId,
          last_action: 'Player declared and won!',
          updated_at: new Date().toISOString(),
        })
        .eq('room_id', state.roomId);

      // Save game result
      const gameResult = {
        id: uuidv4(),
        winner: 'player' as const,
        playerPoints: 0,
        aiPoints: calculatePoints(state.opponentHand, state.gameState.jokerCard),
        timestamp: new Date(),
        gameType: 'valid_declaration' as const,
        playerMelds: findAllMelds(state.playerHand, state.gameState.jokerCard),
        aiMelds: findAllMelds(state.opponentHand, state.gameState.jokerCard),
        jokerCard: state.gameState.jokerCard!,
        roundNumber: state.gameState.roundNumber,
      };

      await supabase
        .from('game_results')
        .insert({
          room_id: state.roomId,
          winner_id: userId,
          game_data: gameResult,
          round_number: state.gameState.roundNumber,
        });
    } else {
      // Invalid declaration - opponent wins
      const opponent = state.players.find(p => p.id !== userId);
      
      await supabase
        .from('game_states')
        .update({
          game_phase: 'finished',
          winner_id: opponent?.id || null,
          last_action: 'Invalid declaration! Opponent wins.',
          updated_at: new Date().toISOString(),
        })
        .eq('room_id', state.roomId);
    }
  };

  const getNextPlayer = () => {
    const currentIndex = state.players.findIndex(p => p.id === userId);
    const nextIndex = (currentIndex + 1) % state.players.length;
    return state.players[nextIndex];
  };

  const leaveRoom = useCallback(async () => {
    if (!state.roomId || !userId) return;

    await supabase
      .from('room_players')
      .delete()
      .eq('room_id', state.roomId)
      .eq('player_id', userId);

    setState({
      roomId: null,
      roomCode: null,
      players: [],
      gameState: null,
      isHost: false,
      currentUserId: userId,
      playerHand: [],
      opponentHand: [],
      loading: false,
      error: null,
    });
  }, [state.roomId, userId]);

  return {
    ...state,
    actions: {
      createRoom,
      joinRoom,
      startGame,
      executeAction,
      leaveRoom,
    },
  };
}