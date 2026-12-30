import React from 'react';
import {
  calcRpm,
  calcCrawlRatio,
  calcEffectiveRatio,
  calcSpeedForRpm,
} from '../utils/gearMath';

const SETUP_COLORS = ['#D9F95B', '#38BDF8', '#FB7185', '#FBBF24', '#C084FC'];

const formatSigned = (num, decimals = 0) => {
  const formatted = decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
  return num > 0 ? `+${formatted}` : formatted;
};

const ResultsGrid = ({ scenarios = [], activeIndex = 0, onSelect }) => {
  const validScenarios = scenarios.filter((s) => s && s.config && s.config.transmission);
  if (validScenarios.length === 0) return null;

  const data = validScenarios.map((s) => {
    const { axleRatio, transmission, actualTireDiameter, nominalTireDiameter } = s.config;
    const gears = transmission.gears;
    const tcaseLowRatio = transmission.tcaseLowRatio;
    const firstGearRatio = gears[0].ratio;

    const rpm7th = gears[6] ? calcRpm(70, axleRatio, gears[6].ratio, actualTireDiameter) : null;
    const rpm8th = gears[7] ? calcRpm(70, axleRatio, gears[7].ratio, actualTireDiameter) : null;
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
      rpm7th,
      rpm8th,
      effectiveRatio,
      crawlRatio,
      crawlSpeedAt1000Rpm,
    };
  });

  const baseline = data[0];

  const getDelta = (current, base) => {
    if (base === null || current === null) return null;
    return current - base;
  };

  const cellClass = (idx) =>
    `p-4 align-top tabular-nums ${idx === activeIndex ? 'bg-white/[0.04]' : ''}`;

  return (
    <section className="surface-obsidian rounded-3xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/10">
              <th className="p-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Metric
              </th>
              {validScenarios.map((_, index) => {
                const isActive = index === activeIndex;
                const dotColor = SETUP_COLORS[index % SETUP_COLORS.length];
                return (
                  <th
                    key={index}
                    onClick={() => onSelect && onSelect(index)}
                    className={`p-4 text-sm font-bold uppercase tracking-wide cursor-pointer transition-colors relative select-none ${
                      isActive
                        ? 'bg-white/[0.04] text-white'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.02]'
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
          <tbody className="text-sm divide-y divide-white/5">
            <tr>
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap">Config</td>
              {data.map((d, i) => (
                <td key={i} className={`${cellClass(i)} font-mono text-slate-100 whitespace-nowrap`}>
                  {d.config}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap">
                70 MPH (7th / 8th)
              </td>
              {data.map((d, i) => {
                const delta7 = getDelta(d.rpm7th, baseline.rpm7th);
                const delta8 = getDelta(d.rpm8th, baseline.rpm8th);
                return (
                  <td key={i} className={cellClass(i)}>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-100 font-mono whitespace-nowrap">
                        {d.rpm7th !== null ? Math.round(d.rpm7th) : '—'}
                        {d.rpm8th !== null ? ` / ${Math.round(d.rpm8th)}` : ''} RPM
                      </span>
                      {i > 0 && (delta7 !== null || delta8 !== null) && (
                        <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-white/[0.06] text-[11px] font-mono text-slate-300 whitespace-nowrap">
                          {delta7 !== null ? formatSigned(delta7, 0) : '—'}
                          {delta8 !== null ? ` / ${formatSigned(delta8, 0)}` : ''} RPM
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap">Effective Ratio</td>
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
              <td className="p-4 font-medium text-slate-300 whitespace-nowrap">Crawl Ratio</td>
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
                  <td key={i} className={cellClass(i)}>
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
