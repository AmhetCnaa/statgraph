import { Chess } from 'chess.js';

export interface StockfishMoveQuality {
  completedGames: number;
  totalGames: number;
  brilliant: number;
  great: number;
  best: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
  running: boolean;
}

export interface GamePgnItem {
  pgn: string;
  color: 'white' | 'black';
}

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function materialForColor(chess: Chess, color: 'w' | 'b'): number {
  let total = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq && sq.color === color) {
        total += PIECE_VALUES[sq.type] ?? 0;
      }
    }
  }
  return total;
}

function createStockfishEvaluator() {
  const worker = new Worker('/stockfish-19-lite-single.js');

  function evaluateFen(fen: string, depth = 8): Promise<number> {
    return new Promise((resolve) => {
      let lastScore = 0;
      const onMessage = (e: MessageEvent<string>) => {
        const line = typeof e.data === 'string' ? e.data : '';
        if (line.startsWith('info ') && line.includes(' score ')) {
          const cpMatch = line.match(/score cp (-?\d+)/);
          const mateMatch = line.match(/score mate (-?\d+)/);
          if (cpMatch) {
            lastScore = Number.parseInt(cpMatch[1], 10);
          } else if (mateMatch) {
            const m = Number.parseInt(mateMatch[1], 10);
            lastScore = m > 0 ? 10000 - m : -10000 - m;
          }
        } else if (line.startsWith('bestmove ')) {
          worker.removeEventListener('message', onMessage);
          resolve(lastScore);
        }
      };

      worker.addEventListener('message', onMessage);
      worker.postMessage(`position fen ${fen}`);
      worker.postMessage(`go depth ${depth}`);
    });
  }

  worker.postMessage('uci');
  worker.postMessage('setoption name Threads value 1');
  worker.postMessage('setoption name Hash value 16');

  return {
    evaluateFen,
    terminate: () => worker.terminate(),
  };
}

export async function runStreamingStockfishAnalysis(
  games: GamePgnItem[],
  onUpdate: (state: StockfishMoveQuality) => void,
  signal: AbortSignal
): Promise<void> {
  const targets = games.slice(0, 10);
  const state: StockfishMoveQuality = {
    completedGames: 0,
    totalGames: targets.length,
    brilliant: 0,
    great: 0,
    best: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
    running: targets.length > 0,
  };

  onUpdate({ ...state });
  if (targets.length === 0) return;

  const sf = createStockfishEvaluator();
  signal.addEventListener('abort', () => sf.terminate(), { once: true });

  try {
    for (const item of targets) {
      if (signal.aborted) break;

      const loader = new Chess();
      try {
        loader.loadPgn(item.pgn);
      } catch {
        state.completedGames += 1;
        onUpdate({ ...state });
        continue;
      }

      const history = loader.history({ verbose: true });
      const replay = new Chess();
      const myChar: 'w' | 'b' = item.color === 'white' ? 'w' : 'b';

      let evaluatedMoves = 0;

      for (let i = 0; i < history.length; i++) {
        if (signal.aborted) break;
        const move = history[i];

        // Skip first 10 plies (5 full opening book moves) & cap at 20 moves per game for speed
        if (move.color !== myChar || i < 10 || evaluatedMoves >= 20) {
          replay.move(move);
          continue;
        }

        const fenBefore = replay.fen();
        const matBefore = materialForColor(replay, myChar);
        const evalBefore = await sf.evaluateFen(fenBefore, 8);
        if (signal.aborted) break;

        replay.move(move);
        const fenAfter = replay.fen();
        const matAfter = materialForColor(replay, myChar);
        // After player moves, it's opponent's turn -> negate score to get player's perspective
        const evalAfterOpp = await sf.evaluateFen(fenAfter, 8);
        if (signal.aborted) break;

        const evalAfter = -evalAfterOpp;
        const cpLoss = Math.max(0, evalBefore - evalAfter);
        evaluatedMoves += 1;

        const isSacrifice = matBefore - matAfter >= 2;
        const isTactical = Boolean(move.captured) || move.san.includes('+');

        if (isSacrifice && cpLoss <= 20 && evalAfter >= -50) {
          state.brilliant += 1;
        } else if (cpLoss <= 12 && isTactical) {
          state.great += 1;
        } else if (cpLoss <= 25) {
          state.best += 1;
        } else if (cpLoss >= 250) {
          state.blunder += 1;
        } else if (cpLoss >= 120) {
          state.mistake += 1;
        } else if (cpLoss >= 60) {
          state.inaccuracy += 1;
        }
      }

      if (!signal.aborted) {
        state.completedGames += 1;
        onUpdate({ ...state });
      }
    }
  } finally {
    sf.terminate();
    if (!signal.aborted) {
      state.running = false;
      onUpdate({ ...state });
    }
  }
}
