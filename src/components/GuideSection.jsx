import React from 'react';

const GuideSection = () => {
  return (
    <section className="max-w-4xl mx-auto px-4 py-12 border-t border-gray-200">
      <h2 className="text-3xl font-bold text-gray-900 mb-6">Jeep JL & JT Gearing Guide</h2>
      <p className="text-lg text-gray-700 mb-8">
        Finding the right gear ratio for your Jeep Wrangler (JL) or Gladiator (JT) is essential for optimizing both highway cruising and off-road crawling.
      </p>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Common Axle Ratios</h3>
          <ul className="space-y-2 text-gray-600">
            <li><strong>Stock Ratios:</strong> Typically 3.73 or 4.10 depending on trim.</li>
            <li><strong>35-inch Tires:</strong> 3.73 or 4.10 are often sufficient for maintaining highway speeds.</li>
            <li><strong>37-inch Tires:</strong> 4.56 or 4.88 ratios are recommended to compensate for increased diameter and maintain engine RPM.</li>
            <li><strong>39-inch Tires:</strong> Consider 4.88 or higher for optimal performance and torque.</li>
          </ul>
        </div>

        <div>
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Why Gear Ratios Matter</h3>
          <p className="text-gray-600 leading-relaxed">
            Changing your tire size impacts your effective gear ratio. Larger tires decrease the effective gear ratio, which can lead to lower RPMs at highway speeds and reduced low-end torque. Re-gearing helps bring these values back into the optimal range for your 8-speed transmission, ensuring better fuel economy and a more enjoyable driving experience on and off the road.
          </p>
        </div>
      </div>

      <div className="mt-12 p-6 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-medium text-gray-800 mb-2">Quick Reference Table</h3>
        <p className="text-sm text-gray-500 mb-4">Typical recommendations for Jeep JL/JT models:</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="border-b border-gray-300">
              <tr>
                <th className="pb-2">Tire Size</th>
                <th className="pb-2">Recommended Ratio</th>
                <th className="pb-2">Primary Benefit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="py-2">35" Tires</td>
                <td className="py-2">3.73 - 4.10</td>
                <td className="py-2">Maintains stock feel</td>
              </tr>
              <tr>
                <td className="py-2">37" Tires</td>
                <td className="py-2">4.56 - 4.88</td>
                <td className="py-2">Optimizes torque/RPM</td>
              </tr>
              <tr>
                <td className="py-2">39"+ Tires</td>
                <td className="py-2">4.88+</td>
                <td className="py-2">Maximum crawling power</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default GuideSection;
