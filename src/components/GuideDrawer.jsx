import React, { useEffect } from 'react';

const GuideDrawer = ({ isOpen, onClose }) => {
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
            <h2 className="text-lg font-bold text-white">Jeep JL &amp; JT Gearing Guide</h2>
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
            <p className="text-sm text-slate-300 leading-relaxed">
              Finding the right axle gear ratio for your Jeep Wrangler (JL) or Gladiator (JT) balances
              effortless 8th-gear highway cruising (1500–2500 RPM) with controlled off-road 4-Low crawling.
            </p>

            <div className="space-y-3">
              <h3 className="text-base font-semibold text-white">Common Axle Ratios</h3>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>
                  <strong className="text-white font-semibold">Stock (31.5&quot;–33&quot;):</strong>{' '}
                  3.45, 3.73, or 4.10 depending on Sport, Mojave, or Rubicon trim.
                </li>
                <li>
                  <strong className="text-white font-semibold">35&quot; Tires:</strong>{' '}
                  4.10 or 4.56 keeps 8th gear usable on highway grades.
                </li>
                <li>
                  <strong className="text-white font-semibold">37&quot; Tires:</strong>{' '}
                  4.56 or 4.88 restores factory torque multiplication and shift behavior.
                </li>
                <li>
                  <strong className="text-white font-semibold">39&quot;+ Tires:</strong>{' '}
                  5.13 or 5.38 maximizes mechanical leverage for heavy wheel/tire setups.
                </li>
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
              <h3 className="text-sm font-semibold text-white mb-1">Quick Reference (8-Speed Auto)</h3>
              <p className="text-xs text-slate-400 mb-3">Target 70 MPH cruise window in 8th gear:</p>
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
                    <tr>
                      <td className="py-2 font-mono text-white">35&quot;</td>
                      <td className="py-2 font-mono text-[#D9F95B]">4.10 – 4.56</td>
                      <td className="py-2">Maintains stock feel</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-mono text-white">37&quot;</td>
                      <td className="py-2 font-mono text-[#D9F95B]">4.56 – 4.88</td>
                      <td className="py-2">Holds 8th gear on grades</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-mono text-white">39&quot;+</td>
                      <td className="py-2 font-mono text-[#D9F95B]">5.13 – 5.38</td>
                      <td className="py-2">Maximum crawl &amp; tow torque</td>
                    </tr>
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
