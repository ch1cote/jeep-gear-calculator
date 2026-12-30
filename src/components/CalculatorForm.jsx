import React, { useState } from 'react';
import jeepData, {
  DEFAULT_ENGINE_ID,
  VEHICLE_MAKES,
  getEnginesForPlatform,
  getTransmissionsFor,
  getMakeForPlatform,
  getPlatformsForMake,
  getTransferCasesForPlatform,
  getAxleRatiosForPlatform,
} from '../data/jeepData';

const INPUT_CLASS =
  'mt-1 w-full bg-[#181B26] border border-white/15 text-slate-100 rounded-xl px-3.5 py-2 text-sm focus:border-[#D9F95B] focus:outline-none transition-colors';

const SELECT_CLASS =
  'w-full appearance-none bg-[#181B26] border border-white/15 text-slate-100 rounded-xl pl-3.5 pr-9 py-2 text-sm focus:border-[#D9F95B] focus:outline-none transition-colors disabled:opacity-50';

const SelectControl = ({ value, onChange, disabled, children }) => (
  <div className="relative mt-1">
    <select
      className={SELECT_CLASS}
      value={value}
      onChange={onChange}
      disabled={disabled}
    >
      {children}
    </select>
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m5.5 7.75 4.5 4.5 4.5-4.5" />
    </svg>
  </div>
);

