
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Point, Food, Snake, GameState } from '../types';
import { 
  getDistance, 
  lerpAngle, 
  getRandomColor 
} from '../utils';
import { 
  WORLD_SIZE, 
  INITIAL_SPEED, 
  BOOST_SPEED, 
  TURN_SPEED, 
  AI_TURN_SPEED,
  SEGMENT_DISTANCE, 
  INITIAL_LENGTH, 
  FOOD_COUNT,
  MIN_SNAKES,
  MAX_SNAKES,
  AI_AVOIDANCE_RADIUS,
  AI_FOOD_DETECTION_RADIUS
} from '../constants';

interface GameEngineProps {
  playerName: string;
}

const GameEngine: React.FC<GameEngineProps> = ({ playerName }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [leaderboard, setLeaderboard] = useState<{name: string, score: number, isPlayer?: boolean}[]>([]);
  const [respawnFlash, setRespawnFlash] = useState(false);
  
  const playerRef = useRef<Snake>({
    id: 'player',
    name: playerName || 'You',
    segments: [],
    angle: 0,
    speed: INITIAL_SPEED,
    length: INITIAL_LENGTH,
    color: '#3b82f6',
    isDead: false,
    score: 0
  });

  const foodsRef = useRef<Food[]>([]);
  const botsRef = useRef<Snake[]>([]);
  const mouseRef = useRef<Point>({ x: 0, y: 0 });
  const isBoostingRef = useRef(false);
  const cameraRef = useRef<Point>({ x: 0, y: 0 });
  const requestRef = useRef<number>();

  const createSnakeSegments = (x: number, y: number, length: number) => {
    return Array.from({ length }).map(() => ({ x, y }));
  };

  const spawnPlayer = useCallback(() => {
    const x = Math.random() * (WORLD_SIZE - 400) + 200;
    const y = Math.random() * (WORLD_SIZE - 400) + 200;
    playerRef.current.segments = createSnakeSegments(x, y, INITIAL_LENGTH);
    playerRef.current.score = 0;
    playerRef.current.isDead = false;
    setScore(0);
    setRespawnFlash(true);
    setTimeout(() => setRespawnFlash(false), 1000);
  }, []);

  const createBot = useCallback((id: string) => {
    const x = Math.random() * WORLD_SIZE;
    const y = Math.random() * WORLD_SIZE;
    return {
      id,
      name: `AI_${Math.floor(Math.random() * 9999)}`,
      segments: createSnakeSegments(x, y, INITIAL_LENGTH),
      angle: Math.random() * Math.PI * 2,
      speed: INITIAL_SPEED,
      length: INITIAL_LENGTH,
      color: getRandomColor(),
      isDead: false,
      score: Math.floor(Math.random() * 100)
    };
  }, []);

  const dropFoodOnDeath = (snake: Snake) => {
    snake.segments.forEach((seg, i) => {
      if (i % 3 === 0) {
        // Clamp food to be slightly inside the world bounds
        const fx = Math.max(15, Math.min(WORLD_SIZE - 15, seg.x + (Math.random() - 0.5) * 30));
        const fy = Math.max(15, Math.min(WORLD_SIZE - 15, seg.y + (Math.random() - 0.5) * 30));
        
        foodsRef.current.push({
          id: `drop-${Math.random()}-${Date.now()}`,
          x: fx,
          y: fy,
          size: 6 + Math.random() * 3,
          color: snake.color
        });
      }
    });
  };

  const init = useCallback(() => {
    spawnPlayer();
    foodsRef.current = Array.from({ length: FOOD_COUNT }).map((_, i) => ({
      id: `food-${i}`,
      x: Math.random() * WORLD_SIZE,
      y: Math.random() * WORLD_SIZE,
      size: 3 + Math.random() * 4,
      color: getRandomColor()
    }));
    botsRef.current = Array.from({ length: MIN_SNAKES - 1 }).map((_, i) => createBot(`bot-${i}`));
  }, [spawnPlayer, createBot]);

  const updateSnakePhysics = (s: Snake, targetAngle: number, turnSpeed: number) => {
    s.angle = lerpAngle(s.angle, targetAngle, turnSpeed);
    const head = { ...s.segments[0] };
    head.x += Math.cos(s.angle) * s.speed;
    head.y += Math.sin(s.angle) * s.speed;

    const newSegments = [head];
    let prev = head;
    for (let i = 1; i < s.segments.length; i++) {
        const seg = s.segments[i];
        const dist = getDistance(prev, seg);
        if (dist > SEGMENT_DISTANCE) {
            const angle = Math.atan2(prev.y - seg.y, prev.x - seg.x);
            newSegments.push({
                x: prev.x - Math.cos(angle) * SEGMENT_DISTANCE,
                y: prev.y - Math.sin(angle) * SEGMENT_DISTANCE
            });
        } else {
            newSegments.push(seg);
        }
        prev = newSegments[i];
    }
    s.segments = newSegments;

    // Growth check
    const targetLen = INITIAL_LENGTH + Math.floor(s.score / 10);
    while(s.segments.length < targetLen) {
        s.segments.push({ ...s.segments[s.segments.length - 1] });
    }
  };

  const update = useCallback(() => {
    const player = playerRef.current;

    // 1. Population Logic
    const currentBotCount = botsRef.current.length;
    const totalSnakes = currentBotCount + 1;

    if (totalSnakes < MIN_SNAKES) {
      botsRef.current.push(createBot(`bot-${Date.now()}`));
    }

    if (totalSnakes > MAX_SNAKES) {
      let lowestIdx = -1;
      let minScore = Infinity;
      botsRef.current.forEach((b, idx) => {
        if (b.score < minScore) {
          minScore = b.score;
          lowestIdx = idx;
        }
      });
      if (lowestIdx !== -1) botsRef.current.splice(lowestIdx, 1);
    }

    // 2. Player Update
    if (!player.isDead) {
      player.speed = isBoostingRef.current && player.score > 20 ? BOOST_SPEED : INITIAL_SPEED;
      if (isBoostingRef.current && player.score > 20) player.score -= 0.1;
      
      const targetAngle = Math.atan2(
        mouseRef.current.y - (canvasRef.current!.height / 2),
        mouseRef.current.x - (canvasRef.current!.width / 2)
      );
      updateSnakePhysics(player, targetAngle, TURN_SPEED);

      const pHead = player.segments[0];
      if (pHead.x < 0 || pHead.x > WORLD_SIZE || pHead.y < 0 || pHead.y > WORLD_SIZE) {
        dropFoodOnDeath(player);
        spawnPlayer();
      }
    }

    // 3. AI Update
    botsRef.current.forEach(bot => {
      const bHead = bot.segments[0];
      let targetAngle = bot.angle;

      // PRIORITY 1: AVOIDANCE
      let threatDetected = false;
      const others = [player, ...botsRef.current.filter(b => b.id !== bot.id)];
      for (const other of others) {
        if (other.isDead) continue;
        for (const seg of other.segments) {
          if (getDistance(bHead, seg) < AI_AVOIDANCE_RADIUS) {
            const angleToThreat = Math.atan2(seg.y - bHead.y, seg.x - bHead.x);
            targetAngle = angleToThreat + Math.PI; // Steer directly away
            threatDetected = true;
            break;
          }
        }
        if (threatDetected) break;
      }

      // PRIORITY 2: FOOD
      if (!threatDetected) {
        let bestFood = null;
        let minDist = AI_FOOD_DETECTION_RADIUS;
        foodsRef.current.forEach(f => {
          const d = getDistance(bHead, f);
          if (d < minDist) {
            minDist = d;
            bestFood = f;
          }
        });
        if (bestFood) {
          targetAngle = Math.atan2(bestFood.y - bHead.y, bestFood.x - bHead.x);
        } else if (Math.random() < 0.01) {
          targetAngle += (Math.random() - 0.5) * 2; // Wander
        }
      }

      updateSnakePhysics(bot, targetAngle, AI_TURN_SPEED);

      if (bHead.x < 0 || bHead.x > WORLD_SIZE || bHead.y < 0 || bHead.y > WORLD_SIZE) {
        dropFoodOnDeath(bot); // Added food drop on wall collision for bots
        bot.isDead = true;
      }
    });

    // 4. Global Collision & Consumption
    const all = [player, ...botsRef.current];
    all.forEach(s1 => {
      if (s1.isDead) return;
      const head = s1.segments[0];

      // Eating Food
      foodsRef.current = foodsRef.current.filter(f => {
        if (getDistance(head, f) < 25 + f.size) {
          s1.score += f.size;
          if (s1.id === 'player') setScore(Math.floor(s1.score));
          return false;
        }
        return true;
      });

      // Body Collision
      all.forEach(s2 => {
        if (s1.id === s2.id) return;
        s2.segments.forEach((seg, idx) => {
          const buffer = idx === 0 ? 30 : 20;
          if (getDistance(head, seg) < buffer) {
            s1.isDead = true;
            dropFoodOnDeath(s1);
          }
        });
      });
    });

    // Respawn Player or Remove dead bots
    if (player.isDead) spawnPlayer();
    botsRef.current = botsRef.current.filter(b => !b.isDead);

    // Maintain food
    while (foodsRef.current.length < FOOD_COUNT) {
      foodsRef.current.push({
        id: `food-${Math.random()}`,
        x: Math.random() * WORLD_SIZE,
        y: Math.random() * WORLD_SIZE,
        size: 3 + Math.random() * 4,
        color: getRandomColor()
      });
    }

    // Leaderboard
    if (Math.random() < 0.05) {
      const board = [player, ...botsRef.current]
        .map(s => ({ name: s.name, score: Math.floor(s.score), isPlayer: s.id === 'player' }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
      setLeaderboard(board);
    }

    cameraRef.current.x = player.segments[0].x;
    cameraRef.current.y = player.segments[0].y;
  }, [createBot, spawnPlayer]);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const canvas = canvasRef.current!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const camX = cameraRef.current.x;
    const camY = cameraRef.current.y;

    const zoom = Math.max(0.4, 1 - (playerRef.current.score / 10000));
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // Background Grid
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    for (let x = 0; x <= WORLD_SIZE; x += 100) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_SIZE); ctx.stroke();
    }
    for (let y = 0; y <= WORLD_SIZE; y += 100) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_SIZE, y); ctx.stroke();
    }
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 20;
    ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);

    // Food
    foodsRef.current.forEach(f => {
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 8; ctx.shadowColor = f.color; ctx.fill(); ctx.shadowBlur = 0;
    });

    // Snakes
    const renderSnake = (s: Snake) => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 28;
      ctx.shadowBlur = 20;
      ctx.shadowColor = s.color;
      
      ctx.beginPath();
      s.segments.forEach((seg, i) => {
        if (i === 0) ctx.moveTo(seg.x, seg.y);
        else ctx.lineTo(seg.x, seg.y);
      });
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Labels
      const head = s.segments[0];
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(`${s.name} [${Math.floor(s.score)}]`, head.x, head.y - 40);
    };

    botsRef.current.forEach(renderSnake);
    renderSnake(playerRef.current);

    ctx.restore();

    // Draw Mini Map
    const mapSize = 160;
    const padding = 20;
    const mapX = canvas.width - mapSize - padding;
    const mapY = canvas.height - mapSize - padding;

    ctx.save();
    ctx.translate(mapX, mapY);
    
    // Map background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.strokeStyle = '#3b82f6'; // Bright blue neon border
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(59, 130, 246, 0.5)';
    
    ctx.beginPath();
    ctx.roundRect(0, 0, mapSize, mapSize, 12);
    ctx.fill();
    ctx.stroke();
    
    ctx.shadowBlur = 0; // Reset shadow for interior elements

    const scale = mapSize / WORLD_SIZE;

    // Draw World Boundary inside mini-map (optional visual guide)
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.2)'; // Faint red for world border representation
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, mapSize, mapSize);

    // Draw Bots on Map
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    botsRef.current.forEach(bot => {
      const head = bot.segments[0];
      ctx.beginPath();
      ctx.arc(head.x * scale, head.y * scale, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw Player on Map
    const pHead = playerRef.current.segments[0];
    if (pHead) {
      ctx.fillStyle = '#3b82f6';
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#3b82f6';
      ctx.beginPath();
      ctx.arc(pHead.x * scale, pHead.y * scale, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();

  }, []);

  const loop = useCallback(() => {
    update();
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) draw(ctx);
    requestRef.current = requestAnimationFrame(loop);
  }, [update, draw]);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    const handleMouseMove = (e: MouseEvent) => { mouseRef.current = { x: e.clientX, y: e.clientY }; };
    const handleMouseDown = () => { isBoostingRef.current = true; };
    const handleMouseUp = () => { isBoostingRef.current = false; };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    init();
    requestRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [init, loop]);

  return (
    <div className="relative w-full h-full bg-black">
      <canvas ref={canvasRef} className="absolute inset-0 z-0" />
      
      {respawnFlash && (
        <div className="absolute inset-0 z-50 pointer-events-none bg-red-500/10 animate-pulse" />
      )}

      <div className="absolute top-6 left-6 z-10 pointer-events-none">
        <div className="bg-neutral-900/60 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 text-white shadow-2xl">
          <div className="text-[10px] uppercase tracking-[0.3em] text-blue-400 mb-1 font-black">Growth Progress</div>
          <div className="text-5xl font-black text-white tabular-nums">{score}</div>
        </div>
      </div>

      <div className="absolute top-6 right-6 z-10 pointer-events-none w-64">
        <div className="bg-neutral-900/60 backdrop-blur-2xl border border-white/10 rounded-2xl p-5 text-white shadow-2xl">
          <div className="text-[10px] uppercase tracking-[0.3em] text-white/40 mb-5 text-center font-black">Evolution Ranking</div>
          <div className="space-y-3">
            {leaderboard.map((entry, i) => (
              <div key={i} className={`flex justify-between items-center transition-all ${entry.isPlayer ? 'bg-blue-600/30 scale-105 -mx-2 px-3 py-2 rounded-xl border border-blue-500/40 ring-4 ring-blue-500/10' : ''}`}>
                <div className="flex items-center gap-3 truncate">
                  <span className={`text-xs font-black ${i < 3 ? 'text-yellow-400' : 'text-white/20'}`}>{i + 1}</span>
                  <span className={`text-sm truncate font-bold ${entry.isPlayer ? 'text-white' : 'text-white/60'}`}>{entry.name}</span>
                </div>
                <span className={`text-xs font-black ${entry.isPlayer ? 'text-blue-300' : 'text-white/30'}`}>{entry.score}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center flex flex-col items-center gap-2">
         <div className="bg-neutral-900/40 backdrop-blur-md px-5 py-2 rounded-full border border-white/5 text-[10px] text-white/50 uppercase tracking-[0.2em] font-black">
          {botsRef.current.length + 1} Agents Synchronized • Auto-Respawn Active
        </div>
      </div>
    </div>
  );
};

export default GameEngine;
