'use client';

import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronUp, 
  RefreshCw
} from 'lucide-react';
import { isWindows } from '@/utils/platform';

interface TopNavigationBarProps {
  currentPath: string;
  onNavigate: (action: 'back' | 'forward' | 'up' | 'refresh') => void;
  className?: string;
}

const TopNavigationBar: React.FC<TopNavigationBarProps> = ({
  currentPath,
  onNavigate,
  className = ''
}) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const pathParts = currentPath.split(/[\\/]/).filter(Boolean);
  const displayPath = pathParts.length > 0 ? pathParts.join(' > ') : currentPath;

  return (
    <div className={`bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 ${className}`}>
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onNavigate('back')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            title="Back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('forward')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            title="Forward"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('up')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            title="Up"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('refresh')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 mx-4">
          <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-1">
            <svg className="w-4 h-4 text-gray-500 dark:text-gray-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
            </svg>
            <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
              {isClient && isWindows() && currentPath === '\\' ? 'This PC' : 
               isClient && isWindows() ? `This PC &gt; ${displayPath}` : 
               displayPath}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default TopNavigationBar;
