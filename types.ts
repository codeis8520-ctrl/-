
export interface Point {
  x: number;
  y: number;
}

export interface Food extends Point {
  id: string;
  size: number;
  color: string;
}

export interface Snake {
  id: string;
  name: string;
  segments: Point[];
  angle: number;
  speed: number;
  length: number;
  color: string;
  isDead: boolean;
  score: number;
}

export enum GameState {
  LOGIN,
  MENU,
  PLAYING,
  GAMEOVER
}
