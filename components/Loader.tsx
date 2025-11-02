
import React from 'react';

export const Loader: React.FC = () => {
  return (
    <div className="flex justify-center items-center py-8">
      <div className="w-12 h-12 border-4 border-t-purple-600 border-gray-200 dark:border-gray-600 rounded-full animate-spin"></div>
    </div>
  );
};
