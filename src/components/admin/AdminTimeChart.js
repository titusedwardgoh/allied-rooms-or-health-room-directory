"use client";

import { useId, useMemo, useState } from "react";

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 18, right: 16, bottom: 32, left: 32 };

function niceMax(value) {
  if (value <= 4) return 4;
  if (value <= 8) return 8;
  return Math.ceil(value / 4) * 4;
}

export default function AdminTimeChart({ title, subtitle, series }) {
  const gradientId = useId();
  const [active, setActive] = useState(null);
  const max = niceMax(Math.max(0, ...series.map((point) => point.count)));

  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const lastIndex = Math.max(series.length - 1, 1);

  const points = useMemo(
    () =>
      series.map((point, index) => {
        const x =
          PAD.left +
          (series.length === 1 ? innerW / 2 : (index / lastIndex) * innerW);
        const y = PAD.top + innerH - (point.count / max) * innerH;
        return { ...point, x, y };
      }),
    [series, innerW, innerH, lastIndex, max],
  );

  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`)
    .join(" ");
  const area = points.length
    ? `${line} L${points[points.length - 1].x} ${PAD.top + innerH} L${points[0].x} ${PAD.top + innerH} Z`
    : "";

  const ticks = [0, 1, 2, 3, 4].map((step) => (max / 4) * step);
  const hovered = active == null ? null : points[active];
  const total = series.reduce((sum, point) => sum + point.count, 0);

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
          <p className="mt-1 text-sm text-stone-500">{subtitle}</p>
        </div>
        <p className="text-sm font-semibold tabular-nums text-[#0f4c45]">
          {total}
        </p>
      </div>

      <div className="relative mt-4 w-full">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="block w-full aspect-[640/220]"
          preserveAspectRatio="none"
          role="img"
          aria-label={title}
          onMouseLeave={() => setActive(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f4c45" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0f4c45" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => {
            const y = PAD.top + innerH - (tick / max) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={WIDTH - PAD.right}
                  y1={y}
                  y2={y}
                  stroke="#e7e5e4"
                  strokeWidth="1"
                />
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-stone-400"
                  fontSize="11"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {area ? <path d={area} fill={`url(#${gradientId})`} /> : null}
          {line ? (
            <path
              d={line}
              fill="none"
              stroke="#0f4c45"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}

          {hovered ? (
            <line
              x1={hovered.x}
              x2={hovered.x}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="#0f4c45"
              strokeOpacity="0.2"
              strokeWidth="1.5"
            />
          ) : null}

          {points.map((point, index) => (
            <g key={point.key}>
              <circle
                cx={point.x}
                cy={point.y}
                r={active === index ? 4.5 : 0}
                fill="#0f4c45"
              />
              <rect
                x={point.x - innerW / series.length / 2}
                y={PAD.top}
                width={innerW / series.length}
                height={innerH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setActive(index)}
              />
            </g>
          ))}

          {points.map((point) => {
            if (point.showLabel === false) return null;
            return (
              <text
                key={`${point.key}-label`}
                x={point.x}
                y={HEIGHT - 8}
                textAnchor="middle"
                className="fill-stone-400"
                fontSize="11"
              >
                {point.label}
              </text>
            );
          })}
        </svg>

        {hovered ? (
          <div className="pointer-events-none absolute top-1 right-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs shadow-sm">
            <p className="font-medium text-stone-800">
              {hovered.tooltip || `${hovered.label} ${hovered.year}`}
            </p>
            <p className="tabular-nums text-[#0f4c45]">{hovered.count} added</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
