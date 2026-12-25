import { useEffect, useRef } from 'react';
import {
  LOCATIONS,
  RAILWAY_POINTS,
  ROADS,
  SUEZ_CANAL_POINTS,
  SWEETWATER_CANAL_POINTS,
  WORLD_BOUNDS,
} from '../game/worldData';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  headingDeg: number;
  targetX: number;
  targetZ: number;
  onClick?: () => void;
}

export function Minimap({
  playerX,
  playerZ,
  headingDeg,
  targetX,
  targetZ,
  onClick,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Background desert slate
    ctx.fillStyle = 'rgba(13, 22, 36, 0.9)';
    ctx.fillRect(0, 0, w, h);

    const spanX = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const spanZ = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
    const sx = (x: number) => ((x - WORLD_BOUNDS.minX) / spanX) * (w - 12) + 6;
    const sy = (z: number) => ((z - WORLD_BOUNDS.minZ) / spanZ) * (h - 12) + 6;

    // Suez Canal & Sweetwater Canal
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    SUEZ_CANAL_POINTS.forEach((p, i) => (i === 0 ? ctx.moveTo(sx(p.x), sy(p.z)) : ctx.lineTo(sx(p.x), sy(p.z))));
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    SWEETWATER_CANAL_POINTS.forEach((p, i) => (i === 0 ? ctx.moveTo(sx(p.x), sy(p.z)) : ctx.lineTo(sx(p.x), sy(p.z))));
    ctx.stroke();

    // Railway
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    RAILWAY_POINTS.forEach((p, i) => (i === 0 ? ctx.moveTo(sx(p.x), sy(p.z)) : ctx.lineTo(sx(p.x), sy(p.z))));
    ctx.stroke();
    ctx.restore();

    // Roads
    ctx.strokeStyle = '#64748b';
    ctx.lineCap = 'round';
    for (const r of ROADS) {
      ctx.lineWidth = r.surface === 'highway' ? 2.8 : 1.8;
      ctx.beginPath();
      r.points.forEach((p, i) => (i === 0 ? ctx.moveTo(sx(p.x), sy(p.z)) : ctx.lineTo(sx(p.x), sy(p.z))));
      ctx.stroke();
    }

    // Towns
    for (const loc of LOCATIONS) {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(sx(loc.x), sy(loc.z), loc.type === 'city' ? 2.8 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Direct target guide line
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(sx(playerX), sy(playerZ));
    ctx.lineTo(sx(targetX), sy(targetZ));
    ctx.stroke();
    ctx.restore();

    // Destination marker
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(sx(targetX), sy(targetZ), 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ecfdf5';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Player microbus arrow
    ctx.save();
    ctx.translate(sx(playerX), sy(playerZ));
    ctx.rotate((headingDeg * Math.PI) / 180);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4, 4.5);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [playerX, playerZ, headingDeg, targetX, targetZ]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open Route Map"
      className="pointer-events-auto rounded-xl overflow-hidden cursor-pointer hover:border-amber-400 transition-colors shrink-0"
      style={{ border: '1.5px solid rgba(255,255,255,0.2)' }}
    >
      <canvas ref={canvasRef} width={116} height={92} className="block w-[104px] h-[82px] sm:w-[122px] sm:h-[96px]" />
    </button>
  );
}
