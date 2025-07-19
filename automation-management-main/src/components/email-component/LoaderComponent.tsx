import React, { useEffect, useState } from 'react';

/**
 * Modern minimalist loading component using Radix UI and Tailwind
 */
const LoaderComponent = () => {
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('Getting things ready');

  // Dynamic loading messages
  const loadingMessages = [
    'Getting Editor ready',
    'Almost there',
    'Finalizing details',
    'Just a moment'
  ];

  // Simulate loading progress with dynamic text updates
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(oldProgress => {
        const newProgress = Math.min(oldProgress + Math.random() * 2.5, 99);
        // Update loading text based on progress
        if (newProgress > 75) {
          setLoadingText(loadingMessages[3]);
        } else if (newProgress > 50) {
          setLoadingText(loadingMessages[2]);
        } else if (newProgress > 25) {
          setLoadingText(loadingMessages[1]);
        } else {
          setLoadingText(loadingMessages[0]);
        }
        return newProgress;
      });
    }, 120);
    return () => {
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="flex justify-center items-center h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      <div className="w-full max-w-sm shadow-lg border-0 bg-white/80 backdrop-blur-sm rounded-xl">
        <div className="text-center py-8 px-2">
          <div className="flex flex-col items-center space-y-8 w-full">
            {/* Modern SVG spinner */}
            <div className="relative flex flex-col items-center">
              <svg className="animate-spin h-8 w-8 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              <div className="absolute inset-0 rounded-full bg-indigo-500/10 animate-pulse"></div>
              <div className="mt-6 text-lg font-medium text-gray-800">{loadingText}</div>
            </div>
            {/* Sleek progress indicator */}
            <div className="w-full px-4">
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-2 bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-200"
                  style={{ width: `${Math.round(progress)}%` }}
                />
              </div>
              <div className="text-xs mt-3 block font-light tracking-wide text-gray-500">
                {Math.round(progress)}% complete
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoaderComponent;