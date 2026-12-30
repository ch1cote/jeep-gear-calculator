import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import ResultsGrid from '../components/ResultsGrid';

describe('ResultsGrid', () => {
  const mockScenario = {
    config: {
      axleRatio: 3.73,
      transmission: {
        gears: [{ ratio: 3.31 }, { ratio: 2.55 }, { ratio: 1.74 }, { ratio: 1.33 }, { ratio: 1.00 }, { ratio: 0.75 }],
        tcaseLowRatio: 2.72,
      },
      actualTireDiameter: 35,
      nominalTireDiameter: 35,
      engineId: '3.6-v6',
    },
  };

  it('renders comparison header and omits deltas for single setup', () => {
    const html = renderToStaticMarkup(<ResultsGrid scenarios={[mockScenario]} />);
    expect(html).toContain('Setup Comparison');
    expect(html).toContain('Export CSV');
    // The delta cell (e.g. for RPM) uses class 'bg-white/[0.06]'
    expect(html).not.toContain('bg-white/[0.06]');
  });
});
