'use client';

import React from 'react';

export interface KundliHouseCell {
  houseNumber: number; // 1..12
  rashiId: number; // 1..12
  rashiName?: string;
  planets: string[];
}

export interface NorthIndianKundliSvgProps {
  houses: KundliHouseCell[];
  title?: string;
  subtitle?: string;
  size?: number;
}

const HOUSE_POSITIONS: Record<number, { x: number; y: number; rashiX: number; rashiY: number }> = {
  1:  { x: 200, y: 92,  rashiX: 200, rashiY: 162 },
  2:  { x: 100, y: 40,  rashiX: 100, rashiY: 76 },
  3:  { x: 40,  y: 104, rashiX: 82,  rashiY: 100 },
  4:  { x: 100, y: 196, rashiX: 162, rashiY: 200 },
  5:  { x: 40,  y: 300, rashiX: 82,  rashiY: 300 },
  6:  { x: 100, y: 360, rashiX: 100, rashiY: 324 },
  7:  { x: 200, y: 306, rashiX: 200, rashiY: 238 },
  8:  { x: 300, y: 360, rashiX: 300, rashiY: 324 },
  9:  { x: 360, y: 300, rashiX: 318, rashiY: 300 },
  10: { x: 300, y: 196, rashiX: 238, rashiY: 200 },
  11: { x: 360, y: 104, rashiX: 318, rashiY: 100 },
  12: { x: 300, y: 40,  rashiX: 300, rashiY: 76 },
};

const PLANET_ABBR: Record<string, string> = {
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
  Lagna: 'Asc',
};

export function NorthIndianKundliSvg({
  houses,
  title = 'Lagna Kundli (D1)',
  subtitle,
  size = 380,
}: NorthIndianKundliSvgProps) {
  const byHouse = new Map<number, KundliHouseCell>();
  for (const h of houses) {
    byHouse.set(h.houseNumber, h);
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {title && (
        <div className="text-center">
          <div
            className="text-sm font-semibold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            {title}
          </div>
          {subtitle && (
            <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              {subtitle}
            </div>
          )}
        </div>
      )}

      <svg
        viewBox="0 0 400 400"
        width={size}
        height={size}
        role="img"
        aria-label={title}
        style={{
          maxWidth: '100%',
          height: 'auto',
          background: 'var(--color-surface-1)',
          borderRadius: 'var(--primitive-borderRadius-md, 12px)',
          border: '1.5px solid var(--color-border-strong)',
        }}
      >
        {/* Outer frame */}
        <rect
          x="10"
          y="10"
          width="380"
          height="380"
          fill="none"
          stroke="var(--color-brand-primary)"
          strokeWidth="2"
        />
        {/* Diagonals */}
        <line x1="10" y1="10" x2="390" y2="390" stroke="var(--color-border-strong)" strokeWidth="1.25" />
        <line x1="390" y1="10" x2="10" y2="390" stroke="var(--color-border-strong)" strokeWidth="1.25" />
        {/* Inner diamond */}
        <polygon
          points="200,10 390,200 200,390 10,200"
          fill="none"
          stroke="var(--color-brand-primary)"
          strokeWidth="1.5"
        />

        {Array.from({ length: 12 }, (_, idx) => idx + 1).map((houseNo) => {
          const cell = byHouse.get(houseNo);
          const pos = HOUSE_POSITIONS[houseNo];
          const abbrs = (cell?.planets ?? []).map((p) => PLANET_ABBR[p] ?? p.slice(0, 2));
          const lines: string[] = [];
          for (let i = 0; i < abbrs.length; i += 2) {
            lines.push(abbrs.slice(i, i + 2).join(' '));
          }

          return (
            <g key={houseNo}>
              <text
                x={pos.rashiX}
                y={pos.rashiY}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="11"
                fontWeight="700"
                fill="var(--color-brand-primary)"
              >
                {cell?.rashiId ?? houseNo}
              </text>
              {lines.length > 0 && (
                <text
                  x={pos.x}
                  y={lines.length > 1 ? pos.y - (lines.length - 1) * 6 : pos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="var(--color-text-primary)"
                >
                  {lines.map((line, lineIdx) => (
                    <tspan key={lineIdx} x={pos.x} dy={lineIdx === 0 ? 0 : '1.15em'}>
                      {line}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
