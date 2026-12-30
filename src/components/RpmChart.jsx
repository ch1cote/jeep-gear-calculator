import React, { useState, useEffect } from 'react';
import { calcRpm, calcSpeedForRpm, interpolateEngineTorque } from '../utils/gearMath';
import { DEFAULT_ENGINE_ID, getEngineTorqueCurve } from '../data/jeepData';
import GearPillButton, { SETUP_COLORS, getMatchingSetupsForGear } from './GearPillButton';

const DASH_STYLES = ['', '8 4', '2 4', '8 3 2 3'];

const formatOrdinal = (n) => {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
};

const getDefaultGears = (gearCount, scenarioCount) => {
  if (!gearCount) return [1];
  if (scenarioCount >= 2 && gearCount >= 2) return [gearCount - 1, gearCount];
  return Array.from({ length: gearCount }, (_, i) => i + 1);
};

const getGearPresets = (gearCount) => {
  const all = Array.from({ length: gearCount }, (_, i) => i + 1);
  if (gearCount <= 4) {
    return [
      { label: `Highway ${gearCount - 1}-${gearCount}`, gears: [gearCount - 1, gearCount] },
      { label: 'Low 1-2', gears: [1, 2] },
      { label: 'All', gears: all },
    ];
  }
  return [
    { label: `Highway ${gearCount - 1}-${gearCount}`, gears: [gearCount - 1, gearCount] },
    { label: `Passing ${gearCount - 3}-${gearCount - 2}`, gears: [gearCount - 3, gearCount - 2] },
    { label: 'All', gears: all },
  ];
};

