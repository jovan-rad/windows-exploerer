'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChevronRight, ChevronDown, Folder, FolderOpen, File, FileText, Image, FileImage, HardDrive } from 'lucide-react';
import { FileItem, TreeBrowserProps } from '@/types/dms';
import { isWindows, isDriveLetter, getAvailableWindowsDrives, formatFileSize, formatPathForDisplay } from '@/utils/platform';

const TreeBrowser: React.FC<TreeBrowserProps> = ({
  rootPath,
  onItemSelect,
  selectedItem,
  className = ''
}) => {
  const [treeData, setTreeData] = useState<FileItem[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedItem, setFocusedItem] = useState<string | null>(null);
  const [isWindowsOS, setIsWindowsOS] = useState(false);

  const loadDirectory = useCallback(async (nodeId: string = '-root-') => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`/api/filesystem?action=list&nodeId=${encodeURIComponent(nodeId)}&skipCount=0&maxItems=100`);
      
      if (!response.ok) {
        throw new Error('Failed to load directory');
      }
      
      const data = await response.json();
      return data.items as FileItem[];
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setIsWindowsOS(isWindows());
  }, []);

  const getWindowsDrivesList = async (): Promise<FileItem[]> => {
    const drives = await getAvailableWindowsDrives();
    return drives.map(drivePath => ({
      name: `${drivePath.charAt(0)}:`,
      path: drivePath,
      type: 'folder' as const,
      modified: new Date(),
      created: new Date(),
      isDirectory: true,
      isHidden: false,
    }));
  };

  const loadRootDirectory = useCallback(async () => {
    if (isWindowsOS && (rootPath === '\\' || rootPath === 'C:\\' || rootPath.endsWith(':\\'))) {
      const drives = await getWindowsDrivesList();
      setTreeData(drives);
    } else {
      const items = await loadDirectory('-root-');
      setTreeData(items);
    }
  }, [loadDirectory, isWindowsOS]);

  useEffect(() => {
    loadRootDirectory();
  }, [loadRootDirectory]);

  const toggleFolder = async (folder: FileItem) => {
    const folderId = folder.alfrescoId || folder.path;
    const isExpanded = expandedFolders.has(folderId);
    
    if (isExpanded) {
      setExpandedFolders(prev => {
        const newSet = new Set(prev);
        newSet.delete(folderId);
        return newSet;
      });
    } else {
      const children = await loadDirectory(folderId);
      setExpandedFolders(prev => new Set(prev).add(folderId));
      
      setTreeData(prev => updateTreeWithChildren(prev, folderId, children));
    }
  };

  const updateTreeWithChildren = (items: FileItem[], targetId: string, children: FileItem[]): FileItem[] => {
    return items.map(item => {
      const itemId = item.alfrescoId || item.path;
      if (itemId === targetId && item.type === 'folder') {
        return { ...item, children };
      }
      if (item.children) {
        return { ...item, children: updateTreeWithChildren(item.children, targetId, children) };
      }
      return item;
    });
  };

  const getFileIcon = (item: FileItem) => {
    if (item.type === 'folder') {
      if (isDriveLetter(item.path)) {
        return HardDrive;
      }
      const itemId = item.alfrescoId || item.path;
      return expandedFolders.has(itemId) ? FolderOpen : Folder;
    }
    
    const ext = item.extension?.toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp'].includes(ext || '')) {
      return Image;
    }
    if (['.pdf', '.txt', '.md', '.doc', '.docx'].includes(ext || '')) {
      return FileText;
    }
    return File;
  };

  const handleKeyDown = (e: React.KeyboardEvent, item: FileItem) => {
    switch (e.key) {
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (item.type === 'folder') {
          toggleFolder(item);
        }
        onItemSelect(item);
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (item.type === 'folder' && !expandedFolders.has(item.path)) {
          toggleFolder(item);
        }
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (item.type === 'folder' && expandedFolders.has(item.path)) {
          toggleFolder(item);
        }
        break;
    }
  };

  const renderTreeItem = (item: FileItem, level: number = 0) => {
    const Icon = getFileIcon(item);
    const itemId = item.alfrescoId || item.path;
    const isExpanded = expandedFolders.has(itemId);
    const isSelected = selectedItem?.alfrescoId === item.alfrescoId || selectedItem?.path === item.path;
    const hasChildren = item.type === 'folder' && item.children && item.children.length > 0;

    return (
      <div>
        <div
          className={`
            flex items-center gap-2 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer
            ${isSelected ? 'bg-blue-100 dark:bg-blue-900' : ''}
            ${item.isHidden ? 'opacity-60' : ''}
          `}
          style={{ paddingLeft: `${level * 20 + 8}px` }}
          onClick={() => {
            if (item.type === 'folder') {
              toggleFolder(item);
            }
            onItemSelect(item);
          }}
          role="treeitem"
          aria-expanded={item.type === 'folder' ? isExpanded : undefined}
          aria-selected={isSelected}
          tabIndex={0}
          onKeyDown={(e) => handleKeyDown(e, item)}
        >
          {item.type === 'folder' && (
            <button
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
              onClick={(e) => {
                e.stopPropagation();
                toggleFolder(item);
              }}
              aria-label={isExpanded ? 'Collapse folder' : 'Expand folder'}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          )}
          
          {item.type === 'folder' && !hasChildren && (
            <div className="w-6" />
          )}
          
          <Icon className="w-4 h-4 flex-shrink-0" />
          
          <span className="flex-1 truncate" title={item.name}>
            {item.name}
          </span>
          
          {item.type === 'file' && item.size !== undefined && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {formatFileSize(item.size)}
            </span>
          )}
        </div>
        
        {item.type === 'folder' && isExpanded && item.children && (
          <div role="group">
            {item.children.map((child: FileItem) => (
              <div key={child.alfrescoId || child.path || child.name}>
                {renderTreeItem(child, level + 1)}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (error) {
    return (
      <div className={`p-4 text-red-600 dark:text-red-400 ${className}`}>
        <p>Error loading directory: {error}</p>
        <button
          onClick={loadRootDirectory}
          className="mt-2 px-3 py-1 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={`h-full overflow-auto border-r border-gray-200 dark:border-gray-700 ${className}`}>
      <div className="p-2 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          File Browser
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate" title={rootPath}>
          {isWindowsOS && rootPath === '\\' ? 'This PC' : formatPathForDisplay(rootPath)}
        </p>
        {isWindowsOS && (rootPath === '\\' || rootPath.endsWith(':\\')) && (
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
            This PC
          </p>
        )}
      </div>
      
      <div 
        role="tree" 
        className="py-2"
        aria-label="File browser tree"
        aria-live="polite"
        aria-busy={loading}
      >
        {loading ? (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400" role="status" aria-live="polite">
            Loading files...
          </div>
        ) : (
          treeData.map(item => (
            <div key={item.alfrescoId || item.path || item.name}>
              {renderTreeItem(item, 0)}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TreeBrowser;
