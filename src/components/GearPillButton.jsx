import React from 'react';

export const SETUP_COLORS = ['#D9F95B', '#38BDF8', '#FB7185', '#FBBF24', '#C084FC'];

export const getMatchingSetupsForGear = (scenarios = [], fallbackTransmission, gearNum) => {
  const matches = [];
  scenarios.forEach((rawSetup, sIndex) => {
    const cfg = rawSetup?.config || rawSetup;
    const trans = cfg?.transmission || fallbackTransmission;
    if ((trans?.gears?.length || 0) >= gearNum) {
      matches.push({
        color: SETUP_COLORS[sIndex % SETUP_COLORS.length],
        label: rawSetup?.title || `Setup ${String.fromCharCode(65 + sIndex)}`,
      });
    }
  });
  return matches.length > 0
    ? matches
    : [{ color: SETUP_COLORS[0], label: 'Setup A' }];
};

const formatOrdinal = (n) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

const GearPillButton = ({ gearNum, isSelected, matchingSetups = [], onClick }) => {
  const setups =
    matchingSetups.length > 0
      ? matchingSetups
      : [{ color: SETUP_COLORS[0], label: 'Setup A' }];
  const k = setups.length;
  const r = 13.75;
  const C = 2 * Math.PI * r;
  const strokeWidth = isSelected ? 2.7 : 1.85;
  const strokeOpacity = isSelected ? 1 : 0.68;
  const segLen = C / k;
  const gap = 3.6;
  const arcLen = Math.max(1.5, segLen - gap);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      data-gear-pill={gearNum}
      title={`${formatOrdinal(gearNum)} gear (${setups.map((m) => m.label).join(', ')})`}
      className="relative w-8 h-8 inline-flex items-center justify-center rounded-full focus:outline-none transition-transform active:scale-95"
    >
      <svg
        viewBox="0 0 32 32"
        className={`absolute inset-0 w-full h-full ${
          isSelected ? 'drop-shadow-[0_0_6px_rgba(255,255,255,0.2)]' : ''
        }`}
        aria-hidden="true"
      >
        <circle
          cx="16"
          cy="16"
          r="11.6"
          fill={isSelected ? 'rgba(255, 255, 255, 0.24)' : 'rgba(7, 8, 12, 0.78)'}
        />
        {k === 1 ? (
          <circle
            cx="16"
            cy="16"
            r={r}
            fill="none"
            stroke={setups[0].color}
            strokeWidth={strokeWidth}
            strokeOpacity={strokeOpacity}
            data-ring-segments="1"
          />
        ) : (
          <g transform="rotate(-90 16 16)" data-ring-segments={k}>
            {setups.map((m, idx) => (
              <circle
                key={`${m.label}-${idx}`}
                cx="16"
                cy="16"
                r={r}
                fill="none"
                stroke={m.color}
                strokeWidth={strokeWidth}
                strokeOpacity={strokeOpacity}
                strokeLinecap="round"
                strokeDasharray={`${arcLen.toFixed(2)} ${(C - arcLen).toFixed(2)}`}
                strokeDashoffset={(-idx * segLen).toFixed(2)}
              />
            ))}
          </g>
        )}
      </svg>
      <span
        className={`relative z-10 text-xs tabular-nums ${
          isSelected ? 'font-extrabold text-white' : 'font-medium text-slate-400'
        }`}
      >
        {gearNum}
      </span>
    </button>
  );
};

export default GearPillButton;
