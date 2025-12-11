'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileText, Image, Download, ZoomIn, ZoomOut, RotateCw, Maximize2, AlertCircle, ExternalLink } from 'lucide-react';
import { FileItem, DocumentPreviewProps } from '@/types/dms';

const DocumentPreview: React.FC<DocumentPreviewProps> = ({ item, className = '' }) => {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (item && item.type === 'file') {
      loadFile(item);
    } else {
      setFileUrl(null);
    }
  }, [item]);

  const loadFile = async (fileItem: FileItem) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/filesystem?path=${encodeURIComponent(fileItem.path)}&action=read`);
      
      if (!response.ok) {
        throw new Error('Failed to load file');
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setFileUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const toggleFullscreen = () => setIsFullscreen(prev => !prev);

  const isImageFile = (fileItem: FileItem): boolean => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp'];
    return imageExtensions.includes(fileItem.extension?.toLowerCase() || '');
  };

  const isPdfFile = (fileItem: FileItem): boolean => {
    return fileItem.extension?.toLowerCase() === '.pdf';
  };

  const canPreview = (fileItem: FileItem): boolean => {
    return isImageFile(fileItem) || isPdfFile(fileItem) || fileItem.type === 'file';
  };

  const handleDownload = () => {
    if (fileUrl && item) {
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = item.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  useEffect(() => {
    return () => {
      if (fileUrl) {
        URL.revokeObjectURL(fileUrl);
      }
    };
  }, [fileUrl]);

  if (!item) {
    return (
      <div className={`h-full flex items-center justify-center text-gray-500 dark:text-gray-400 ${className}`}>
        <div className="text-center">
          <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium">No document selected</p>
          <p className="text-sm">Select a file to preview it here</p>
        </div>
      </div>
    );
  }

  if (item.type === 'folder') {
    return (
      <div className={`h-full flex items-center justify-center text-gray-500 dark:text-gray-400 ${className}`}>
        <div className="text-center">
          <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium">Folder selected</p>
          <p className="text-sm">Select a file to preview its contents</p>
        </div>
      </div>
    );
  }

  if (!canPreview(item)) {
    return (
      <div className={`h-full flex items-center justify-center text-gray-500 dark:text-gray-400 ${className}`}>
        <div className="text-center">
          <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium">Preview not available</p>
          <p className="text-sm">This file type cannot be previewed</p>
          <p className="text-xs text-gray-400 mt-2">
            Supported: PDF, JPG, PNG, GIF, BMP, SVG, WEBP
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`h-full flex items-center justify-center ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400">Loading document...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`h-full flex items-center justify-center text-red-600 dark:text-red-400 ${className}`}>
        <div className="text-center">
          <AlertCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium">Error loading document</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!fileUrl) {
    return (
      <div className={`h-full flex items-center justify-center text-gray-500 dark:text-gray-400 ${className}`}>
        <div className="text-center">
          <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium">No file loaded</p>
        </div>
      </div>
    );
  }

  const previewContent = (
    <div className={`h-full flex flex-col ${isFullscreen ? 'fixed inset-0 z-50 bg-white dark:bg-gray-900' : ''}`}>
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-2">
          <h3 className="font-medium text-gray-800 dark:text-gray-200 truncate max-w-xs" title={item.name}>
            {item.name}
          </h3>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {isPdfFile(item) ? 'PDF Document' : isImageFile(item) ? 'Image' : 'File'}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
            aria-label="Download"
          >
            <Download className="w-4 h-4" />
          </button>
          
          <button
            onClick={() => window.open(fileUrl, '_blank')}
            className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
            aria-label="Open in new tab"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
          
          <button
            onClick={toggleFullscreen}
            className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden bg-gray-100 dark:bg-gray-900">
        {isImageFile(item) ? (
          <div className="h-full flex items-center justify-center p-4">
            <img
              src={fileUrl}
              alt={item.name}
              className="max-w-full max-h-full object-contain shadow-lg rounded"
            />
          </div>
        ) : (
          <iframe
            src={fileUrl}
            className="w-full h-full border-0"
            title={`Preview of ${item.name}`}
            onError={() => {
              
            }}
          />
        )}
      </div>
    </div>
  );

  return (
    <div className={`h-full ${className}`}>
      {previewContent}
    </div>
  );
};

export default DocumentPreview;
