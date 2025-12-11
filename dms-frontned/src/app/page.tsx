'use client';

import ExplorerLayout from '@/components/ExplorerLayout';
import { getDefaultRootPath } from '@/utils/platform';

export default function Home() {
  return (
    <ExplorerLayout
      rootPath={getDefaultRootPath()}
      className="h-screen"
    />
  );
}
