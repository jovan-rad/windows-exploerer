'use client';

import React from 'react';
import TreeBrowser from '@/components/TreeBrowser';

export default function TreeBrowserPage() {
  const [selectedItem, setSelectedItem] = React.useState(null);
  
  const [rootPath, setRootPath] = React.useState('/home');

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const path = params.get('path') || '/home';
    setRootPath(path);
  }, []);

  return (
    <div className="h-screen w-full">
      <TreeBrowser
        rootPath={rootPath}
        onItemSelect={setSelectedItem}
        selectedItem={selectedItem}
        className="h-full"
      />
    </div>
  );
}
