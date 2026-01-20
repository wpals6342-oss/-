
export interface Ranking {
  id?: number;
  player_name: string;
  attempts: number;
  elapsed_time: number;
  created_at?: string;
}

export interface GuessHistory {
  number: number;
  time: string;
  hint: 'High' | 'Low' | 'Correct';
}

export enum GameStatus {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  FINISHED = 'FINISHED'
}