const CalculatorForm = ({ config, onChange, setupLabel = 'Setup A' }) => {
  const platforms = jeepData.platforms;
  const transmissions = jeepData.transmissions;

  const [isVehicleExpanded, setIsVehicleExpanded] = useState(false);

  const selectedPlatform = platforms.find((p) => p.id === config.platformId) || platforms[0];
  const selectedMake = getMakeForPlatform(selectedPlatform.id);
  const makePlatforms = getPlatformsForMake(selectedMake);
  const transferCases = getTransferCasesForPlatform(selectedPlatform.id);
  const baseAxleRatios = getAxleRatiosForPlatform(selectedPlatform.id);
  const axleRatios = baseAxleRatios.includes(config.axleRatio)
    ? baseAxleRatios
    : [...baseAxleRatios, config.axleRatio].filter(Number.isFinite).sort((a, b) => a - b);
  const selectedTrim =
    selectedPlatform?.trims.find((t) => t.id === config.trimId) || selectedPlatform.trims[0];
  const availableEngines = getEnginesForPlatform(selectedPlatform.id);
  const selectedEngine =
    availableEngines.find((e) => e.id === config.engineId) || availableEngines[0];
  const availableTransmissions = getTransmissionsFor(
    selectedPlatform.id,
    selectedEngine?.id
  );
  const selectedTransmission =
    availableTransmissions.find((t) => t.id === config.transmissionId) ||
    availableTransmissions[0] ||
    transmissions[0];
  const selectedTransferCase =
    transferCases.find((tc) => tc.id === config.tcaseId) || transferCases[0];

  const updateConfig = (updates) => {
    onChange({ ...config, ...updates });
  };

  const handlePlatformChange = (platformId) => {
    const platform = platforms.find((p) => p.id === platformId);
    const defaultTrim = platform.trims[0];
    const nextEngines = getEnginesForPlatform(platformId);
    const nextEngineId = nextEngines.some((e) => e.id === config.engineId)
      ? config.engineId
      : nextEngines[0]?.id || DEFAULT_ENGINE_ID;
    const nextTransmissions = getTransmissionsFor(platformId, nextEngineId);
    const nextTransmissionId = nextTransmissions.some((t) => t.id === config.transmissionId)
      ? config.transmissionId
      : nextTransmissions[0]?.id || config.transmissionId;

    updateConfig({
      platformId,
      trimId: defaultTrim.id,
      engineId: nextEngineId,
      transmissionId: nextTransmissionId,
      axleRatio: defaultTrim.stockAxle,
      tcaseId: defaultTrim.tcaseId,
      nominalTireDiameter: defaultTrim.stockTire,
      actualTireDiameter: defaultTrim.stockTire,
    });
  };

  const handleEngineChange = (engineId) => {
    const nextTransmissions = getTransmissionsFor(selectedPlatform.id, engineId);
    const nextTransmissionId = nextTransmissions.some((t) => t.id === config.transmissionId)
      ? config.transmissionId
      : nextTransmissions[0]?.id || config.transmissionId;
    updateConfig({ engineId, transmissionId: nextTransmissionId });
  };

  const handleTrimChange = (trimId) => {
    const trim = selectedPlatform?.trims.find((t) => t.id === trimId);
    if (trim) {
      updateConfig({
        trimId,
        axleRatio: trim.stockAxle,
        tcaseId: trim.tcaseId,
        nominalTireDiameter: trim.stockTire,
        actualTireDiameter: trim.stockTire,
      });
    }
  };

  return (
    <form className="space-y-3.5" onSubmit={(e) => e.preventDefault()}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {setupLabel} Specs
        </span>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setIsVehicleExpanded(!isVehicleExpanded)}
          className="w-full flex justify-between items-center gap-2 bg-[#181B26] border border-white/10 hover:border-white/20 text-slate-100 rounded-xl px-3.5 py-2.5 text-left transition-colors"
        >
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-100 truncate">
              {selectedPlatform.name} • {selectedTrim.name}
            </div>
            <div className="text-xs text-slate-400 truncate">
              {selectedEngine?.name} • {selectedTransferCase.name}
            </div>
          </div>
          <span className="text-[#D9F95B] text-xs font-semibold shrink-0">
            {isVehicleExpanded ? 'Done' : 'Change'}
          </span>
        </button>

        {isVehicleExpanded && (
          <div className="space-y-3 mt-3 pt-3 border-t border-white/10">
            <div>
              <label className="block text-xs font-medium text-slate-300">Make</label>
              <SelectControl
                value={selectedMake}
                onChange={(e) => handlePlatformChange(getPlatformsForMake(e.target.value)[0].id)}
              >
                {VEHICLE_MAKES.map((make) => (
                  <option key={make} value={make}>
                    {make}
                  </option>
                ))}
              </SelectControl>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Platform</label>
              <SelectControl
                value={config.platformId}
                onChange={(e) => handlePlatformChange(e.target.value)}
              >
                {makePlatforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </SelectControl>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Trim</label>
              <SelectControl
                value={config.trimId}
                onChange={(e) => handleTrimChange(e.target.value)}
                disabled={!config.platformId}
              >
                {selectedPlatform?.trims.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </SelectControl>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Transfer Case</label>
              <SelectControl
                value={config.tcaseId}
                onChange={(e) => updateConfig({ tcaseId: e.target.value })}
                disabled={!selectedTrim}
              >
                {transferCases.map((tc) => (
                  <option key={tc.id} value={tc.id}>
                    {tc.name}
                  </option>
                ))}
              </SelectControl>
            </div>
          </div>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300">Engine</label>
        <SelectControl
          value={selectedEngine?.id || DEFAULT_ENGINE_ID}
          onChange={(e) => handleEngineChange(e.target.value)}
        >
          {availableEngines.map((eng) => (
            <option key={eng.id} value={eng.id}>
              {eng.name}
            </option>
          ))}
        </SelectControl>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300">Transmission</label>
        <SelectControl
          value={selectedTransmission?.id || config.transmissionId}
          onChange={(e) => updateConfig({ transmissionId: e.target.value })}
        >
          {availableTransmissions.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectControl>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300">Axle Ratio</label>
        <SelectControl
          value={config.axleRatio}
          onChange={(e) => updateConfig({ axleRatio: parseFloat(e.target.value) })}
        >
          {axleRatios.map((r) => (
            <option key={r} value={r}>
              {r.toFixed(2)}
            </option>
          ))}
        </SelectControl>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-1 gap-3.5">
        <div>
          <label className="block text-xs font-medium text-slate-300">Actual Tire (in)</label>
          <input
            type="number"
            step="0.1"
            min="20"
            max="54"
            className={INPUT_CLASS}
            value={config.actualTireDiameter}
            onChange={(e) => updateConfig({ actualTireDiameter: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300">Nominal Tire (in)</label>
          <input
            type="number"
            step="0.1"
            min="20"
            max="54"
            className={INPUT_CLASS}
            value={config.nominalTireDiameter}
            onChange={(e) => updateConfig({ nominalTireDiameter: parseFloat(e.target.value) || 0 })}
          />
        </div>
      </div>
    </form>
  );
};

export default CalculatorForm;
