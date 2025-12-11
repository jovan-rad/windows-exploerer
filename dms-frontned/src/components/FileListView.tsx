'use client';

import React, { useState, useEffect } from 'react';
import { FileText, Image, File, Folder, Calendar, User, Tag, HardDrive, Shield, Plus, X } from 'lucide-react';
import { FileItem, FileAttributes } from '@/types/dms';
import { formatFileSize, formatDate, isWindows, isDriveLetter } from '@/utils/platform';
import useNodeMetadata from '@/hooks/useNodeMetadata';

interface FileListViewProps {
  items: FileItem[];
  selectedItem: FileItem | null;
  onItemSelect: (item: FileItem) => void;
  currentPath: string;
  className?: string;
  filterType: 'all' | 'files' | 'folders';
  onFilterChange: (filterType: 'all' | 'files' | 'folders') => void;
  sortBy: 'name' | 'date' | 'size' | 'type';
  sortOrder: 'asc' | 'desc';
  onSortChange: (sortBy: 'name' | 'date' | 'size' | 'type', sortOrder: 'asc' | 'desc') => void;
  onRefresh?: () => void;
  currentNodeId?: string;
}

const FileListView: React.FC<FileListViewProps> = ({
  items,
  selectedItem,
  onItemSelect,
  currentPath,
  className = '',
  filterType,
  onFilterChange,
  sortBy,
  sortOrder,
  onSortChange,
  onRefresh,
  currentNodeId = '-root-'
}) => {
  const [columnWidths, setColumnWidths] = useState({
    name: 0,
    dateModified: 150,
    type: 150,
    size: 150,
    dateCreated: 150
  });

  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderTitle, setNewFolderTitle] = useState('');
  const [newFolderDescription, setNewFolderDescription] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [createFolderError, setCreateFolderError] = useState<string | null>(null);

  const { metadata, loading: metadataLoading, error: metadataError } = useNodeMetadata(
    selectedItem?.alfrescoId || null,
    {
      include: 'aspectNames,properties,association,path,permissions'
    }
  );

  useEffect(() => {
    const savedWidths = localStorage.getItem('fileListView-columnWidths');
    if (savedWidths) {
      try {
        const parsedWidths = JSON.parse(savedWidths);
        setColumnWidths(prev => ({ ...prev, ...parsedWidths }));
      } catch (error) {
        
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('fileListView-columnWidths', JSON.stringify(columnWidths));
  }, [columnWidths]);

  const handleColumnResize = (column: keyof typeof columnWidths, newWidth: number) => {
    setColumnWidths(prev => ({
      ...prev,
      [column]: Math.max(150, Math.min(300, newWidth))
    }));
  };

  const getFileIcon = (item: FileItem) => {
    if (item.type === 'folder') {
      if (isDriveLetter(item.path)) {
        return HardDrive;
      }
      return Folder;
    }
    
    const ext = item.extension?.toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp'].includes(ext || '')) {
      return Image;
    }
    if (['.pdf', '.txt', '.md', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'].includes(ext || '')) {
      return FileText;
    }
    return File;
  };

  const getFileType = (item: FileItem): string => {
    if (item.type === 'folder') {
      return isDriveLetter(item.path) ? 'Drive' : 'Folder';
    }
    
    const ext = item.extension?.toLowerCase();
    const typeMap: Record<string, string> = {
      '.pdf': 'Adobe Acrobat Document',
      '.doc': 'Microsoft Word Document',
      '.docx': 'Microsoft Word Document',
      '.xls': 'Microsoft Excel Worksheet',
      '.xlsx': 'Microsoft Excel Worksheet',
      '.ppt': 'Microsoft PowerPoint Presentation',
      '.pptx': 'Microsoft PowerPoint Presentation',
      '.jpg': 'JPEG Image',
      '.jpeg': 'JPEG Image',
      '.png': 'PNG Image',
      '.gif': 'GIF Image',
      '.txt': 'Text Document',
      '.md': 'Markdown Document',
    };
    
    return typeMap[ext || ''] || 'File';
  };

  const sortedItems = [...items].sort((a, b) => {
    if (sortBy === 'size') {
      const comparison = (a.size || 0) - (b.size || 0);
      return sortOrder === 'asc' ? comparison : -comparison;
    }
    return 0;
  });

  const handleSort = (column: 'name' | 'date' | 'size' | 'type') => {
    if (sortBy === column) {
      onSortChange(column, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      onSortChange(column, 'asc');
    }
  };

  const getTotalSize = (): string => {
    const totalBytes = items
      .filter(item => item.type === 'file')
      .reduce((sum, item) => sum + (item.size || 0), 0);
    return formatFileSize(totalBytes);
  };

  const formatMetadataDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatMetadataFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      setCreateFolderError('Folder name is required');
      return;
    }

    setIsCreatingFolder(true);
    setCreateFolderError(null);

    try {
      const response = await fetch('/api/filesystem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'create-folder',
          nodeId: currentNodeId,
          name: newFolderName.trim(),
          nodeType: 'cm:folder',
          properties: {
            'cm:title': newFolderTitle.trim() || newFolderName.trim(),
            'cm:description': newFolderDescription.trim() || 'New folder'
          }
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create folder');
      }

      setShowCreateFolderModal(false);
      setNewFolderName('');
      setNewFolderTitle('');
      setNewFolderDescription('');
      setCreateFolderError(null);

      if (onRefresh) {
        onRefresh();
      }

    } catch (error) {
      console.error('Error creating folder:', error);
      setCreateFolderError(error instanceof Error ? error.message : 'Failed to create folder');
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleOpenCreateFolderModal = () => {
    setShowCreateFolderModal(true);
    setNewFolderName('');
    setNewFolderTitle('');
    setNewFolderDescription('');
    setCreateFolderError(null);
  };

  const handleCloseCreateFolderModal = () => {
    setShowCreateFolderModal(false);
    setNewFolderName('');
    setNewFolderTitle('');
    setNewFolderDescription('');
    setCreateFolderError(null);
  };

  const getSelectedSize = (): string => {
    if (selectedItem && selectedItem.type === 'file') {
      return formatFileSize(selectedItem.size || 0);
    }
    return '0 B';
  };

  return (
    <div className={`h-full flex flex-col bg-white dark:bg-gray-900 ${className}`}>
      <div className="flex-1 flex flex-col min-h-0">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            {currentPath.split(/[\\/]/).pop() || 'Files'}
          </h2>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {items.length} items
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenCreateFolderModal}
            className="flex items-center gap-1 px-3 py-1 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <Plus className="w-4 h-4" />
            New Folder
          </button>
          
          <span className="text-sm text-gray-600 dark:text-gray-400">Filter:</span>
          <select
            value={filterType}
            onChange={(e) => onFilterChange(e.target.value as 'all' | 'files' | 'folders')}
            className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Items</option>
            <option value="files">Files Only</option>
            <option value="folders">Folders Only</option>
          </select>
        </div>
      </div>

      <div className="flex items-center py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300">
        <button
          onClick={() => handleSort('name')}
          className="flex-1 flex items-center gap-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 px-2"
        >
          <span>Name</span>
          {sortBy === 'name' && (
            <span className="text-blue-600 dark:text-blue-400">
              {sortOrder === 'asc' ? '↑' : '↓'}
            </span>
          )}
        </button>
        
        <div 
          className="flex items-center text-left hover:bg-gray-100 dark:hover:bg-gray-700 px-2 relative group"
          style={{ width: `${columnWidths.dateModified}px` }}
        >
          <button
            onClick={() => handleSort('date')}
            className="flex-1 flex items-center gap-2"
          >
            <span>Date Modified</span>
            {sortBy === 'date' && (
              <span className="text-blue-600 dark:text-blue-400 ml-1">
                {sortOrder === 'asc' ? '↑' : '↓'}
              </span>
            )}
          </button>
          <div
            className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = columnWidths.dateModified;
              
              const handleMouseMove = (e: MouseEvent) => {
                const newWidth = startWidth + (e.clientX - startX);
                handleColumnResize('dateModified', newWidth);
              };
              
              const handleMouseUp = () => {
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
              };
              
              document.addEventListener('mousemove', handleMouseMove);
              document.addEventListener('mouseup', handleMouseUp);
            }}
          />
        </div>
        
        <div 
          className="flex items-center text-left hover:bg-gray-100 dark:hover:bg-gray-700 px-2 relative group"
          style={{ width: `${columnWidths.type}px` }}
        >
          <button
            onClick={() => handleSort('type')}
            className="flex-1 flex items-center gap-2"
          >
            <span>Type</span>
            {sortBy === 'type' && (
              <span className="text-blue-600 dark:text-blue-400 ml-1">
                {sortOrder === 'asc' ? '↑' : '↓'}
              </span>
            )}
          </button>
          <div
            className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = columnWidths.type;
              
              const handleMouseMove = (e: MouseEvent) => {
                const newWidth = startWidth + (e.clientX - startX);
                handleColumnResize('type', newWidth);
              };
              
              const handleMouseUp = () => {
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
              };
              
              document.addEventListener('mousemove', handleMouseMove);
              document.addEventListener('mouseup', handleMouseUp);
            }}
          />
        </div>
        
        <div 
          className="flex items-center text-left hover:bg-gray-100 dark:hover:bg-gray-700 px-2 relative group"
          style={{ width: `${columnWidths.size}px` }}
        >
          <button
            onClick={() => handleSort('size')}
            className="flex-1 flex items-center gap-2"
          >
            <span>Size</span>
            {sortBy === 'size' && (
              <span className="text-blue-600 dark:text-blue-400 ml-1">
                {sortOrder === 'asc' ? '↑' : '↓'}
              </span>
            )}
          </button>
          <div
            className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = columnWidths.size;
              
              const handleMouseMove = (e: MouseEvent) => {
                const newWidth = startWidth + (e.clientX - startX);
                handleColumnResize('size', newWidth);
              };
              
              const handleMouseUp = () => {
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
              };
              
              document.addEventListener('mousemove', handleMouseMove);
              document.addEventListener('mouseup', handleMouseUp);
            }}
          />
        </div>
        
        <div 
          className="flex items-center text-left hover:bg-gray-100 dark:hover:bg-gray-700 px-2 relative group"
          style={{ width: `${columnWidths.dateCreated}px` }}
        >
          <span>Date Created</span>
          <div
            className="absolute right-0 top-0 bottom-0 px-2 w-1 cursor-col-resize hover:bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = columnWidths.dateCreated;
              
              const handleMouseMove = (e: MouseEvent) => {
                const newWidth = startWidth + (e.clientX - startX);
                handleColumnResize('dateCreated', newWidth);
              };
              
              const handleMouseUp = () => {
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
              };
              
              document.addEventListener('mousemove', handleMouseMove);
              document.addEventListener('mouseup', handleMouseUp);
            }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {sortedItems.map((item) => {
          const Icon = getFileIcon(item);
          const isSelected = selectedItem?.path === item.path;
          
          return (
            <div
              key={item.path}
              onClick={() => onItemSelect(item)}
              className={`flex items-center py-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer border-b border-gray-100 dark:border-gray-700 ${
                isSelected ? 'bg-blue-100 dark:bg-blue-900' : ''
              }`}
            >
              <div className="flex-1 flex items-center gap-3 px-2">
                <Icon className="w-5 h-5 text-gray-600 dark:text-gray-400 flex-shrink-0" />
                <span className="truncate font-medium text-gray-900 dark:text-gray-100">
                  {item.name}
                </span>
              </div>
              
              <div 
                className="text-sm text-gray-600 dark:text-gray-400 px-2"
                style={{ width: `${columnWidths.dateModified}px` }}
              >
                {formatDate(item.modified)}
              </div>
              
              <div 
                className="text-sm text-gray-600 dark:text-gray-400 truncate px-2"
                style={{ width: `${columnWidths.type}px` }}
              >
                {getFileType(item)}
              </div>
              
              <div 
                className="text-sm text-gray-600 dark:text-gray-400 px-2"
                style={{ width: `${columnWidths.size}px` }}
              >
                {item.type === 'file' ? formatFileSize(item.size || 0) : '—'}
              </div>
              
              <div 
                className="text-sm text-gray-600 dark:text-gray-400 px-2"
                style={{ width: `${columnWidths.dateCreated}px` }}
              >
                {formatDate(item.created)}
              </div>
            </div>
          );
        })}
      </div>

        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400">
          <span>
            {items.length} items
            {selectedItem && (
              <span> | 1 item selected ({getSelectedSize()})</span>
            )}
          </span>
          <span>Total: {getTotalSize()}</span>
        </div>
      </div>

      <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="p-3 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Metadata
          </h3>
        </div>
        
        <div className="h-96 overflow-auto p-4">
          {!selectedItem ? (
            <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Select a file or folder to view metadata</p>
              </div>
            </div>
          ) : metadataLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Loading metadata...</p>
              </div>
            </div>
          ) : metadataError ? (
            <div className="flex items-center justify-center h-full text-red-600 dark:text-red-400">
              <div className="text-center">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Error loading metadata</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{metadataError}</p>
              </div>
            </div>
          ) : metadata ? (
            <div className="space-y-4 text-sm">
              <div>
                <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Basic Information</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Name:</span>
                    <span className="text-gray-800 dark:text-gray-200">{metadata.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Type:</span>
                    <span className="text-gray-800 dark:text-gray-200">
                      {metadata.isFolder ? 'Folder' : 'File'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Node Type:</span>
                    <span className="text-gray-800 dark:text-gray-200">{metadata.nodeType}</span>
                  </div>
                  {metadata.content && (
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Size:</span>
                      <span className="text-gray-800 dark:text-gray-200">
                        {formatMetadataFileSize(metadata.content.sizeInBytes)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Timestamps</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Created:</span>
                    <span className="text-gray-800 dark:text-gray-200">
                      {formatMetadataDate(metadata.createdAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Modified:</span>
                    <span className="text-gray-800 dark:text-gray-200">
                      {formatMetadataDate(metadata.modifiedAt)}
                    </span>
                  </div>
                </div>
              </div>

              {metadata.properties && Object.keys(metadata.properties).length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Properties</h4>
                  <div className="space-y-1 text-xs">
                    {Object.entries(metadata.properties).slice(0, 3).map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">{key}:</span>
                        <span className="text-gray-800 dark:text-gray-200 truncate ml-2">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </span>
                      </div>
                    ))}
                    {Object.keys(metadata.properties).length > 3 && (
                      <div className="text-gray-500 dark:text-gray-400 text-xs">
                        +{Object.keys(metadata.properties).length - 3} more properties
                      </div>
                    )}
                  </div>
                </div>
              )}

              {metadata.aspectNames && metadata.aspectNames.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Aspects</h4>
                  <div className="flex flex-wrap gap-1">
                    {metadata.aspectNames.slice(0, 4).map((aspect) => (
                      <span
                        key={aspect}
                        className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs rounded"
                      >
                        {aspect}
                      </span>
                    ))}
                    {metadata.aspectNames.length > 4 && (
                      <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">
                        +{metadata.aspectNames.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No metadata available</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {showCreateFolderModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-96 max-w-md mx-4">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                Create New Folder
              </h3>
              <button
                onClick={handleCloseCreateFolderModal}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Folder Name *
                </label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter folder name"
                  autoFocus
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={newFolderTitle}
                  onChange={(e) => setNewFolderTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter folder title (optional)"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={newFolderDescription}
                  onChange={(e) => setNewFolderDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter folder description (optional)"
                  rows={3}
                />
              </div>
              
              {createFolderError && (
                <div className="text-red-600 dark:text-red-400 text-sm">
                  {createFolderError}
                </div>
              )}
            </div>
            
            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={handleCloseCreateFolderModal}
                className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                disabled={isCreatingFolder}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateFolder}
                disabled={isCreatingFolder || !newFolderName.trim()}
                className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {isCreatingFolder ? 'Creating...' : 'Create Folder'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileListView;
