import React, { useState, useEffect } from 'react';
import CalculatorForm from './components/CalculatorForm';
import ResultsGrid from './components/ResultsGrid';
import RpmChart from './components/RpmChart';
import WheelTorqueChart from './components/WheelTorqueChart';
import GearTable from './components/GearTable';
import GuideDrawer from './components/GuideDrawer';
import ScenarioBar, { SETUP_COLORS } from './components/ScenarioBar';
import { calcRpm, calcWheelTorqueAtSpeed } from './utils/gearMath';
import { encodeConfigToQuery, decodeConfigFromQuery } from './utils/urlState';
import jeepData, { DEFAULT_ENGINE_ID, getEngineTorqueCurve, getMakeForPlatform } from './data/jeepData';

const DEFAULT_CONFIG = {
  platformId: 'jt',
  trimId: 'jt-sport',
  engineId: DEFAULT_ENGINE_ID,
  axleRatio: 3.73,
  tcaseId: 'command-trac',
  transmissionId: '850re',
  nominalTireDiameter: 31.5,
  actualTireDiameter: 31.5,
};

const enrichConfig = (cfg) => {
  if (!cfg || !cfg.transmissionId || !cfg.tcaseId) return null;
  const transmission = jeepData.transmissions.find((t) => t.id === cfg.transmissionId);
  const tcase = jeepData.transferCases.find((tc) => tc.id === cfg.tcaseId);
  if (!transmission || !tcase) return null;

  return {
    ...cfg,
    transmission: {
      ...transmission,
      tcaseLowRatio: tcase.lowRatio,
    },
  };
};

const getTopGear70Rpm = (enriched) => {
  if (!enriched?.transmission?.gears?.length) return 0;
  const topGear = enriched.transmission.gears[enriched.transmission.gears.length - 1];
  return Math.round(
    calcRpm(70, enriched.axleRatio, topGear.ratio, enriched.actualTireDiameter)
  );
};

const getTopGear70WheelTorque = (enriched) => {
  if (!enriched?.transmission?.gears?.length) return 0;
  const topGear = enriched.transmission.gears[enriched.transmission.gears.length - 1];
  const points = getEngineTorqueCurve(enriched.engineId).points;
  const res = calcWheelTorqueAtSpeed(
    70,
    enriched.axleRatio,
    topGear.ratio,
    enriched.actualTireDiameter,
    points
  );
  return res ? Math.round(res.wheelLbFt) : 0;
};

