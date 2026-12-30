import React, { act } from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
import App from './App';
import RpmChart from './components/RpmChart';
import WheelTorqueChart from './components/WheelTorqueChart';
import ResultsGrid from './components/ResultsGrid';
import GearTable from './components/GearTable';
import GuideDrawer from './components/GuideDrawer';
import jeepData from './data/jeep.json';

const transmission = {
  ...jeepData.transmissions[0],
  tcaseLowRatio: jeepData.transferCases[0].lowRatio,
};

const setupA = {
  title: 'Setup A',
  config: {
    platformId: 'jt',
    trimId: 'jt-sport',
    axleRatio: 3.73,
    tcaseId: 'command-trac',
    transmissionId: '850re',
    nominalTireDiameter: 31.5,
    actualTireDiameter: 31.5,
    transmission,
  },
};

const setupB = {
  title: 'Setup B',
  config: {
    ...setupA.config,
    axleRatio: 4.88,
    actualTireDiameter: 36.3,
    nominalTireDiameter: 37,
  },
};

describe('Overland Dusk UI smoke & regression tests', () => {
  it('renders App with single Hero title, Setup A terminology, sticky rail without overflow-hidden ancestors, and dark shell', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('bg-[#07080C]');
    expect(html).toContain('hero-dusk-bg');
    expect(html).toContain('lg:sticky lg:top-4 lg:self-start');
    expect(html).toContain('Setup A');
    expect(html).not.toContain('Scenario');
    const h1Matches = html.match(/<h1\b/g) || [];
    expect(h1Matches.length).toBe(1);
  });

  it('labels RpmChart stroke legend by descending plotted gear ranks (8th, 7th, 6th, 5th) and renders vertical torque silhouette', () => {
    const html = renderToStaticMarkup(
      <RpmChart transmission={transmission} scenarios={[setupA]} activeIndex={0} />
    );
    expect(html).toContain('rpm-plot-clip');
    expect(html).toContain('torque-silhouette');
    expect(html).toContain('260 lb-ft peak');
    expect(html).toContain('>8th<');
    expect(html).toContain('>7th<');
    expect(html).toContain('>6th<');
    expect(html).toContain('>5th<');
    expect(html).not.toContain('Gear 1');
  });

  it('omits zero-delta badges under baseline Setup A in ResultsGrid while showing Setup B deltas', () => {
    const singleHtml = renderToStaticMarkup(
      <ResultsGrid scenarios={[setupA]} activeIndex={0} />
    );
    expect(singleHtml).not.toContain('0.00');
    expect(singleHtml).not.toContain('+0');

    const compareHtml = renderToStaticMarkup(
      <ResultsGrid scenarios={[setupA, setupB]} activeIndex={1} />
    );
    expect(compareHtml).toContain('Setup A');
    expect(compareHtml).toContain('Setup B');
    expect(compareHtml).toContain('4-Low (@ 1k RPM)');
  });

  it('renders GearTable with speed ranges, redline dash for low gears at 70 MPH, emerald cruise band, and 4-Low row', () => {
    const html = renderToStaticMarkup(
      <GearTable scenarios={[setupA, setupB]} activeIndex={0} defaultCruiseMph={70} />
    );
    expect(html).toContain('>—<');
    expect(html).toContain('bg-emerald-500/15');
    expect(html).toContain('4-Low (@ 1k RPM)');
    expect(html).toContain('>55<');
    expect(html).toContain('>80<');
  });

  it('renders GuideDrawer in obsidian dark theme when open', () => {
    const html = renderToStaticMarkup(<GuideDrawer isOpen={true} onClose={() => {}} />);
    expect(html).toContain('bg-[#10121A]');
    expect(html).toContain('How to Use This Calculator');
    expect(html).toContain('Jeep JL &amp; JT Gearing Guide');
  });

  it('renders 2.0L Turbo and 3.0L EcoDiesel silhouettes and wheel torque curves', () => {
    const turboSetup = {
      title: 'Setup A',
      config: { ...setupA.config, platformId: 'jl', engineId: '2.0-t' },
    };
    const dieselSetup = {
      title: 'Setup B',
      config: { ...setupA.config, platformId: 'jl', engineId: '3.0-diesel' },
    };

    const turboRpmHtml = renderToStaticMarkup(
      <RpmChart transmission={transmission} scenarios={[turboSetup]} activeIndex={0} />
    );
    expect(turboRpmHtml).toContain('295 lb-ft peak');
    expect(turboRpmHtml).toContain('2.0L Turbo');

    const dieselRpmHtml = renderToStaticMarkup(
      <RpmChart transmission={transmission} scenarios={[dieselSetup]} activeIndex={0} />
    );
    expect(dieselRpmHtml).toContain('442 lb-ft peak');
    expect(dieselRpmHtml).toContain('3.0L EcoDiesel');
  });

  it('renders 6-speed manual (D478) and JK 4-speed auto (42RLE) with dynamic presets and top-2 highway labels', () => {
    const d478 = {
      ...jeepData.transmissions.find((t) => t.id === 'd478'),
      tcaseLowRatio: 4.0,
    };
    const rle42 = {
      ...jeepData.transmissions.find((t) => t.id === '42rle'),
      tcaseLowRatio: 2.72,
    };

    const manualSetup = {
      title: 'Setup A',
      config: { ...setupA.config, transmissionId: 'd478', transmission: d478, axleRatio: 4.1 },
    };
    const jk4SpSetup = {
      title: 'Setup B',
      config: {
        ...setupA.config,
        platformId: 'jk',
        trimId: 'jk-sport',
        engineId: '3.8-v6',
        transmissionId: '42rle',
        transmission: rle42,
        axleRatio: 3.73,
      },
    };

    const manualRpmHtml = renderToStaticMarkup(
      <RpmChart transmission={d478} scenarios={[manualSetup]} activeIndex={0} />
    );
    expect(manualRpmHtml).toContain('Highway 5-6');
    expect(manualRpmHtml).toContain('Passing 3-4');

    const manualResultsHtml = renderToStaticMarkup(
      <ResultsGrid scenarios={[manualSetup]} activeIndex={0} />
    );
    expect(manualResultsHtml).toContain('70 MPH (5th / 6th)');

    const mixedResultsHtml = renderToStaticMarkup(
      <ResultsGrid scenarios={[manualSetup, jk4SpSetup]} activeIndex={0} />
    );
    expect(mixedResultsHtml).toContain('70 MPH (Top 2 Gears)');

    const mixedGearTableHtml = renderToStaticMarkup(
      <GearTable scenarios={[manualSetup, jk4SpSetup]} activeIndex={0} />
    );
    expect(mixedGearTableHtml).toContain('3.8L V6 (JK)');
    expect(mixedGearTableHtml).toContain('6-Spd');
    expect(mixedGearTableHtml).toContain('4-Spd');
    expect(mixedGearTableHtml).toContain('6th');
    expect(mixedGearTableHtml).toContain('5.13');
    expect(mixedGearTableHtml).toContain('2.84');
    expect(mixedGearTableHtml).toContain('0.72');
    expect(mixedGearTableHtml).not.toContain('5.13:1');

    const tableContainer = document.createElement('div');
    tableContainer.innerHTML = mixedGearTableHtml;
    const rows = Array.from(tableContainer.querySelectorAll('tbody tr'));
    const firstGearRatioCell = rows[0].querySelectorAll('td')[1];
    expect(firstGearRatioCell.textContent).toContain('5.13');
    expect(firstGearRatioCell.textContent).toContain('2.84');
    const sixthGearRatioCell = rows[5].querySelectorAll('td')[1];
    expect(sixthGearRatioCell.textContent).toContain('0.72');
    expect(sixthGearRatioCell.textContent).toContain('—');
  });

  it('renders segmented circular gear pill outlines for overlapping setups across 8-, 6-, and 4-speed transmissions', () => {
    const d478 = {
      ...jeepData.transmissions.find((t) => t.id === 'd478'),
      tcaseLowRatio: 4.0,
    };
    const rle42 = {
      ...jeepData.transmissions.find((t) => t.id === '42rle'),
      tcaseLowRatio: 2.72,
    };
    const threeSetups = [
      setupA,
      {
        title: 'Setup B',
        config: { ...setupA.config, transmissionId: 'd478', transmission: d478, engineId: '3.6-v6' },
      },
      {
        title: 'Setup C',
        config: { ...setupA.config, platformId: 'jk', transmissionId: '42rle', transmission: rle42, engineId: '3.8-v6' },
      },
    ];

    const checkSegments = (html) => {
      const container = document.createElement('div');
      container.innerHTML = html;
      for (let g = 1; g <= 8; g++) {
        const pill = container.querySelector(`[data-gear-pill="${g}"]`);
        expect(pill).not.toBeNull();
        const segGroup = pill.querySelector('[data-ring-segments]');
        expect(segGroup).not.toBeNull();
        const expected = g <= 4 ? '3' : g <= 6 ? '2' : '1';
        expect(segGroup.getAttribute('data-ring-segments')).toBe(expected);
        if (g <= 4) {
          const strokes = Array.from(segGroup.querySelectorAll('circle')).map((c) =>
            c.getAttribute('stroke')
          );
          expect(strokes).toEqual(['#D9F95B', '#38BDF8', '#FB7185']);
        }
      }
    };

    checkSegments(
      renderToStaticMarkup(
        <RpmChart transmission={transmission} scenarios={threeSetups} activeIndex={0} />
      )
    );
    checkSegments(
      renderToStaticMarkup(
        <WheelTorqueChart transmission={transmission} scenarios={threeSetups} activeIndex={0} />
      )
    );
  });

  it('renders proportional multi-engine torque silhouettes in RpmChart', () => {
    const pentastarSetup = {
      title: 'Setup A',
      config: { ...setupA.config, engineId: '3.6-v6' },
    };
    const dieselSetup = {
      title: 'Setup B',
      config: { ...setupA.config, engineId: '3.0-diesel' },
    };

    const html = renderToStaticMarkup(
      <RpmChart transmission={transmission} scenarios={[pentastarSetup, dieselSetup]} activeIndex={0} />
    );
    expect(html).toContain('260 lb-ft peak');
    expect(html).toContain('442 lb-ft peak');
    expect(html).toContain('Setup A · 3.6L Pentastar');
    expect(html).toContain('Setup B · 3.0L EcoDiesel');

    const container = document.createElement('div');
    container.innerHTML = html;
    const sil = container.querySelector('[data-testid="torque-silhouette"]');
    const circles = Array.from(sil.querySelectorAll('circle'));
    const dieselPeakX = Number(circles[0].getAttribute('cx'));
    const gasPeakX = Number(circles[1].getAttribute('cx'));
    expect(dieselPeakX).toBeGreaterThan(gasPeakX);
  });

  it('supports Engine Dyno mode in WheelTorqueChart comparing multiple engines across RPM ticks', () => {
    const pentastarSetup = {
      title: 'Setup A',
      config: { ...setupA.config, engineId: '3.6-v6' },
    };
    const dieselSetup = {
      title: 'Setup B',
      config: { ...setupA.config, engineId: '3.0-diesel' },
    };

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <WheelTorqueChart
          transmission={transmission}
          scenarios={[pentastarSetup, dieselSetup]}
          activeIndex={0}
        />
      );
    });

    const dynoBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === 'Engine Dyno'
    );
    expect(dynoBtn).not.toBeUndefined();
    act(() => {
      dynoBtn.click();
    });

    expect(container.textContent).toContain('Crank torque (lb-ft) vs engine RPM.');
    expect(container.textContent).toContain('260 lb-ft');
    expect(container.textContent).toContain('442 lb-ft');
    expect(container.textContent).toContain('1000');
    expect(container.textContent).toContain('6000');

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('makes GearTable and ResultsGrid headers sticky on window scroll with horizontal-overflow fallback clamping', () => {
    const gearHtml = renderToStaticMarkup(
      <GearTable scenarios={[setupA, setupB]} activeIndex={0} />
    );
    expect(gearHtml).toContain('sticky top-0');
    expect(gearHtml).toContain('border-separate border-spacing-0');
    expect(gearHtml).toContain('overflow-clip');
    expect(gearHtml).not.toContain('overflow-hidden');

    const resultsHtml = renderToStaticMarkup(
      <ResultsGrid scenarios={[setupA, setupB]} activeIndex={0} />
    );
    expect(resultsHtml).toContain('sticky top-0');
    expect(resultsHtml).toContain('border-separate border-spacing-0');
    expect(resultsHtml).toContain('overflow-clip');
    expect(resultsHtml).not.toContain('overflow-hidden');

    // Test horizontal-overflow scroll translation & bottom-edge clamping
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(<GearTable scenarios={[setupA, setupB]} activeIndex={0} />);
    });

    const table = container.querySelector('table');
    const wrapper = table.parentElement;
    const thead = table.querySelector('thead');

    Object.defineProperty(wrapper, 'clientWidth', { configurable: true, value: 320 });
    Object.defineProperty(table, 'scrollWidth', { configurable: true, value: 640 });
    Object.defineProperty(thead, 'offsetHeight', { configurable: true, value: 50 });

    let rect = { top: -120, bottom: 280, height: 400 };
    table.getBoundingClientRect = () => rect;

    act(() => {
      window.dispatchEvent(new Event('resize'));
      window.dispatchEvent(new Event('scroll'));
    });
    expect(thead.style.transform).toBe('translate3d(0, 120px, 0)');

    // Past the bottom of the table: clamped at height - theadHeight (400 - 50 = 350)
    rect = { top: -380, bottom: 20, height: 400 };
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(thead.style.transform).toBe('translate3d(0, 350px, 0)');

    // Above the table again: cleared
    rect = { top: 80, bottom: 480, height: 400 };
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(thead.style.transform).toBe('');

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('supports interactive compare flow, Gear Breakdown speed toggles, Guide drawer, mobile drawer, and chart hover tooltip', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(<App />);
    });

    // Verify no ancestor of <aside> has overflow-hidden or overflow-x-hidden
    const aside = container.querySelector('aside');
    expect(aside).not.toBeNull();
    let parent = aside.parentElement;
    while (parent && parent !== document.body) {
      expect(parent.className).not.toMatch(/overflow-x?-hidden/);
      parent = parent.parentElement;
    }

    // Test chart hover snapping & left-flip above 65 MPH
    const svg = aside.parentElement.querySelector('svg[viewBox="0 0 880 390"]');
    expect(svg).not.toBeNull();
    svg.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 880,
      height: 390,
      right: 880,
      bottom: 390,
    });

    // Hover at ~80 MPH (padding.left=46, plotW=816 => x = 46 + 0.8 * 816 = 698.8)
    act(() => {
      svg.dispatchEvent(
        new MouseEvent('mousemove', { bubbles: true, clientX: 699, clientY: 240 })
      );
    });
    expect(container.textContent).toContain('80 MPH');

    // Add Setup B via + Compare
    const compareBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('+ Compare')
    );
    act(() => {
      compareBtn.click();
    });
    expect(container.textContent).toContain('Setup B');

    // Switch to Wheel Torque tab and verify KPI & chart render
    const torqueTabBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === 'Wheel Torque'
    );
    expect(torqueTabBtn).not.toBeUndefined();
    act(() => {
      torqueTabBtn.click();
    });
    expect(container.textContent).toContain('lb-ft @ 70 MPH');
    expect(container.textContent).toContain('3.6L Pentastar V6 (approx. crank)');

    // Switch to Gear Breakdown and toggle 80 MPH
    const gearTabBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === 'Gear Breakdown'
    );
    act(() => {
      gearTabBtn.click();
    });
    expect(container.textContent).toContain('Usable speed ranges');

    const mph80Btn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === '80'
    );
    act(() => {
      mph80Btn.click();
    });
    expect(container.textContent).toContain('80 MPH');

    // Open GuideDrawer via Hero Guide button
    const guideBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === 'Guide'
    );
    act(() => {
      guideBtn.click();
    });
    expect(container.textContent).toContain('Jeep JL & JT Gearing Guide');

    // Open animated mobile slide-up drawer & fading backdrop
    const mobileDrawer = container.querySelector('[data-testid="mobile-setup-drawer"]');
    const mobileBackdrop = container.querySelector('[data-testid="mobile-drawer-backdrop"]');
    expect(mobileDrawer).not.toBeNull();
    expect(mobileBackdrop).not.toBeNull();
    expect(mobileDrawer.className).toContain('translate-y-[calc(100%+3.5rem)]');
    expect(mobileBackdrop.className).toContain('opacity-0');

    const editBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === 'Edit'
    );
    act(() => {
      editBtn.click();
    });
    expect(mobileDrawer.className).toContain('translate-y-0');
    expect(mobileBackdrop.className).toContain('opacity-100');
    expect(container.textContent).toContain('Configure Setups');

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});
