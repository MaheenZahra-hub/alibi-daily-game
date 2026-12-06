import React from 'react';
import { RoomProp } from '../../shared/types';

interface RoomBoardProps {
  propsList: RoomProp[];
  selectedIds: string[];
  tamperedIds: string[];
  revealTampered: boolean;
  inspectedId?: string | null;
  disabled?: boolean;
  onToggleProp: (id: string) => void;
  onInspectProp?: (prop: RoomProp) => void;
}

function getResolvedBox(prop: RoomProp) {
  const key = `${prop.id} ${prop.label}`.toLowerCase();
  let x = Math.max(24, Math.min(580, prop.x));
  let y = Math.max(28, Math.min(295, prop.y));
  const w = Math.max(36, Math.min(150, prop.width));
  const h = Math.max(28, Math.min(120, prop.height));

  // Place Ceiling Spotlight cleanly in open corkboard space above Gala Banner
  if (key.includes('spotlight')) {
    x = 225;
    y = 26;
  }

  // Place Security Cam cleanly in upper-right so its label never touches the camera body
  if (key.includes('cam')) {
    x = 515;
    y = 34;
  }

  return { x, y, w, h };
}

function CasePropGraphic({
  prop,
  x,
  y,
  w,
  h,
  isAltered,
  outlineColor,
}: {
  prop: RoomProp;
  x: number;
  y: number;
  w: number;
  h: number;
  isAltered: boolean;
  outlineColor: string;
}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const key = `${prop.id} ${prop.label}`.toLowerCase();
  const fill = isAltered ? prop.tamperedColor : prop.normalColor;

  // 1. Tall Window
  if (key.includes('window')) {
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx="4" fill="#d6c7a8" stroke={outlineColor} strokeWidth="2.2" />
        <rect
          x={x + 5}
          y={y + 5}
          width={w - 10}
          height={h - 10}
          rx="2"
          fill={isAltered ? '#334155' : '#0f172a'}
          stroke="#14110f"
          strokeWidth="1.4"
        />
        <circle cx={x + w * 0.68} cy={y + h * 0.3} r="5.5" fill="#fef08a" opacity="0.9" />
        <line x1={cx} y1={y + 5} x2={cx} y2={y + h - 5} stroke="#fef3c7" strokeWidth="2" />
        <line x1={x + 5} y1={cy} x2={x + w - 5} y2={cy} stroke="#fef3c7" strokeWidth="2" />
      </g>
    );
  }

  // 2. Wall Clock
  if (key.includes('clock')) {
    const r = Math.min(w, h) * 0.44;
    const minAngle = isAltered ? -2.2 : 0.7;
    return (
      <g>
        <circle cx={cx} cy={cy} r={r + 2.5} fill="#fef3c7" stroke={outlineColor} strokeWidth="2.4" />
        <circle cx={cx} cy={cy} r={r - 3.5} fill="#fffbeb" stroke="#14110f" strokeWidth="1.3" />
        <line x1={cx} y1={cy} x2={cx} y2={cy - r * 0.52} stroke="#14110f" strokeWidth="2.2" strokeLinecap="round" />
        <line
          x1={cx}
          y1={cy}
          x2={cx + Math.cos(minAngle) * r * 0.68}
          y2={cy + Math.sin(minAngle) * r * 0.68}
          stroke={isAltered ? '#dc2626' : '#14110f'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="2.4" fill="#dc2626" />
      </g>
    );
  }

  // 3. Oil Portrait
  if (key.includes('portrait') || key.includes('painting')) {
    return (
      <g transform={isAltered ? `rotate(5 ${cx} ${cy})` : undefined}>
        <rect x={x} y={y} width={w} height={h} rx="4" fill="#78350f" stroke={outlineColor} strokeWidth="2.4" />
        <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} fill="#fde68a" stroke="#14110f" strokeWidth="1.2" />
        <rect x={x + 8} y={y + 8} width={w - 16} height={(h - 16) * 0.55} fill="#7dd3fc" opacity="0.75" />
        <path d={`M ${x + 8},${y + h - 8} L ${cx},${y + h * 0.48} L ${x + w - 8},${y + h - 8} Z`} fill="#166534" />
        <circle cx={cx + w * 0.22} cy={y + 15} r="4.5" fill="#fde047" />
      </g>
    );
  }

  // 4. Brass Lamp & Ceiling Spotlight
  if (key.includes('lamp') || key.includes('spotlight')) {
    const tilt = isAltered ? -16 : 0;
    return (
      <g transform={`rotate(${tilt} ${cx} ${cy})`}>
        {!key.includes('spotlight') && (
          <>
            <rect x={cx - 9} y={y + h - 5} width="18" height="5" rx="2" fill="#92400e" stroke={outlineColor} strokeWidth="1.8" />
            <line x1={cx} y1={y + h * 0.45} x2={cx} y2={y + h - 5} stroke="#d97706" strokeWidth="2.8" />
          </>
        )}
        <polygon
          points={`${cx - 8},${y + 3} ${cx + 8},${y + 3} ${cx + w * 0.44},${y + h * 0.52} ${
            cx - w * 0.44
          },${y + h * 0.52}`}
          fill={fill}
          stroke={outlineColor}
          strokeWidth="2.2"
        />
        <polygon
          points={`${cx - 10},${y + h * 0.52} ${cx + 10},${y + h * 0.52} ${cx + 18},${y + h + 8} ${
            cx - 18
          },${y + h + 8}`}
          fill="#fef08a"
          opacity={isAltered ? '0.16' : '0.32'}
        />
      </g>
    );
  }

  // 5. Espresso Cup
  if (key.includes('cup') || key.includes('espresso')) {
    return (
      <g>
        <ellipse cx={cx} cy={y + h - 2} rx={w * 0.44} ry="3.2" fill="#e7e5e4" stroke={outlineColor} strokeWidth="1.5" />
        <rect x={x + 5} y={y + 5} width={w * 0.64} height={h - 8} rx="3" fill={fill} stroke={outlineColor} strokeWidth="2" />
        <path
          d={`M ${x + w * 0.69} ${y + 8} Q ${x + w + 5} ${cy} ${x + w * 0.69} ${y + h - 9}`}
          fill="none"
          stroke={outlineColor}
          strokeWidth="2.2"
        />
        <path d={`M ${cx - 4},${y + 2} Q ${cx - 7},${y - 4} ${cx - 3},${y - 8}`} fill="none" stroke="#fef3c7" strokeWidth="1.5" opacity="0.7" />
      </g>
    );
  }

  // 6. Oak Bookshelf
  if (key.includes('bookshelf') || key.includes('shelf')) {
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx="3" fill="#5c2d16" stroke={outlineColor} strokeWidth="2.2" />
        {[0.32, 0.64, 0.92].map((pos, idx) => (
          <g key={idx}>
            <line x1={x + 3} y1={y + h * pos} x2={x + w - 3} y2={y + h * pos} stroke="#14110f" strokeWidth="2" />
            <rect x={x + 6} y={y + h * pos - 10} width="6" height="10" fill="#dc2626" stroke="#14110f" strokeWidth="1" />
            <rect x={x + 14} y={y + h * pos - 12} width="6" height="12" fill="#eab308" stroke="#14110f" strokeWidth="1" />
            <rect x={x + 22} y={y + h * pos - 9} width="7" height="9" fill="#2563eb" stroke="#14110f" strokeWidth="1" />
          </g>
        ))}
      </g>
    );
  }

  // 7. Floor Safe
  if (key.includes('safe')) {
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx="4" fill={fill} stroke={outlineColor} strokeWidth="2.2" />
        <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} rx="2" fill="none" stroke="#e2e8f0" strokeWidth="1.3" />
        <circle cx={cx} cy={cy} r="7.5" fill="#1e293b" stroke="#f8fafc" strokeWidth="1.8" />
        <line x1={cx} y1={cy} x2={cx + 4} y2={cy - 3} stroke="#facc15" strokeWidth="2" />
      </g>
    );
  }

  // 8. Persian Rug
  if (key.includes('rug')) {
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx="5" fill={fill} stroke={outlineColor} strokeWidth="2.2" />
        <rect x={x + 6} y={y + 5} width={w - 12} height={h - 10} rx="3" fill="none" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="4 2" />
        <ellipse cx={cx} cy={cy} rx={w * 0.22} ry={h * 0.24} fill="#f59e0b" opacity="0.45" />
      </g>
    );
  }

  // 9. Potted Fern
  if (key.includes('fern') || key.includes('plant')) {
    return (
      <g>
        <polygon
          points={`${x + 8},${y + h * 0.55} ${x + w - 8},${y + h * 0.55} ${x + w - 11},${y + h} ${x + 11},${y + h}`}
          fill="#c2410c"
          stroke={outlineColor}
          strokeWidth="2"
        />
        <ellipse cx={cx - 8} cy={y + 12} rx="8.5" ry="4" transform={`rotate(-25 ${cx - 8} ${y + 12})`} fill={fill} stroke={outlineColor} strokeWidth="1.4" />
        <ellipse cx={cx + 8} cy={y + 12} rx="8.5" ry="4" transform={`rotate(25 ${cx + 8} ${y + 12})`} fill={fill} stroke={outlineColor} strokeWidth="1.4" />
        <ellipse cx={cx} cy={y + 9} rx="4.5" ry="8.5" fill={fill} stroke={outlineColor} strokeWidth="1.4" />
      </g>
    );
  }

  // 10. Velvet Curtain
  if (key.includes('curtain')) {
    return (
      <g transform={isAltered ? 'translate(7, 0)' : undefined}>
        <rect x={x - 2} y={y - 3} width={w + 4} height="5" rx="2" fill="#d97706" stroke={outlineColor} strokeWidth="1.8" />
        <path
          d={`M ${x},${y + 2} Q ${x + w * 0.22},${y + h * 0.5} ${x},${y + h} L ${x + w},${y + h} Q ${
            x + w * 0.78
          },${y + h * 0.5} ${x + w},${y + 2} Z`}
          fill={fill}
          stroke={outlineColor}
          strokeWidth="2.2"
        />
        <circle cx={x + w * 0.7} cy={y + h * 0.62} r="3.8" fill="#facc15" stroke={outlineColor} strokeWidth="1.4" />
      </g>
    );
  }

  // 11. Gala Banner
  if (key.includes('banner')) {
    return (
      <g transform={isAltered ? `rotate(-2 ${cx} ${cy})` : undefined}>
        <polygon
          points={`${x + 8},${y + 4} ${x - 8},${y + h * 0.5} ${x + 8},${y + h - 4}`}
          fill="#991b1b"
          stroke={outlineColor}
          strokeWidth="2"
        />
        <polygon
          points={`${x + w - 8},${y + 4} ${x + w + 8},${y + h * 0.5} ${x + w - 8},${y + h - 4}`}
          fill="#991b1b"
          stroke={outlineColor}
          strokeWidth="2"
        />
        <rect x={x} y={y} width={w} height={h} rx="6" fill={fill} stroke={outlineColor} strokeWidth="2.2" />
        <rect x={x + 5} y={y + 4} width={w - 10} height={h - 8} rx="4" fill="none" stroke="#fde047" strokeWidth="1.4" />
        <circle cx={cx} cy={cy} r="7" fill="#facc15" stroke={outlineColor} strokeWidth="1.5" />
        <line x1={x + 16} y1={cy} x2={cx - 11} y2={cy} stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
        <line x1={cx + 11} y1={cy} x2={x + w - 16} y2={cy} stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    );
  }

  // 12. Wall Vent
  if (key.includes('vent')) {
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx="5" fill="#334155" stroke={outlineColor} strokeWidth="2.2" />
        {[0.3, 0.52, 0.74].map((ratio, idx) => (
          <line
            key={idx}
            x1={x + 8}
            y1={y + h * ratio}
            x2={x + w - 8}
            y2={y + h * ratio}
            stroke={isAltered ? '#fbbf24' : '#cbd5e1'}
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}
      </g>
    );
  }

  // 13. Security Cam
  if (key.includes('cam')) {
    return (
      <g transform={isAltered ? `rotate(-15 ${cx} ${cy})` : undefined}>
        <line x1={x + w - 4} y1={y + 8} x2={cx + 5} y2={cy} stroke="#94a3b8" strokeWidth="2.6" />
        <rect x={x + 3} y={y + 5} width={w - 10} height={h - 11} rx="4" fill={fill} stroke={outlineColor} strokeWidth="2.2" />
        <circle cx={x + 11} cy={cy - 1} r="4" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.4" />
        <circle cx={x + w - 12} cy={y + 10} r="2.3" fill={isAltered ? '#ef4444' : '#22c55e'} />
      </g>
    );
  }

  // 14. Refreshment Table & Desk
  if (key.includes('table') || key.includes('desk')) {
    return (
      <g>
        <rect x={x + 8} y={y + h - 7} width="5" height="7" fill="#29150a" stroke={outlineColor} strokeWidth="1.5" />
        <rect x={x + w - 13} y={y + h - 7} width="5" height="7" fill="#29150a" stroke={outlineColor} strokeWidth="1.5" />
        <rect x={x} y={y + 4} width={w} height={h - 10} rx="5" fill={fill} stroke={outlineColor} strokeWidth="2.2" />
        <path
          d={`M ${x + 14},${y + 4} L ${x + 23},${y + 4} L ${x + 23},${y + h - 12} L ${x + 18.5},${y + h - 15} L ${x + 14},${y + h - 12} Z`}
          fill="#fef3c7"
          stroke={outlineColor}
          strokeWidth="1.3"
        />
      </g>
    );
  }

  // 15. Glass Pedestal
  if (key.includes('pedestal')) {
    return (
      <g>
        <rect x={cx - 15} y={y + h - 8} width="30" height="8" rx="2" fill="#1e293b" stroke={outlineColor} strokeWidth="1.8" />
        <rect x={cx - 7} y={y + h * 0.46} width="14" height={h * 0.46 - 7} fill="#94a3b8" stroke={outlineColor} strokeWidth="1.6" />
        <rect x={x + 6} y={y + 2} width={w - 12} height={h * 0.45} rx="4" fill={fill} fillOpacity="0.85" stroke={outlineColor} strokeWidth="2.2" />
        {!isAltered && (
          <polygon points={`${cx - 6},${y + 19} ${cx + 6},${y + 19} ${cx},${y + 8}`} fill="#facc15" stroke={outlineColor} strokeWidth="1.3" />
        )}
      </g>
    );
  }

  // 16. Banquet Chair
  if (key.includes('chair')) {
    return (
      <g transform={isAltered ? `translate(8, 2) rotate(6 ${cx} ${cy})` : undefined}>
        <rect x={x + 8} y={y + 2} width={w - 16} height={h * 0.44} rx="5" fill={fill} stroke={outlineColor} strokeWidth="2.2" />
        <rect x={x + 4} y={y + h * 0.46} width={w - 8} height="9" rx="3" fill="#fef3c7" stroke={outlineColor} strokeWidth="1.8" />
        <line x1={x + 9} y1={y + h * 0.46 + 9} x2={x + 8} y2={y + h} stroke={outlineColor} strokeWidth="2.2" strokeLinecap="round" />
        <line x1={x + w - 9} y1={y + h * 0.46 + 9} x2={x + w - 8} y2={y + h} stroke={outlineColor} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  return (
    <rect x={x} y={y} width={w} height={h} rx="6" fill={fill} stroke={outlineColor} strokeWidth="2.2" />
  );
}

export const RoomBoard: React.FC<RoomBoardProps> = ({
  propsList,
  selectedIds,
  tamperedIds,
  revealTampered,
  inspectedId = null,
  disabled = false,
  onToggleProp,
  onInspectProp,
}) => {
  const validProps = propsList.filter((p) => Boolean(p.label && p.label.trim().length > 0));

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#18100a] border-2 border-[#3b281a] rounded-2xl overflow-hidden shadow-2xl">
      <div className="absolute top-2.5 left-3 z-10 flex items-center gap-2 pointer-events-none">
        <span className="px-2.5 py-0.5 rounded bg-[#fef3c7] text-[#14110f] border border-[#14110f] text-[10px] font-black uppercase tracking-wider shadow">
          Case Board • Tap Evidence
        </span>
        {revealTampered && (
          <span className="px-2.5 py-0.5 rounded bg-[#dc2626] text-white border border-[#14110f] text-[10px] font-black uppercase tracking-wider shadow">
            Tampered Marked
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 640 360"
        className="w-full h-full max-h-full select-none"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern id="corkTexture" width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="16" height="16" fill="#6b4428" />
            <circle cx="3" cy="4" r="1" fill="#52321b" />
            <circle cx="11" cy="9" r="1.2" fill="#805435" />
            <circle cx="7" cy="14" r="0.9" fill="#452915" />
          </pattern>
          <linearGradient id="roomFloor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3c2313" />
            <stop offset="100%" stopColor="#1b0f08" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="640" height="224" fill="url(#corkTexture)" />
        <rect x="8" y="8" width="624" height="210" rx="4" fill="none" stroke="#3b2314" strokeWidth="3.5" />

        <rect x="0" y="222" width="640" height="138" fill="url(#roomFloor)" />
        <line x1="0" y1="222" x2="640" y2="222" stroke="#14110f" strokeWidth="3" />
        <ellipse cx="320" cy="290" rx="215" ry="35" fill="#27160c" stroke="#5c3824" strokeWidth="1.5" opacity="0.7" />

        {validProps.map((prop, index) => {
          const { x, y, w, h } = getResolvedBox(prop);
          const cx = x + w / 2;

          const pickedIdx = selectedIds.indexOf(prop.id);
          const isSelected = pickedIdx !== -1;
          const isInspected = inspectedId === prop.id;
          const isTampered = tamperedIds.includes(prop.id);
          const showAsAltered = revealTampered && isTampered;

          const outlineColor = isSelected
            ? '#0284c7'
            : showAsAltered
            ? '#dc2626'
            : isInspected
            ? '#facc15'
            : '#14110f';

          const labelY = Math.min(346, y + h + 14);

          const handleSelect = () => {
            if (disabled) return;
            onInspectProp?.(prop);
            onToggleProp(prop.id);
          };

          return (
            <g
              key={prop.id}
              onClick={handleSelect}
              className={`transition-opacity duration-200 ${
                disabled ? 'cursor-default' : 'cursor-pointer hover:opacity-95'
              }`}
            >
              <ellipse
                cx={cx}
                cy={y + h + 2}
                rx={Math.max(14, w * 0.36)}
                ry="3.5"
                fill="#090604"
                opacity="0.55"
              />

              <CasePropGraphic
                prop={prop}
                x={x}
                y={y}
                w={w}
                h={h}
                isAltered={showAsAltered}
                outlineColor={outlineColor}
              />

              {isSelected && (
                <rect
                  x={x - 4}
                  y={y - 4}
                  width={w + 8}
                  height={h + 8}
                  rx="6"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                />
              )}

              {isSelected && (
                <g transform={`translate(${x + w - 2}, ${y + 2})`}>
                  <circle r="10" fill="#0284c7" stroke="#fef3c7" strokeWidth="1.8" />
                  <text
                    textAnchor="middle"
                    y="3.5"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="900"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {pickedIdx + 1}
                  </text>
                </g>
              )}

              {showAsAltered && !isSelected && (
                <g transform={`translate(${x + w - 2}, ${y + 2})`}>
                  <circle r="9.5" fill="#dc2626" stroke="#fef3c7" strokeWidth="1.8" />
                  <text
                    textAnchor="middle"
                    y="3.5"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="900"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    !
                  </text>
                </g>
              )}

              <g transform={`translate(${cx}, ${labelY})`}>
                <rect
                  x="-54"
                  y="-8"
                  width="108"
                  height="14.5"
                  rx="4"
                  fill={isSelected ? '#0284c7' : '#fef3c7'}
                  stroke="#14110f"
                  strokeWidth="1.35"
                />
                <text
                  textAnchor="middle"
                  y="2.5"
                  fill={isSelected ? '#ffffff' : '#14110f'}
                  fontSize="8.6"
                  fontWeight="800"
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                >
                  {prop.label.trim() || `Evidence #${index + 1}`}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
};