function App() {
  const [setups, setSetups] = useState([DEFAULT_CONFIG]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('chart');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const decoded = decodeConfigFromQuery(params);
    if (Object.keys(decoded).length > 0) {
      setSetups((prev) => {
        const next = [...prev];
        next[0] = { ...DEFAULT_CONFIG, ...decoded };
        return next;
      });
    }
  }, []);

  useEffect(() => {
    const activeConfig = setups[activeIndex];
    if (!activeConfig) return;

    const queryString = encodeConfigToQuery(activeConfig);
    const newUrl = `${window.location.pathname}${queryString ? '?' + queryString : ''}`;
    if (window.location.search !== '?' + queryString) {
      window.history.replaceState(null, '', newUrl);
    }
  }, [setups, activeIndex]);

  const handleUpdateActiveSetup = (updatedConfig) => {
    setSetups((prev) => {
      const next = [...prev];
      next[activeIndex] = updatedConfig;
      return next;
    });
  };

  const handleAddSetup = () => {
    const cloned = { ...setups[activeIndex] };
    setSetups([...setups, cloned]);
    setActiveIndex(setups.length);
  };

  const handleRemoveSetup = (index) => {
    if (setups.length <= 1) return;
    const next = setups.filter((_, i) => i !== index);
    setSetups(next);
    if (activeIndex >= next.length) {
      setActiveIndex(next.length - 1);
    } else if (index < activeIndex) {
      setActiveIndex(activeIndex - 1);
    }
  };

  const safeIndex = activeIndex < setups.length ? activeIndex : 0;
  const activeConfig = setups[safeIndex];
  const activeMake = getMakeForPlatform(activeConfig?.platformId);
  const uniqueMakes = new Set(setups.map((s) => getMakeForPlatform(s.platformId)));
  const heroTitle =
    uniqueMakes.size > 1
      ? '4x4 Gear Ratio Calculator'
      : activeMake === 'Toyota'
        ? 'Toyota Tacoma Gear Calculator'
        : 'Jeep Gear Ratio Calculator';
  const enrichedSetups = setups.map((cfg, i) => ({
    title: `Setup ${String.fromCharCode(65 + i)}`,
    config: enrichConfig(cfg),
  }));

  const activeEnriched = enrichedSetups[safeIndex]?.config;
  const baselineEnriched = enrichedSetups[0]?.config;
  const activeSetupTitle = enrichedSetups[safeIndex]?.title || 'Setup A';
  const activeDotColor = SETUP_COLORS[safeIndex % SETUP_COLORS.length];

  const heroTopRpm = getTopGear70Rpm(activeEnriched);
  const baseTopRpm = getTopGear70Rpm(baselineEnriched);
  const heroRpmDelta = safeIndex > 0 ? heroTopRpm - baseTopRpm : null;

  const heroTopTorque = getTopGear70WheelTorque(activeEnriched);
  const baseTopTorque = getTopGear70WheelTorque(baselineEnriched);
  const heroTorqueDelta = safeIndex > 0 ? heroTopTorque - baseTopTorque : null;

  const isTorqueTab = activeTab === 'torque';
  const kpiValue = isTorqueTab ? heroTopTorque : heroTopRpm;
  const kpiUnit = isTorqueTab ? 'lb-ft @ 70 MPH' : 'RPM @ 70 MPH';
  const kpiDelta = isTorqueTab ? heroTorqueDelta : heroRpmDelta;

  return (
    <div className="min-h-screen bg-[#07080C] text-slate-100">
      <main className="max-w-7xl mx-auto px-0 pt-0 pb-20 sm:px-4 sm:py-5 sm:pb-24 lg:pb-8 lg:flex lg:items-start lg:gap-6">
        <aside className="hidden lg:block lg:w-80 lg:shrink-0 lg:sticky lg:top-4 lg:self-start surface-obsidian rounded-3xl p-5 space-y-4">
          <ScenarioBar
            scenarios={setups}
            activeIndex={safeIndex}
            onSelect={setActiveIndex}
            onAdd={handleAddSetup}
            onRemove={handleRemoveSetup}
          />
          <div className="border-t border-white/10 pt-4">
            <CalculatorForm
              config={activeConfig}
              setupLabel={activeSetupTitle}
              onChange={handleUpdateActiveSetup}
            />
          </div>
        </aside>

        <div className="flex-1 min-w-0 space-y-0 sm:space-y-5">
          <section className="hero-dusk-bg rounded-none sm:rounded-3xl px-3.5 py-4 sm:p-6 border-b sm:border border-white/10 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {heroTitle}
              </h1>
              <button
                type="button"
                onClick={() => setIsGuideOpen(true)}
                className="bg-white/10 hover:bg-white/20 text-slate-100 border border-white/10 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors"
              >
                Guide
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-4xl sm:text-5xl font-bold tabular-nums text-white tracking-tight">
                  {kpiValue}
                </span>
                <span className="text-slate-300 text-sm font-medium">
                  {kpiUnit}
                </span>
                {kpiDelta !== null && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/10 border border-white/10 text-xs font-semibold tabular-nums text-slate-100">
                    {kpiDelta > 0 ? `+${kpiDelta}` : kpiDelta} vs Setup A
                  </span>
                )}
              </div>

              <div className="self-center sm:self-auto inline-flex flex-wrap justify-center bg-white/10 border border-white/10 p-1 rounded-full text-xs font-medium">
                {[
                  { id: 'chart', label: 'RPM Chart' },
                  { id: 'torque', label: 'Wheel Torque' },
                  { id: 'gears', label: 'Gear Breakdown' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full transition-colors ${
                      activeTab === tab.id
                        ? 'bg-[#D9F95B] text-[#0B0D12] font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'chart' && activeEnriched && (
              <RpmChart
                transmission={activeEnriched.transmission}
                scenarios={enrichedSetups}
                activeIndex={safeIndex}
              />
            )}
            {activeTab === 'torque' && activeEnriched && (
              <WheelTorqueChart
                transmission={activeEnriched.transmission}
                scenarios={enrichedSetups}
                activeIndex={safeIndex}
              />
            )}
            {activeTab === 'gears' && activeEnriched && (
              <GearTable
                scenarios={enrichedSetups}
                activeIndex={safeIndex}
              />
            )}
          </section>

          <ResultsGrid
            scenarios={enrichedSetups}
            activeIndex={safeIndex}
            onSelect={setActiveIndex}
          />
        </div>
      </main>

      <div
        data-testid="mobile-drawer-backdrop"
        onClick={() => setIsDrawerOpen(false)}
        aria-hidden="true"
        className={`lg:hidden fixed inset-0 z-30 bg-black/65 transition-opacity duration-300 ease-out motion-reduce:transition-none ${
          isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <div
        data-testid="mobile-setup-drawer"
        aria-hidden={!isDrawerOpen}
        className={`lg:hidden fixed inset-x-0 bottom-14 z-40 bg-[#10121A] border-t border-white/10 text-slate-100 shadow-2xl rounded-t-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          isDrawerOpen
            ? 'translate-y-0 pointer-events-auto'
            : 'translate-y-[calc(100%+3.5rem)] pointer-events-none'
        }`}
      >
        <div className="max-h-[55vh] overflow-y-auto p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Configure Setups
            </h2>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              aria-label="Close setup drawer"
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              ✕
            </button>
          </div>
          <ScenarioBar
            scenarios={setups}
            activeIndex={safeIndex}
            onSelect={setActiveIndex}
            onAdd={handleAddSetup}
            onRemove={handleRemoveSetup}
          />
          <div className="border-t border-white/10 pt-3">
            <CalculatorForm
              config={activeConfig}
              setupLabel={activeSetupTitle}
              onChange={handleUpdateActiveSetup}
            />
          </div>
        </div>
      </div>

      <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 h-14 bg-[#10121A]/95 backdrop-blur-md border-t border-white/10 px-4 text-slate-100 flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2 text-sm font-medium truncate">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: activeDotColor }}
          />
          <span className="font-semibold text-white">{activeSetupTitle}:</span>
          <span className="font-mono text-slate-300 tabular-nums">
            {activeConfig.axleRatio.toFixed(2)} / {activeConfig.actualTireDiameter}&quot;
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsDrawerOpen((open) => !open)}
          className="px-4 py-1.5 text-sm font-semibold text-[#0B0D12] bg-[#D9F95B] rounded-full shrink-0 transition-opacity hover:opacity-90"
        >
          {isDrawerOpen ? 'Done' : 'Edit'}
        </button>
      </div>

      <GuideDrawer
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        activeMake={activeMake}
      />
    </div>
  );
}

export default App;
