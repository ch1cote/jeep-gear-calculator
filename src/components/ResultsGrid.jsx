import React from 'react';
import {
  calcRpm,
  calcCrawlRatio,
  calcEffectiveRatio,
  calcSpeedForRpm,
} from '../utils/gearMath';
import { getEngineTorqueCurve } from '../data/jeepData';
import useStickyTableHeader from '../hooks/useStickyTableHeader';
import { downloadComparisonCsv } from '../utils/csvExport';

const SETUP_COLORS = ['#D9F95B', '#38BDF8', '#FB7185', '#FBBF24', '#C084FC'];

const formatSigned = (num, decimals = 0) => {
  const formatted = decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
  return num > 0 ? `+${formatted}` : formatted;
};

const formatOrdinal = (n) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

const ResultsGrid = ({ scenarios = [], activeIndex = 0, onSelect }) => {
  const validScenarios = scenarios.filter((s) => s && s.config && s.config.transmission);
  const { wrapperRef, tableRef, theadRef, needsScrollX, isStuck } = useStickyTableHeader([
    validScenarios.length,
  ]);
  if (validScenarios.length === 0) return null;

  const data = validScenarios.map((s) => {
    const { axleRatio, transmission, actualTireDiameter, nominalTireDiameter } = s.config;
    const gears = transmission.gears;
    const gearCount = gears.length;
    const tcaseLowRatio = transmission.tcaseLowRatio;
    const firstGearRatio = gears[0].ratio;

    const prevGear = gearCount >= 2 ? gears[gearCount - 2] : null;
    const topGear = gearCount >= 1 ? gears[gearCount - 1] : null;
    const rpmPrev = prevGear ? calcRpm(70, axleRatio, prevGear.ratio, actualTireDiameter) : null;
    const rpmTop = topGear ? calcRpm(70, axleRatio, topGear.ratio, actualTireDiameter) : null;
    const effectiveRatio = calcEffectiveRatio(
      axleRatio,
      nominalTireDiameter || actualTireDiameter,
      actualTireDiameter
    );
    const crawlRatio = calcCrawlRatio(firstGearRatio, tcaseLowRatio, axleRatio);
    const crawlSpeedAt1000Rpm = calcSpeedForRpm(
      1000,
      axleRatio,
      firstGearRatio * tcaseLowRatio,
      actualTireDiameter
    );

    return {
      config: `${axleRatio.toFixed(2)} / ${actualTireDiameter}"`,
      powertrain: `${getEngineTorqueCurve(s.config.engineId).shortLabel} • ${gearCount}-Spd`,
      gearCount,
      rpmPrev,
      rpmTop,
      effectiveRatio,
      crawlRatio,
      crawlSpeedAt1000Rpm,
    };
  });

  const uniqueGearCounts = new Set(data.map((d) => d.gearCount));
  const sharedGearCount = uniqueGearCounts.size === 1 ? data[0].gearCount : null;
  const highwayRowLabel = sharedGearCount
    ? `70 MPH (${formatOrdinal(sharedGearCount - 1)} / ${formatOrdinal(sharedGearCount)})`
    : '70 MPH (Top 2 Gears)';

  const baseline = data[0];

  const getDelta = (current, base) => {
    if (base === null || current === null) return null;
    return current - base;
  };

  const cellClass = (idx, withBorder = true) =>
    `p-4 align-top tabular-nums ${withBorder ? 'border-b border-white/5 ' : ''}${
      idx === activeIndex ? 'bg-white/[0.04]' : ''
    }`;

  return (
    <section
      className={`surface-obsidian rounded-none sm:rounded-3xl border-x-0 sm:border-x ${
        needsScrollX ? '' : 'overflow-clip'
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Setup Comparison
        </span>
        <button
          type="button"
          onClick={() => downloadComparisonCsv(validScenarios, 70)}
          className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-slate-100 border border-white/10 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
        >
          Export CSV
        </button>
      </div>
      <div
        ref={wrapperRef}
        className={`${needsScrollX ? 'overflow-x-auto' : 'overflow-clip'} sm:rounded-3xl`}
      >
        <table ref={tableRef} className="w-full text-left border-separate border-spacing-0">
          <thead
            ref={theadRef}
            className={`sticky top-0 z-20 transition-shadow ${
              isStuck ? 'shadow-[0_8px_20px_rgba(0,0,0,0.55)]' : ''
            }`}
          >
            <tr>
              <th className="sticky top-0 z-20 bg-[#10121A] border-b border-white/15 p-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Metric
              </th>
              {validScenarios.map((_, index) => {
                const isActive = index === activeIndex;
                const dotColor = SETUP_COLORS[index % SETUP_COLORS.length];
                return (
                  <th
                    key={index}
                    onClick={() => onSelect && onSelect(index)}
                    className={`sticky top-0 z-20 border-b border-white/15 p-4 text-sm font-bold uppercase tracking-wide cursor-pointer transition-colors relative select-none ${
                      isActive
                        ? 'bg-[#171A26] text-white'
                        : 'bg-[#10121A] text-slate-300 hover:text-white hover:bg-[#141722]'
                    }`}
                  >
                    {isActive && (
                      <div className="absolute top-0 inset-x-0 h-0.5 bg-[#D9F95B]" />
                    )}
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span>Setup {String.fromCharCode(65 + index)}</span>
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="text-sm">
            <tr>
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap border-b border-white/5">
                Config
              </td>
              {data.map((d, i) => (
                <td key={i} className={`${cellClass(i)} font-mono text-slate-100 whitespace-nowrap`}>
                  <div>{d.config}</div>
                  <div className="text-[11px] text-slate-400 font-sans mt-0.5 whitespace-nowrap">
                    {d.powertrain}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap border-b border-white/5">
                {highwayRowLabel}
              </td>
              {data.map((d, i) => {
                const deltaPrev = getDelta(d.rpmPrev, baseline.rpmPrev);
                const deltaTop = getDelta(d.rpmTop, baseline.rpmTop);
                return (
                  <td key={i} className={cellClass(i)}>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-100 font-mono whitespace-nowrap">
                        {d.rpmPrev !== null ? Math.round(d.rpmPrev) : '—'}
                        {d.rpmTop !== null ? ` / ${Math.round(d.rpmTop)}` : ''} RPM
                      </span>
                      {i > 0 && (deltaPrev !== null || deltaTop !== null) && (
                        <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-white/[0.06] text-[11px] font-mono text-slate-300 whitespace-nowrap">
                          {deltaPrev !== null ? formatSigned(deltaPrev, 0) : '—'}
                          {deltaTop !== null ? ` / ${formatSigned(deltaTop, 0)}` : ''} RPM
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap border-b border-white/5">
                Effective Ratio
              </td>
              {data.map((d, i) => {
                const delta = getDelta(d.effectiveRatio, baseline.effectiveRatio);
                return (
                  <td key={i} className={cellClass(i)}>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-100 font-mono whitespace-nowrap">
                        {d.effectiveRatio.toFixed(2)}:1
                      </span>
                      {i > 0 && delta !== null && (
                        <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-white/[0.06] text-[11px] font-mono text-slate-300 whitespace-nowrap">
                          {formatSigned(delta, 2)}
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap border-b border-white/5">
                Crawl Ratio
              </td>
              {data.map((d, i) => {
                const delta = getDelta(d.crawlRatio, baseline.crawlRatio);
                return (
                  <td key={i} className={cellClass(i)}>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-100 font-mono whitespace-nowrap">
                        {d.crawlRatio.toFixed(2)}:1
                      </span>
                      {i > 0 && delta !== null && (
                        <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-white/[0.06] text-[11px] font-mono text-slate-300 whitespace-nowrap">
                          {formatSigned(delta, 2)}
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap">
                4-Low (@ 1k RPM)
              </td>
              {data.map((d, i) => {
                const delta = getDelta(d.crawlSpeedAt1000Rpm, baseline.crawlSpeedAt1000Rpm);
                return (
                  <td key={i} className={cellClass(i, false)}>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-100 font-mono whitespace-nowrap">
                        {d.crawlSpeedAt1000Rpm.toFixed(2)} MPH
                      </span>
                      {i > 0 && delta !== null && (
                        <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-white/[0.06] text-[11px] font-mono text-slate-300 whitespace-nowrap">
                          {formatSigned(delta, 2)} MPH
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default ResultsGrid;
