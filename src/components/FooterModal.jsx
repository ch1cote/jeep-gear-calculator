import React, { useState } from 'react';

const FooterModal = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const toggleModal = () => setIsModalOpen(!isModalOpen);

  return (
    <footer className="py-8 px-4 text-center text-gray-600 bg-gray-50 border-t">
      <div className="max-w-4xl mx-auto">
        <p className="mb-4">© {new Date().getFullYear()} Jeep Gear Calculator</p>
        <div className="flex justify-center gap-4 mb-6">
          <a href="#" target="_blank" rel="noopener noreferrer" className="hover:text-yellow-600 transition-colors">
            Buy Me a Coffee
          </a>
          <a href="#" target="_blank" rel="noopener noreferrer" className="hover:text-red-500 transition-colors">
            Ko-fi
          </a>
        </div>
        <button
          onClick={toggleModal}
          className="text-sm underline hover:text-gray-900"
        >
          About & Privacy
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold">About & Privacy</h2>
              <button onClick={toggleModal} className="text-gray-500 hover:text-black text-2xl">&times;</button>
            </div>
            <div className="text-gray-700 space-y-4 text-sm">
              <p>
                The Jeep Gear Calculator is a tool designed to help enthusiasts calculate their gear configurations easily.
              </p>
              <p>
                We do not collect any personal data through this application. Any donations made via the links above are used solely to support the development of this tool.
              </p>
              <p>
                Privacy: This is a client-side application. No data is sent to any server unless you click on a donation link.
              </p>
            </div>
            <button
              onClick={toggleModal}
              className="mt-6 w-full bg-gray-800 text-white py-2 rounded hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};

export default FooterModal;
