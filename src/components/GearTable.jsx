import React, { useState } from 'react';
import {
  calcRpm,
  calcSpeedForRpm,
  calculateGearSpeedRange,
  getTransmissionRpmProfile,
} from '../utils/gearMath';
import { getEngineTorqueCurve } from '../data/jeepData';
import useStickyTableHeader from '../hooks/useStickyTableHeader';

const SETUP_COLORS = ['#D9F95B', '#38BDF8', '#FB7185', '#FBBF24', '#C084FC'];
const CRUISE_SPEEDS = [55, 65, 70, 75, 80];

const formatOrdinal = (n) => {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
};

const GearTable = ({ scenarios = [], activeIndex = 0, defaultCruiseMph = 70 }) => {
  const [cruiseMph, setCruiseMph] = useState(defaultCruiseMph);

  const normalized = scenarios
    .map((s, idx) => {
      const cfg = s.config || s;
      if (!cfg || !cfg.transmission) return null;
      return {
        label: s.title || `Setup ${String.fromCharCode(65 + idx)}`,
        color: SETUP_COLORS[idx % SETUP_COLORS.length],
        cfg,
      };
    })
    .filter(Boolean);

  const maxGearCount =
    normalized.length > 0
      ? Math.max(...normalized.map((n) => n.cfg.transmission.gears.length))
      : 0;
  const { wrapperRef, tableRef, theadRef, needsScrollX, isStuck } = useStickyTableHeader([
    normalized.length,
    maxGearCount,
  ]);

  if (normalized.length === 0) return null;

  const baseSetup = normalized[0].cfg;
  const hasMixedTrans = new Set(normalized.map((n) => n.cfg.transmissionId)).size > 1;

  return (
    <div className="space-y-3 pt-1">
      <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-2">
        <span className="text-xs text-slate-300 text-center sm:text-left">
          Usable speed ranges &amp; engine RPM at{' '}
          <strong className="text-white font-semibold tabular-nums">{cruiseMph} MPH</strong>
        </span>
        <div className="inline-flex items-center gap-1 bg-black/25 border border-white/10 p-1 rounded-full">
          {CRUISE_SPEEDS.map((mph) => {
            const isSelected = cruiseMph === mph;
            return (
              <button
                key={mph}
                type="button"
                onClick={() => setCruiseMph(mph)}
                className={`px-2.5 py-1 text-xs rounded-full tabular-nums transition-colors ${
                  isSelected
                    ? 'bg-[#D9F95B] text-[#0B0D12] font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {mph}
              </button>
            );
          })}
          <span className="px-2 text-[11px] font-medium text-slate-400">MPH</span>
        </div>
      </div>

      <div
        ref={wrapperRef}
        className={`${
          needsScrollX ? 'overflow-x-auto' : 'overflow-clip'
        } rounded-xl sm:rounded-2xl border border-white/10 bg-[#0B0D12]/45`}
      >
        <table ref={tableRef} className="w-full text-left border-separate border-spacing-0">
          <thead
            ref={theadRef}
            className={`sticky top-0 z-20 transition-shadow ${
              isStuck ? 'shadow-[0_8px_20px_rgba(0,0,0,0.55)]' : ''
            }`}
          >
            <tr className="text-xs uppercase tracking-wider text-slate-400">
              <th className="sticky top-0 z-20 bg-[#121522] border-b border-white/15 py-3 px-3.5 font-semibold">
                Gear
              </th>
              <th className="sticky top-0 z-20 bg-[#121522] border-b border-white/15 py-3 px-3 font-semibold">
                Ratio
              </th>
              {normalized.map((item, idx) => (
                <th
                  key={idx}
                  className={`sticky top-0 z-20 border-b border-white/15 py-3 px-3.5 font-semibold ${
                    idx === activeIndex
                      ? 'bg-[#1A1E30] text-white'
                      : 'bg-[#121522] text-slate-200'
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.label}</span>
                  </div>
                  <div className="text-[11px] font-normal text-slate-400 normal-case tabular-nums">
                    {item.cfg.axleRatio.toFixed(2)} / {item.cfg.actualTireDiameter}&quot; •{' '}
                    {getEngineTorqueCurve(item.cfg.engineId).shortLabel}
                    {hasMixedTrans ? ` • ${item.cfg.transmission.gears.length}-Spd` : ''}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-sm">
            {Array.from({ length: maxGearCount }, (_, gIdx) => {
              const baseGear = baseSetup.transmission.gears[gIdx] || null;
              const baseProfile = getTransmissionRpmProfile(
                baseSetup.transmissionId,
                baseSetup.engineId
              );
              const baseRpm = baseGear
                ? Math.round(
                    calcRpm(
                      cruiseMph,
                      baseSetup.axleRatio,
                      baseGear.ratio,
                      baseSetup.actualTireDiameter
                    )
                  )
                : null;
              const baseValid = baseRpm !== null && baseRpm <= baseProfile.redline;

              return (
                <tr key={gIdx}>
                  <td className="py-3 px-3.5 font-semibold text-slate-200 whitespace-nowrap border-b border-white/10">
                    {formatOrdinal(gIdx + 1)}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap align-top border-b border-white/10">
                    {normalized.length === 1 ? (
                      <span>{baseGear ? baseGear.ratio.toFixed(2) : '—'}</span>
                    ) : (
                      <div className="flex flex-col gap-0.5">
                        {normalized.map((item, sIdx) => {
                          const g = item.cfg.transmission.gears[gIdx];
                          return (
                            <div key={sIdx} className="inline-flex items-center gap-1.5">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className={g ? 'text-slate-300' : 'text-slate-600'}>
                                {g ? g.ratio.toFixed(2) : '—'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </td>
                  {normalized.map((item, sIdx) => {
                    const { axleRatio, actualTireDiameter, transmissionId, transmission, engineId } =
                      item.cfg;
                    const setupGear = transmission.gears[gIdx];
                    if (!setupGear) {
                      return (
                        <td
                          key={sIdx}
                          className={`py-3 px-3.5 font-mono text-slate-600 whitespace-nowrap border-b border-white/10 ${
                            sIdx === activeIndex ? 'bg-white/[0.03]' : ''
                          }`}
                        >
                          —
                        </td>
                      );
                    }
                    const profile = getTransmissionRpmProfile(transmissionId, engineId);
                    const { minMph, maxUsableMph, redlineMph } = calculateGearSpeedRange(
                      setupGear.ratio,
                      axleRatio,
                      actualTireDiameter,
                      transmissionId,
                      gIdx,
                      engineId
                    );

                    const rpm = Math.round(
                      calcRpm(cruiseMph, axleRatio, setupGear.ratio, actualTireDiameter)
                    );
                    const isUnderRedline = rpm <= profile.redline;
                    const isCruiseBand = isUnderRedline && rpm >= 1500 && rpm <= 2500;
                    const delta =
                      sIdx > 0 && isUnderRedline && baseValid ? rpm - baseRpm : null;

                    return (
                      <td
                        key={sIdx}
                        className={`py-3 px-3.5 tabular-nums whitespace-nowrap border-b border-white/10 ${
                          isCruiseBand
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : sIdx === activeIndex
                            ? 'bg-white/[0.03] text-slate-200'
                            : 'text-slate-200'
                        }`}
                      >
                        <div className="flex items-baseline gap-2">
                          <span
                            className={`font-mono font-semibold ${
                              isUnderRedline
                                ? isCruiseBand
                                  ? 'text-emerald-300'
                                  : 'text-white'
                                : 'text-slate-500'
                            }`}
                          >
                            {isUnderRedline ? `${rpm} RPM` : '—'}
                          </span>
                          {delta !== null && (
                            <span className="text-[11px] font-mono text-slate-400">
                              {delta > 0 ? `+${delta}` : delta}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {Math.round(minMph)}–{Math.round(maxUsableMph)} mph{' '}
                          <span className="text-slate-500">
                            (max {Math.round(redlineMph)})
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            <tr className="bg-white/[0.03]">
              <td
                colSpan={2}
                className="py-3 px-3.5 font-semibold text-xs uppercase tracking-wider text-amber-300 whitespace-nowrap"
              >
                4-Low (@ 1k RPM)
              </td>
              {normalized.map((item, sIdx) => {
                const { axleRatio, actualTireDiameter, transmission } = item.cfg;
                const crawlRatio = transmission.gears[0].ratio * transmission.tcaseLowRatio;
                const crawlSpeed = calcSpeedForRpm(
                  1000,
                  axleRatio,
                  crawlRatio,
                  actualTireDiameter
                );
                const baseCrawlSpeed = calcSpeedForRpm(
                  1000,
                  baseSetup.axleRatio,
                  baseSetup.transmission.gears[0].ratio *
                    baseSetup.transmission.tcaseLowRatio,
                  baseSetup.actualTireDiameter
                );
                const delta = sIdx > 0 ? crawlSpeed - baseCrawlSpeed : null;

                return (
                  <td
                    key={sIdx}
                    className="py-3 px-3.5 font-mono text-sm text-amber-200 tabular-nums whitespace-nowrap"
                  >
                    <span>{crawlSpeed.toFixed(2)} MPH</span>
                    {delta !== null && (
                      <span className="ml-2 text-[11px] text-slate-400">
                        {delta > 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2)}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GearTable;
