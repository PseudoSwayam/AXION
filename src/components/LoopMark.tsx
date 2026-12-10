import { LOOPS } from '../data/spec';

/**
 * Signature visual: five measurement loops trace around the target agent node.
 * Geometry is fixed; motion is a travelling dash on a thin stroke.
 */
export function LoopMark({ className = '' }: { className?: string }) {
  const rings = [
    { loop: LOOPS[0], rx: 176, ry: 96, rotate: -8, dash: 3 },
    { loop: LOOPS[1], rx: 152, ry: 82, rotate: 14, dash: 5 },
    { loop: LOOPS[2], rx: 128, ry: 68, rotate: -22, dash: 7 },
    { loop: LOOPS[3], rx: 104, ry: 54, rotate: 26, dash: 11 },
    { loop: LOOPS[4], rx: 80, ry: 40, rotate: -40, dash: 13 },
  ];

  return (
    <div className={`relative ${className}`}>
      <svg
        viewBox="0 0 420 300"
        className="h-auto w-full"
        role="img"
        aria-label="Five loops trace around the target agent: ground truth, measurement, verified improvement, adversary, reversibility."
      >
        <defs>
          <radialGradient id="loop-fade" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FBF8F2" stopOpacity="0" />
            <stop offset="100%" stopColor="#FBF8F2" stopOpacity="0" />
          </radialGradient>
        </defs>

        {rings.map(({ loop, rx, ry, rotate, dash }, i) => (
          <g key={loop.id} transform={`rotate(${rotate} 210 150)`}>
            <ellipse
              cx="210"
              cy="150"
              rx={rx}
              ry={ry}
              fill="none"
              stroke={loop.color}
              strokeOpacity="0.22"
              strokeWidth="1"
            />
            <ellipse
              className="trace-ring"
              cx="210"
              cy="150"
              rx={rx}
              ry={ry}
              fill="none"
              stroke={loop.color}
              strokeOpacity="0.72"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeDasharray={`${34 + i * 6} ${1400}`}
              style={{ animationDelay: `${i * 1.1}s`, animationDuration: `${13 + i * 1.6}s` }}
            />
            <circle r="1.8" fill={loop.color} fillOpacity="0.55">
              <animateMotion
                dur={`${16 + i * 2}s`}
                repeatCount="indefinite"
                begin={`${i * 0.9}s`}
                path={`M ${210 + rx} 150 a ${rx} ${ry} 0 1 0 -${rx * 2} 0 a ${rx} ${ry} 0 1 0 ${rx * 2} 0`}
              />
            </circle>
            <text
              x={210 + rx - 6}
              y={150 - dash}
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
              fontSize="8.5"
              letterSpacing="0.12em"
              fill={loop.color}
              fillOpacity="0.85"
            >
              {loop.name.split('·')[1]?.trim() ?? loop.name}
            </text>
          </g>
        ))}

        <circle cx="210" cy="150" r="30" fill="#FBF8F2" stroke="#E4DACB" strokeWidth="1" />
        <text
          x="210"
          y="146"
          textAnchor="middle"
          fontFamily="Instrument Serif, Georgia, serif"
          fontSize="15"
          fill="#1A1714"
        >
          agent
        </text>
        <text
          x="210"
          y="160"
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          fontSize="7.5"
          letterSpacing="0.1em"
          fill="#8F8578"
        >
          v8
        </text>

        <line x1="240" y1="150" x2="286" y2="150" stroke="#E4DACB" strokeWidth="1" />
        <circle cx="292" cy="150" r="3" fill="#3E6B4F" />
        <text x="300" y="146" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#5C544A">
          verify
        </text>
        <text x="300" y="157" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#8F8578">
          gate
        </text>

        <line x1="180" y1="150" x2="134" y2="150" stroke="#E4DACB" strokeWidth="1" />
        <circle cx="128" cy="150" r="3" fill="#A4432F" />
        <text x="48" y="146" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#5C544A">
          review
        </text>
        <text x="34" y="157" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#8F8578">
          measured
        </text>
      </svg>
    </div>
  );
}
