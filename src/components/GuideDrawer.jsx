import React, { useEffect } from 'react';

const GUIDE_CONTENT = {
  Jeep: {
    title: 'Jeep JL & JT Gearing Guide',
    intro:
      'Finding the right axle gear ratio for your Jeep Wrangler (JK, JL) or Gladiator (JT) balances effortless top-gear highway cruising (1500–2500 RPM) with controlled off-road 4-Low crawling.',
    ratios: [
      ['Stock (31.5"–33"):', '3.45, 3.73, or 4.10 depending on Sport, Mojave, or Rubicon trim.'],
      ['35" Tires:', '4.10 or 4.56 keeps 8th gear usable on highway grades.'],
      ['37" Tires:', '4.56 or 4.88 restores factory torque multiplication and shift behavior.'],
      ['39"+ Tires:', '5.13 or 5.38 maximizes mechanical leverage for heavy wheel/tire setups.'],
    ],
    refTitle: 'Quick Reference (8-Speed Auto)',
    refSubtitle: 'Target 70 MPH cruise window in 8th gear:',
    refRows: [
      ['35"', '4.10 – 4.56', 'Maintains stock feel'],
      ['37"', '4.56 – 4.88', 'Holds 8th gear on grades'],
      ['39"+', '5.13 – 5.38', 'Maximum crawl & tow torque'],
    ],
  },
  Toyota: {
    title: 'Toyota Tacoma Gearing Guide',
    intro:
      'Tacomas ship with tall gearing for fuel economy: 3rd Gen (2016–2023) 3.5L V6 trucks use 3.91 (auto) or 4.30 (manual), while 4th Gen (2024+) 2.4L turbo trucks use 3.58 with the AL80F 8-speed. Bigger tires quickly push top-gear cruise RPM below the torque band, so regearing restores passing power and 4-Low crawl control (2.57:1 transfer case).',
    ratios: [
      ['Stock 30.6"–32.6":', '3.58, 3.91, or 4.30 depending on generation and transmission.'],
      ['33" Tires:', '4.56 or 4.88 restores factory acceleration and keeps top gear usable.'],
      ['35" Tires:', '4.88 or 5.29 maximizes torque multiplication and crawl ratio.'],
    ],
    refTitle: 'Quick Reference (Tacoma)',
    refSubtitle: 'Target 70 MPH cruise window in top gear:',
    refRows: [
      ['32"–33"', '4.56 – 4.88', 'Restores stock feel'],
      ['34"–35"', '4.88 – 5.29', 'Holds top gear on grades'],
      ['35"+', '5.29', 'Maximum crawl & tow torque'],
    ],
  },
};

const GuideDrawer = ({ isOpen, onClose, activeMake = 'Jeep' }) => {
  const content = GUIDE_CONTENT[activeMake] || GUIDE_CONTENT.Jeep;
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Gearing Guide"
        className="fixed inset-y-0 right-0 z-50 flex max-w-full"
      >
        <div className="w-screen max-w-md bg-[#10121A] text-slate-200 border-l border-white/10 shadow-2xl flex flex-col">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">{content.title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none"
              aria-label="Close drawer"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            <div className="p-4 bg-[#181B26] border border-white/10 rounded-2xl space-y-3">
              <h3 className="text-sm font-semibold text-white">How to Use This Calculator</h3>
              <ol className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-[#D9F95B] text-[#0B0D12] font-bold text-[11px] flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    <strong className="text-white font-semibold">Configure Your Rig:</strong>{' '}
                    Select platform/trim (<strong className="text-slate-200">Change</strong> in the left rail or{' '}
                    <strong className="text-slate-200">Edit</strong> on mobile),{' '}
                    <strong className="text-slate-200">Engine</strong>,{' '}
                    <strong className="text-slate-200">Transmission</strong>,{' '}
                    <strong className="text-slate-200">Axle Ratio</strong>, and measured{' '}
                    <strong className="text-slate-200">Actual Tire</strong> diameter.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-[#D9F95B] text-[#0B0D12] font-bold text-[11px] flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    <strong className="text-white font-semibold">Compare Setups (+ Compare):</strong>{' '}
                    Add up to 5 color-coded setups (<strong className="text-slate-200">Setup A</strong>,{' '}
                    <strong className="text-slate-200">Setup B</strong>, &hellip;) to see live RPM, torque,
                    and crawl ratio deltas against Setup A.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-[#D9F95B] text-[#0B0D12] font-bold text-[11px] flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    <strong className="text-white font-semibold">Switch Analysis Views:</strong>{' '}
                    Toggle <strong className="text-slate-200">RPM Chart</strong> (emerald 1500–2500 RPM cruise band
                    + left engine torque silhouettes), <strong className="text-slate-200">Wheel Torque</strong>{' '}
                    (Wheel lb-ft, Road Thrust lbs, and Engine Dyno), and{' '}
                    <strong className="text-slate-200">Gear Breakdown</strong> (55–80 MPH toggles + stacked
                    ratios + 4-Low @ 1k RPM).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-[#D9F95B] text-[#0B0D12] font-bold text-[11px] flex items-center justify-center shrink-0">
                    4
                  </span>
                  <span>
                    <strong className="text-white font-semibold">Filter Gears &amp; Read Overlap Rings:</strong>{' '}
                    Use gear presets or tap gear pills (<strong className="text-slate-200">1–8</strong>)—multi-color
                    ring segments show which setups share each gear across 4/5/6/8-speed gearboxes; hover charts for
                    snapped MPH/RPM readouts.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-[#D9F95B] text-[#0B0D12] font-bold text-[11px] flex items-center justify-center shrink-0">
                    5
                  </span>
                  <span>
                    <strong className="text-white font-semibold">Bookmark &amp; Share:</strong>{' '}
                    Active setup parameters sync automatically to the URL query string.
                  </span>
                </li>
              </ol>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{content.intro}</p>

            <div className="space-y-3">
              <h3 className="text-base font-semibold text-white">Common Axle Ratios</h3>
              <ul className="space-y-2 text-sm text-slate-300">
                {content.ratios.map(([label, text]) => (
                  <li key={label}>
                    <strong className="text-white font-semibold">{label}</strong> {text}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-semibold text-white">Measured vs. Sidewall Tire Size</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Loaded radial tires typically measure 1.0&quot;–1.5&quot; shorter under vehicle weight than their
                nominal sidewall rating (e.g., a 37&quot; tire often measures ~35.8&quot;–36.3&quot;). Enter your
                measured tire height in <strong className="text-slate-200">Actual Tire</strong> for true road RPM.
              </p>
            </div>

            <div className="p-4 bg-[#181B26] border border-white/10 rounded-2xl">
              <h3 className="text-sm font-semibold text-white mb-1">{content.refTitle}</h3>
              <p className="text-xs text-slate-400 mb-3">{content.refSubtitle}</p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="border-b border-white/10 text-slate-400">
                    <tr>
                      <th className="pb-2 font-semibold">Tire Size</th>
                      <th className="pb-2 font-semibold">Recommended</th>
                      <th className="pb-2 font-semibold">Primary Benefit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {content.refRows.map(([tire, ratio, benefit]) => (
                      <tr key={tire}>
                        <td className="py-2 font-mono text-white">{tire}</td>
                        <td className="py-2 font-mono text-[#D9F95B]">{ratio}</td>
                        <td className="py-2">{benefit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default GuideDrawer;
