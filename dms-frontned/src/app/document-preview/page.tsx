'use client';

import React from 'react';
import DocumentPreview from '@/components/DocumentPreview';

export default function DocumentPreviewPage() {
  const [selectedItem, setSelectedItem] = React.useState(null);

  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'SELECT_ITEM') {
        setSelectedItem(event.data.item);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div className="h-screen w-full">
      <DocumentPreview
        item={selectedItem}
        className="h-full"
      />
    </div>
  );
}
