
import { Point } from './types';

export const getDistance = (p1: Point, p2: Point): number => {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

export const lerp = (start: number, end: number, t: number): number => {
  return start + (end - start) * t;
};

export const normalizeAngle = (angle: number): number => {
  while (angle <= -Math.PI) angle += Math.PI * 2;
  while (angle > Math.PI) angle -= Math.PI * 2;
  return angle;
};

// Faster turning logic: lerps the angle with a higher coefficient
export const lerpAngle = (current: number, target: number, speed: number): number => {
  let diff = target - current;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return current + diff * speed;
};

export const getRandomColor = (): string => {
  const colors = [
    '#34d399', '#60a5fa', '#fbbf24', '#f87171', '#a78bfa', 
    '#f472b6', '#2dd4bf', '#818cf8', '#fb7185'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};
