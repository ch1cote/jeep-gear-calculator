import React from 'react';

export const SETUP_COLORS = ['#D9F95B', '#38BDF8', '#FB7185', '#FBBF24', '#C084FC'];

export default function ScenarioBar({
  scenarios = [],
  activeIndex = 0,
  onSelect,
  onAdd,
  onRemove,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {scenarios.map((_, index) => {
        const isActive = index === activeIndex;
        const dotColor = SETUP_COLORS[index % SETUP_COLORS.length];
        const label = `Setup ${String.fromCharCode(65 + index)}`;

        return (
          <div
            key={index}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(index)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(index);
              }
            }}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full cursor-pointer text-xs transition-colors select-none ${
              isActive
                ? 'bg-[#D9F95B] text-[#0B0D12] font-semibold shadow-sm'
                : 'bg-white/10 text-slate-200 hover:bg-white/15 font-medium'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: isActive ? '#0B0D12' : dotColor }}
            />
            <span>{label}</span>
            {scenarios.length > 1 && (
              <button
                type="button"
                aria-label={`Remove ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(index);
                }}
                className={`ml-0.5 w-4 h-4 inline-flex items-center justify-center rounded-full text-xs leading-none transition-colors ${
                  isActive
                    ? 'text-[#0B0D12]/70 hover:bg-[#0B0D12]/15 hover:text-[#0B0D12]'
                    : 'text-slate-400 hover:bg-white/15 hover:text-rose-300'
                }`}
              >
                ×
              </button>
            )}
          </div>
        );
      })}
      {scenarios.length < SETUP_COLORS.length && (
        <button
          type="button"
          onClick={onAdd}
          className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/20 border border-white/10 rounded-full transition-colors"
        >
          + Compare
        </button>
      )}
    </div>
  );
}
