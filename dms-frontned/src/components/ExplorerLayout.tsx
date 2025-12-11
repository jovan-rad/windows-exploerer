'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import TreeBrowser from './TreeBrowser';
import FileListView from './FileListView';
import DocumentPreview from './DocumentPreview';
import TopNavigationBar from './TopNavigationBar';
import { FileItem, FileAttributes, ExplorerLayoutProps } from '@/types/dms';
import { getDefaultRootPath } from '@/utils/platform';

const ExplorerLayout: React.FC<ExplorerLayoutProps> = ({
  rootPath,
  className = '',
  initialPanelSizes = {}
}) => {
  const [selectedItem, setSelectedItem] = useState<FileItem | null>(null);
  const [currentPath, setCurrentPath] = useState(rootPath);
  const [currentNodeId, setCurrentNodeId] = useState<string>('-root-');
  const [actualRootPath, setActualRootPath] = useState(rootPath);
  const [currentItems, setCurrentItems] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'files' | 'folders'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size' | 'type'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const [panelSizes, setPanelSizes] = useState({
    treeBrowser: initialPanelSizes.treeBrowser || 20,
    fileList: initialPanelSizes.fileList || 50,
    preview: initialPanelSizes.preview || 30,
  });

  const loadDirectory = useCallback(async (nodeId: string = '-root-') => {
    try {
      setLoading(true);
      setError(null);
      
      const queryParams = new URLSearchParams({
        action: 'list',
        nodeId: nodeId,
        skipCount: '0',
        maxItems: '100'
      });
      
      if (filterType === 'files') {
        queryParams.append('where', 'nodeType = cm:content');
      } else if (filterType === 'folders') {
        queryParams.append('where', 'nodeType = cm:folder');
      }
      
      let orderBy = '';
      switch (sortBy) {
        case 'name':
          orderBy = `name ${sortOrder.toUpperCase()}`;
          break;
        case 'date':
          orderBy = `modifiedAt ${sortOrder.toUpperCase()}`;
          break;
        case 'size':
          orderBy = `sizeInBytes ${sortOrder.toUpperCase()}`;
          break;
        case 'type':
          orderBy = `nodeType ${sortOrder.toUpperCase()}`;
          break;
      }
      
      if (orderBy) {
        queryParams.append('orderBy', orderBy);
      }
      
      const response = await fetch(`/api/filesystem?${queryParams.toString()}`);
      
      if (!response.ok) {
        throw new Error('Failed to load directory');
      }
      
      const data = await response.json();
      setCurrentItems(data.items);
      setCurrentPath(data.path || '/');
      setCurrentNodeId(nodeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [filterType, sortBy, sortOrder]);

  const handleFilterChange = useCallback((newFilterType: 'all' | 'files' | 'folders') => {
    setFilterType(newFilterType);
  }, []);

  const handleSortChange = useCallback((newSortBy: 'name' | 'date' | 'size' | 'type', newSortOrder: 'asc' | 'desc') => {
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
  }, []);

  useEffect(() => {
    loadDirectory(currentNodeId);
  }, [loadDirectory, currentNodeId]);

  const handleItemSelect = useCallback((item: FileItem) => {
    setSelectedItem(item);
    
    if (item.type === 'folder') {
      const nodeId = item.alfrescoId || item.path;
      loadDirectory(nodeId);
    }
  }, [loadDirectory]);

  const handleNavigate = useCallback((action: 'back' | 'forward' | 'up' | 'refresh') => {
    switch (action) {
      case 'back':
        // TODO:
        break;
      case 'forward':
        // TODO:
        break;
      case 'up':
        loadDirectory('-root-'); // TODO: For now, go back to root
        break;
      case 'refresh':
        loadDirectory(currentNodeId);
        break;
    }
  }, [loadDirectory, currentNodeId]);


  useEffect(() => {
    const clientRootPath = getDefaultRootPath();
    setActualRootPath(clientRootPath);
    setCurrentPath(clientRootPath);
  }, []);

  useEffect(() => {
    if (actualRootPath !== rootPath) {
      loadDirectory('-root-');
    }
  }, [actualRootPath, loadDirectory]);

  // Reload directory when filters or sort order change
  useEffect(() => {
    loadDirectory(currentNodeId);
  }, [filterType, sortBy, sortOrder, loadDirectory, currentNodeId]);


    const handlePanelSizesChange = useCallback((sizes: any) => {
      if (sizes.length === 3) {
        const newSizes = {
          treeBrowser: sizes[0],
          fileList: sizes[1],
          preview: sizes[2],
        };
        setPanelSizes(newSizes);
        localStorage.setItem('explorer-panel-sizes', JSON.stringify(newSizes));
      }
    }, []);

  useEffect(() => {
    const savedSizes = localStorage.getItem('explorer-panel-sizes');
    if (savedSizes) {
      try {
        const parsed = JSON.parse(savedSizes);
        setPanelSizes(prev => ({ ...prev, ...parsed }));
      } catch (error) {
        
      }
    }
  }, []);

  return (
    <div className={`h-screen w-full bg-gray-100 dark:bg-gray-900 ${className}`}>
      <TopNavigationBar
        currentPath={currentPath}
        onNavigate={handleNavigate}
        className="h-12"
      />

        <div className="h-[calc(100vh-3rem)]">
          <PanelGroup
            direction="horizontal"
            onLayout={handlePanelSizesChange}
            className="h-full"
          >
            <Panel
              defaultSize={panelSizes.treeBrowser}
              minSize={15}
              maxSize={30}
              className="min-w-0"
            >
              <TreeBrowser
                rootPath={actualRootPath}
                onItemSelect={handleItemSelect}
                selectedItem={selectedItem}
                className="h-full"
              />
            </Panel>

            <PanelResizeHandle className="w-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" />

            <Panel
              defaultSize={panelSizes.fileList}
              minSize={30}
              maxSize={70}
              className="min-w-0"
            >
              <FileListView
                items={currentItems}
                selectedItem={selectedItem}
                onItemSelect={handleItemSelect}
                currentPath={currentPath}
                className="h-full"
                filterType={filterType}
                onFilterChange={handleFilterChange}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSortChange={handleSortChange}
                onRefresh={() => loadDirectory(currentNodeId)}
                currentNodeId={currentNodeId}
              />
            </Panel>

            <PanelResizeHandle className="w-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" />

            <Panel
              defaultSize={panelSizes.preview}
              minSize={20}
              className="min-w-0"
            >
              <DocumentPreview
                item={selectedItem}
                className="h-full"
              />
            </Panel>
          </PanelGroup>
        </div>
    </div>
  );
};

export default ExplorerLayout;
