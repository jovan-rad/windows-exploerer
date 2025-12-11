import { useState, useEffect, useCallback } from 'react';
import { FileItem } from '@/types/dms';

interface NodeMetadata {
  id: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  createdAt: string;
  modifiedAt: string;
  createdByUser: {
    id: string;
    displayName: string;
  };
  modifiedByUser: {
    id: string;
    displayName: string;
  };
  parentId: string;
  aspectNames?: string[];
  properties?: Record<string, any>;
  content?: {
    mimeType: string;
    mimeTypeName: string;
    sizeInBytes: number;
    encoding: string;
  };
  association?: {
    isPrimary: boolean;
    assocType: string;
  };
  path?: {
    name: string;
    isComplete: boolean;
    elements: Array<{
      id: string;
      name: string;
      nodeType: string;
      aspectNames: string[];
    }>;
  };
  permissions?: {
    inherited: Array<{
      authorityId: string;
      name: string;
      accessStatus: string;
    }>;
    settable: string[];
    isInheritanceEnabled: boolean;
  };
}

interface UseNodeMetadataOptions {
  include?: string;
  fields?: string;
  relativePath?: string;
}

interface UseNodeMetadataReturn {
  metadata: NodeMetadata | null;
  fileItem: FileItem | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useNodeMetadata = (
  nodeId: string | null,
  options: UseNodeMetadataOptions = {}
): UseNodeMetadataReturn => {
  const [metadata, setMetadata] = useState<NodeMetadata | null>(null);
  const [fileItem, setFileItem] = useState<FileItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMetadata = useCallback(async () => {
    if (!nodeId) {
      setMetadata(null);
      setFileItem(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const queryParams = new URLSearchParams({
        action: 'metadata',
        nodeId: nodeId,
      });

      if (options.include) queryParams.append('include', options.include);
      if (options.fields) queryParams.append('fields', options.fields);
      if (options.relativePath) queryParams.append('relativePath', options.relativePath);

      const response = await fetch(`/api/filesystem?${queryParams.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch node metadata');
      }

      const data = await response.json();
      setMetadata(data.metadata);
      setFileItem(data.fileItem);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setMetadata(null);
      setFileItem(null);
    } finally {
      setLoading(false);
    }
  }, [nodeId, options.include, options.fields, options.relativePath]);

  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  return {
    metadata,
    fileItem,
    loading,
    error,
    refetch: fetchMetadata,
  };
};

export default useNodeMetadata;
