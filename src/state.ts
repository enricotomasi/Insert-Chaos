export const STAGE_COUNT = 10;
export const START_LIVES = 5;

export interface GameState {
  score: number;
  lives: number;
  infiniteLives: boolean;
  stage: number;
  cycle: number;
  record: number;
}

export function newGame(record = 0, infiniteLives = false): GameState {
  return {score: 0, lives: START_LIVES, infiniteLives, stage: 0, cycle: 1, record};
}

export function addScore(state: GameState, points: number) {
  state.score += points;
  if (!state.infiniteLives) state.record = Math.max(state.record, state.score);
}

export function loseLife(state: GameState) {
  if (state.infiniteLives) return false;
  state.lives = Math.max(0, state.lives - 1);
  return state.lives === 0;
}

export function advance(state: GameState) {
  addScore(state, 150);
  state.stage++;
  if (state.stage === STAGE_COUNT) {
    state.stage = 0;
    state.cycle++;
  }
}