const RpmChart = ({
  transmission,
  maxSpeed = 100,
  maxRpm = 5000,
  scenarios = [],
  activeIndex = 0,
  engineId = DEFAULT_ENGINE_ID,
}) => {
  const maxGearCount = Math.max(
    transmission?.gears?.length || 0,
    ...scenarios.map((s) => (s.config?.transmission || s.transmission)?.gears?.length || 0)
  );
  const [hoverState, setHoverState] = useState(null);
  const [selectedGears, setSelectedGears] = useState(() =>
    getDefaultGears(maxGearCount, scenarios.length)
  );

  useEffect(() => {
    if (maxGearCount > 0) {
      setSelectedGears(getDefaultGears(maxGearCount, scenarios.length));
    }
  }, [scenarios.length, maxGearCount]);

  if (!transmission || !transmission.gears) return null;

  const padding = { top: 16, right: 18, bottom: 34, left: 46 };
  const width = 880;
  const height = 390;
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const getX = (speed) => padding.left + (speed / maxSpeed) * plotW;
  const getY = (rpm) => padding.top + plotH - (rpm / maxRpm) * plotH;

  // Group unique engines across compared setups for left Y-axis torque silhouettes
  const engineMap = new Map();
  const effectiveScenarios = scenarios.length > 0 ? scenarios : [{ config: { engineId } }];
  effectiveScenarios.forEach((rawSetup, sIndex) => {
    const cfg = rawSetup?.config || rawSetup;
    const curve = getEngineTorqueCurve(cfg?.engineId || engineId);
    const setupColor = SETUP_COLORS[sIndex % SETUP_COLORS.length];
    const setupLabel = rawSetup?.title || `Setup ${String.fromCharCode(65 + sIndex)}`;
    if (!engineMap.has(curve.id)) {
      engineMap.set(curve.id, { curve, setupColor, setupLabels: [setupLabel] });
    } else {
      engineMap.get(curve.id).setupLabels.push(setupLabel);
    }
  });
  const engineGroups = Array.from(engineMap.values());
  const isMultiEngine = engineGroups.length > 1;
  const singleTorqueCurve = engineGroups[0].curve;

  const silMaxW = isMultiEngine ? plotW * 0.24 : plotW * 0.2;
  const globalPeakLbFt = Math.max(...engineGroups.map((g) => g.curve.peakLbFt));
  const minSingleLbFt = Math.min(...singleTorqueCurve.points.map((pt) => pt.lbFt));
  const singleBaseLbFt = minSingleLbFt * 0.65;

  const buildSilhouette = (curve) => {
    const getSilX = (lbFt) => {
      if (isMultiEngine) {
        const ratio = Math.max(0, Math.min(1, lbFt / globalPeakLbFt));
        return padding.left + ratio * silMaxW;
      }
      const ratio = Math.max(
        0,
        Math.min(1, (lbFt - singleBaseLbFt) / (curve.peakLbFt - singleBaseLbFt))
      );
      return padding.left + ratio * silMaxW;
    };

    const samples = curve.points.filter((pt) => pt.rpm <= maxRpm);
    const topLbFt = interpolateEngineTorque(maxRpm, curve.points);
    if (topLbFt !== null && samples[samples.length - 1]?.rpm < maxRpm) {
      samples.push({ rpm: maxRpm, lbFt: topLbFt });
    }

    const edgePts = samples.map((pt) => `${getSilX(pt.lbFt)},${getY(pt.rpm)}`);
    const areaPath =
      samples.length >= 2
        ? `M ${padding.left},${getY(samples[0].rpm)} L ${edgePts.join(' L ')} L ${padding.left},${getY(samples[samples.length - 1].rpm)} Z`
        : '';
    const strokePath = samples.length >= 2 ? `M ${edgePts.join(' L ')}` : '';
    const peakInView = curve.peakRpm <= maxRpm;

    return {
      areaPath,
      strokePath,
      peakInView,
      peakX: getSilX(curve.peakLbFt),
      peakY: getY(curve.peakRpm),
    };
  };

  // Sort wider silhouettes behind narrower ones when comparing multiple engines
  const renderedEngineGroups = [...engineGroups]
    .sort((a, b) => b.curve.peakLbFt - a.curve.peakLbFt)
    .map((g) => ({ ...g, sil: buildSilhouette(g.curve) }));

  const sortedSelectedGears = [...selectedGears].sort((a, b) => b - a);
  const isAllSelected = selectedGears.length === maxGearCount;

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * width;
    const svgY = ((e.clientY - rect.top) / rect.height) * height;

    if (
      svgX < padding.left ||
      svgX > padding.left + plotW ||
      svgY < padding.top ||
      svgY > padding.top + plotH
    ) {
      setHoverState(null);
      return;
    }

    const rawMph = ((svgX - padding.left) / plotW) * maxSpeed;
    const hoverMph = Math.max(0, Math.min(maxSpeed, Math.round(rawMph)));
    setHoverState({ hoverMph, cursorY: svgY });
  };

  const setupSeries = scenarios.map((rawSetup, sIndex) => {
    const cfg = rawSetup.config || rawSetup;
    const trans = cfg.transmission || transmission;
    const setupCurve = getEngineTorqueCurve(cfg.engineId || engineId);
    const setupLabel = `Setup ${String.fromCharCode(65 + sIndex)}`;
    const color = SETUP_COLORS[sIndex % SETUP_COLORS.length];

    const gearPaths = trans.gears
      .map((gear, i) => {
        const gearNum = i + 1;
        if (!selectedGears.includes(gearNum)) return null;
        const rank = sortedSelectedGears.indexOf(gearNum);
        const dasharray = DASH_STYLES[rank] || '';
        const redlineMph = calcSpeedForRpm(
          setupCurve.redline,
          cfg.axleRatio,
          gear.ratio,
          cfg.actualTireDiameter
        );
        const endSpeed = Math.min(maxSpeed, redlineMph);
        const endRpm = calcRpm(endSpeed, cfg.axleRatio, gear.ratio, cfg.actualTireDiameter);
        const hitsRedline = redlineMph < maxSpeed && setupCurve.redline <= maxRpm;
        return {
          gearNum,
          gearLabel: formatOrdinal(gearNum),
          ratio: gear.ratio,
          dasharray,
          rank,
          redlineMph,
          endSpeed,
          endRpm,
          hitsRedline,
          path: `M ${getX(0)},${getY(0)} L ${getX(endSpeed)},${getY(endRpm)}`,
        };
      })
      .filter(Boolean);

    return {
      sIndex,
      setupLabel,
      setupCurve,
      cfg,
      color,
      opacity: isAllSelected && scenarios.length > 1 && sIndex !== activeIndex ? 0.28 : 1,
      gearPaths,
    };
  });

  let hoverData = null;
  if (hoverState !== null) {
    const { hoverMph, cursorY } = hoverState;
    const hoverX = getX(hoverMph);
    const allPoints = [];

    setupSeries.forEach((s) => {
      s.gearPaths.forEach((gp) => {
        const rpm = calcRpm(hoverMph, s.cfg.axleRatio, gp.ratio, s.cfg.actualTireDiameter);
        const crankLbFt = interpolateEngineTorque(rpm, s.setupCurve.points);
        const y = getY(rpm);
        const inPlot = rpm >= 0 && rpm <= maxRpm && hoverMph <= gp.redlineMph + 0.01;
        allPoints.push({
          key: `${s.sIndex}-${gp.gearNum}`,
          setupLabel: s.setupLabel,
          gearNum: gp.gearNum,
          gearLabel: gp.gearLabel,
          color: s.color,
          rpm,
          crankLbFt,
          y,
          inPlot,
          dist: Math.abs(y - cursorY),
        });
      });
    });

    const visiblePoints = allPoints.filter((p) => p.inPlot);
    const candidates = visiblePoints.length > 0 ? visiblePoints : allPoints;
    const sortedByDist = [...candidates].sort((a, b) => a.dist - b.dist);
    const focused = sortedByDist[0] || null;
    const others = visiblePoints
      .filter((p) => !focused || p.key !== focused.key)
      .sort((a, b) => b.rpm - a.rpm);

    const anchorY = focused && focused.inPlot ? focused.y : cursorY;
    const clampedTopPct = Math.max(16, Math.min(82, (anchorY / height) * 100));

    hoverData = {
      hoverMph,
      hoverX,
      leftPct: (hoverX / width) * 100,
      topPct: clampedTopPct,
      flipLeft: hoverMph > 65,
      focused,
      others,
      visiblePoints,
    };
  }

  const sweetSpotYMin = getY(1500);
  const sweetSpotYMax = getY(2500);
  const legendRanks = sortedSelectedGears.slice(0, DASH_STYLES.length);

  return (
    <div className="w-full flex flex-col items-center bg-transparent">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3 w-full">
        <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
          {getGearPresets(maxGearCount).map((preset) => {
            const isActivePreset =
              selectedGears.length === preset.gears.length &&
              selectedGears.every((g, i) => g === preset.gears[i]);
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSelectedGears(preset.gears)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                  isActivePreset
                    ? 'bg-[#D9F95B] text-[#0B0D12] font-semibold'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-1.5 flex-wrap shrink-0">
          {Array.from({ length: maxGearCount }, (_, i) => {
            const gearNum = i + 1;
            const isSelected = selectedGears.includes(gearNum);
            return (
              <GearPillButton
                key={gearNum}
                gearNum={gearNum}
                isSelected={isSelected}
                matchingSetups={getMatchingSetupsForGear(scenarios, transmission, gearNum)}
                onClick={() => {
                  if (isSelected) {
                    if (selectedGears.length > 1) {
                      setSelectedGears(selectedGears.filter((g) => g !== gearNum));
                    }
                  } else {
                    setSelectedGears([...selectedGears, gearNum].sort((a, b) => a - b));
                  }
                }}
              />
            );
          })}
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoverState(null)}
        >
          <defs>
            <clipPath id="rpm-plot-clip">
              <rect x={padding.left} y={padding.top} width={plotW} height={plotH} />
            </clipPath>
            {isMultiEngine ? (
              renderedEngineGroups.map((group) => (
                <linearGradient
                  key={group.curve.id}
                  id={`torque-grad-${group.curve.id}`}
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="0"
                >
                  <stop offset="0%" stopColor={group.setupColor} stopOpacity="0.03" />
                  <stop offset="100%" stopColor={group.setupColor} stopOpacity="0.16" />
                </linearGradient>
              ))
            ) : (
              <linearGradient id="pentastar-torque-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.03" />
                <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.16" />
              </linearGradient>
            )}
          </defs>

          <rect
            x={padding.left}
            y={sweetSpotYMax}
            width={plotW}
            height={Math.max(1, Math.abs(sweetSpotYMin - sweetSpotYMax))}
            fill="rgba(52, 211, 153, 0.12)"
          />

          <g clipPath="url(#rpm-plot-clip)" data-testid="torque-silhouette">
            {renderedEngineGroups.map((group) => {
              if (!group.sil.areaPath) return null;
              const strokeColor = isMultiEngine ? group.setupColor : '#FBBF24';
              const fillId = isMultiEngine
                ? `url(#torque-grad-${group.curve.id})`
                : 'url(#pentastar-torque-grad)';
              const labelText = isMultiEngine
                ? `${group.curve.shortLabel} · ${group.curve.peakLbFt} lb-ft peak`
                : `${group.curve.peakLbFt} lb-ft peak`;

              return (
                <g key={group.curve.id}>
                  <path d={group.sil.areaPath} fill={fillId} />
                  <path
                    d={group.sil.strokePath}
                    fill="none"
                    stroke={strokeColor}
                    strokeOpacity={isMultiEngine ? '0.55' : '0.32'}
                    strokeWidth="1.25"
                    strokeDasharray="3 3"
                  />
                  {group.sil.peakInView && (
                    <g>
                      <circle
                        cx={group.sil.peakX}
                        cy={group.sil.peakY}
                        r="2.8"
                        fill={strokeColor}
                        fillOpacity={isMultiEngine ? '0.9' : '0.65'}
                      />
                      <text
                        x={group.sil.peakX + 6}
                        y={group.sil.peakY + 3}
                        fontSize="9.5"
                        fill={strokeColor}
                        fillOpacity={isMultiEngine ? '0.92' : '0.65'}
                      >
                        {labelText}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {[0, 0.25, 0.5, 0.75, 1].map((p) => (
            <line
              key={`v-${p}`}
              x1={getX(p * maxSpeed)}
              y1={padding.top}
              x2={getX(p * maxSpeed)}
              y2={padding.top + plotH}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
          ))}
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((p) => (
            <line
              key={`h-${p}`}
              x1={padding.left}
              y1={getY(p * maxRpm)}
              x2={padding.left + plotW}
              y2={getY(p * maxRpm)}
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="1"
            />
          ))}

          <g clipPath="url(#rpm-plot-clip)">
            {setupSeries.map((s) => (
              <g key={s.sIndex} style={{ opacity: s.opacity }}>
                {s.gearPaths.map((gp) => (
                  <g key={gp.gearNum}>
                    <path
                      d={gp.path}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={gp.rank < 4 ? '2.2' : '1.6'}
                      strokeDasharray={gp.dasharray || undefined}
                    />
                    {gp.hitsRedline && (
                      <circle
                        cx={getX(gp.endSpeed)}
                        cy={getY(gp.endRpm)}
                        r="2.3"
                        fill={s.color}
                        stroke="#0B0D12"
                        strokeWidth="0.9"
                      />
                    )}
                  </g>
                ))}
              </g>
            ))}
          </g>

          <line
            x1={padding.left}
            y1={padding.top + plotH}
            x2={padding.left + plotW}
            y2={padding.top + plotH}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.5"
          />
          <line
            x1={padding.left}
            y1={padding.top}
            x2={padding.left}
            y2={padding.top + plotH}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.5"
          />

          {[0, 25, 50, 75, 100].map((s) => (
            <text
              key={s}
              x={getX(s)}
              y={padding.top + plotH + 22}
              textAnchor="middle"
              fontSize="11.5"
              fill="rgba(226,232,240,0.65)"
            >
              {s}
            </text>
          ))}

          {[0, 1000, 2000, 3000, 4000, 5000].map((r) => (
            <text
              key={r}
              x={padding.left - 8}
              y={getY(r) + 4}
              textAnchor="end"
              fontSize="11.5"
              fill="rgba(226,232,240,0.65)"
            >
              {r}
            </text>
          ))}

          {hoverData && (
            <g pointerEvents="none">
              <line
                x1={hoverData.hoverX}
                y1={padding.top}
                x2={hoverData.hoverX}
                y2={padding.top + plotH}
                stroke="rgba(255,255,255,0.32)"
                strokeWidth="1"
              />
              {hoverData.focused && hoverData.focused.inPlot && (
                <line
                  x1={padding.left}
                  y1={hoverData.focused.y}
                  x2={hoverData.hoverX}
                  y2={hoverData.focused.y}
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              )}
              {hoverData.visiblePoints.map((pt) => {
                const isFocused = hoverData.focused && pt.key === hoverData.focused.key;
                if (isFocused) return null;
                return (
                  <circle
                    key={pt.key}
                    cx={hoverData.hoverX}
                    cy={pt.y}
                    r="3.2"
                    fill={pt.color}
                    stroke="#0B0D12"
                    strokeWidth="1"
                  />
                );
              })}
              {hoverData.focused && hoverData.focused.inPlot && (
                <g>
                  <circle
                    cx={hoverData.hoverX}
                    cy={hoverData.focused.y}
                    r="9"
                    fill={hoverData.focused.color}
                    fillOpacity="0.26"
                  />
                  <circle
                    cx={hoverData.hoverX}
                    cy={hoverData.focused.y}
                    r="4.8"
                    fill={hoverData.focused.color}
                    stroke="#0B0D12"
                    strokeWidth="1.6"
                  />
                </g>
              )}
            </g>
          )}
        </svg>

        {hoverData && hoverData.focused && (
          <div
            className="pointer-events-none absolute z-20 bg-[#0B0D12]/95 border border-white/15 rounded-2xl px-3 py-2 shadow-2xl backdrop-blur-md min-w-[204px]"
            style={{
              left: `${hoverData.leftPct}%`,
              top: `${hoverData.topPct}%`,
              transform: hoverData.flipLeft
                ? 'translate(calc(-100% - 12px), -50%)'
                : 'translate(12px, -50%)',
            }}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1 tabular-nums">
              {hoverData.hoverMph} MPH
            </div>
            <div className="flex items-center justify-between gap-3 text-xs font-bold text-white py-0.5">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/25"
                  style={{ backgroundColor: hoverData.focused.color }}
                />
                <span>
                  {hoverData.focused.setupLabel} • {hoverData.focused.gearLabel}
                </span>
              </span>
              <span className="tabular-nums">{Math.round(hoverData.focused.rpm)} RPM</span>
            </div>
            {hoverData.focused.crankLbFt !== null && (
              <div className="text-[11px] text-amber-300/90 tabular-nums pl-4">
                ~{Math.round(hoverData.focused.crankLbFt)} lb-ft crank torque
              </div>
            )}
            {hoverData.others.length > 0 && (
              <div className="mt-1 pt-1 border-t border-white/10 space-y-0.5">
                {hoverData.others.map((pt) => (
                  <div
                    key={pt.key}
                    className="flex items-center justify-between gap-3 text-[11px] text-slate-300"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: pt.color }}
                      />
                      <span>
                        {pt.setupLabel} • {pt.gearLabel}
                      </span>
                    </span>
                    <span className="tabular-nums text-slate-200">
                      {Math.round(pt.rpm)} RPM
                      {isMultiEngine && pt.crankLbFt !== null
                        ? ` · ${Math.round(pt.crankLbFt)} lb-ft`
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        {setupSeries.map((s) => (
          <div key={s.sIndex} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-xs font-medium text-slate-200">
              {isMultiEngine
                ? `${s.setupLabel} · ${s.setupCurve.shortLabel}`
                : s.setupLabel}
            </span>
          </div>
        ))}
        {legendRanks.length > 0 && <div className="h-3.5 w-px bg-white/15 mx-1" />}
        {legendRanks.map((gearNum, rankIdx) => (
          <div key={gearNum} className="flex items-center gap-1.5">
            <svg width="24" height="4" aria-hidden="true">
              <line
                x1="0"
                y1="2"
                x2="24"
                y2="2"
                stroke="rgba(226,232,240,0.75)"
                strokeWidth="2"
                strokeDasharray={DASH_STYLES[rankIdx] || undefined}
              />
            </svg>
            <span className="text-xs text-slate-300">{formatOrdinal(gearNum)}</span>
          </div>
        ))}
        {!isMultiEngine && (
          <>
            <div className="h-3.5 w-px bg-white/15 mx-1" />
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400/35 border border-amber-400/60" />
              <span className="text-xs text-amber-200/80">
                {singleTorqueCurve.shortLabel} Torque
              </span>
            </div>
          </>
        )}
      </div>

      <p className="mt-2 text-[11px] text-slate-400/80 text-center">
        {isMultiEngine
          ? 'Emerald band: 1500–2500 RPM cruise sweet spot • Proportional left silhouettes compare engine crank torque (dots cap lower redlines).'
          : `Emerald band: 1500–2500 RPM cruise sweet spot • Amber left silhouette: ${singleTorqueCurve.label}.`}
      </p>
    </div>
  );
};

export default RpmChart;
