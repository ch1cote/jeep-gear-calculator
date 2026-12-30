export function parseVoiceCommand(input, jeepData) {
  const patch = {};
  const lowerInput = input.toLowerCase();

  // 1. Try to find platform and trim
  for (const platform of jeepData.platforms) {
    // Clean platform name: e.g., "Jeep Gladiator (JT)" -> "gladiator"
    const platformNameClean = platform.name
      .replace(/jeep\s+/i, '')
      .replace(/\s*\([^)]+\)/i, '')
      .trim()
      .toLowerCase();

    if (lowerInput.includes(platformNameClean)) {
      patch.platformId = platform.id;

      // Look for trim within this platform
      for (const trim of platform.trims) {
        const trimNameClean = trim.name.toLowerCase();
        if (lowerInput.includes(trimNameClean)) {
          patch.trimId = trim.id;
          // Set default values for this trim
          patch.axleRatio = trim.stockAxle;
          patch.nominalTireDiameter = trim.stockTire;
          patch.actualTireDiameter = trim.stockTire;
          patch.tcaseId = trim.tcaseId;
          break;
        }
      }
      break;
    }
  }

  // 2. Try to find tire size: e.g., "37s" or "37 inch"
  // Matches a number followed by optional space and 's', 'inch', 'in', or 'diameter'
  const tireMatch = input.match(/(\d+(\.\d+)?)\s*(s|inch|in|diameter)/i);
  if (tireMatch) {
    const size = parseFloat(tireMatch[1]);
    patch.nominalTireDiameter = size;
    patch.actualTireDiameter = size;
  }

  // 3. Try to find axle ratio: e.g., "4.88 gears"
  // Matches a number followed by optional space and 'gears', 'gear', or 'ratio'
  const axleMatch = input.match(/(\d+(\.\d+)?)\s*(gears|gear|ratio)/i);
  if (axleMatch) {
    const ratio = parseFloat(axleMatch[1]);
    patch.axleRatio = ratio;
  }

  // 4. Try to find engine: 3.0L EcoDiesel, 2.0L Turbo, 3.8L V6, or 3.6L Pentastar
  if (lowerInput.includes('diesel') || lowerInput.includes('ecodiesel') || lowerInput.includes('3.0')) {
    patch.engineId = '3.0-diesel';
  } else if (lowerInput.includes('2.0') || lowerInput.includes('turbo')) {
    patch.engineId = '2.0-t';
  } else if (lowerInput.includes('3.8')) {
    patch.engineId = '3.8-v6';
  } else if (lowerInput.includes('3.6') || lowerInput.includes('pentastar')) {
    patch.engineId = '3.6-v6';
  }

  // 5. Try to find manual transmission cue
  if (lowerInput.includes('manual') || lowerInput.includes('6 speed') || lowerInput.includes('6-speed')) {
    patch.transmissionId = patch.platformId === 'jk' ? 'nsg370' : 'd478';
  }

  return patch;
}
