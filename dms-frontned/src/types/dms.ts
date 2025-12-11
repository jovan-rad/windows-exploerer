export interface FileItem {
  name: string;
  path: string;
  type: 'file' | 'folder';
  size?: number;
  modified: Date;
  created: Date;
  extension?: string;
  mimeType?: string;
  isDirectory: boolean;
  children?: FileItem[];
  isHidden?: boolean;
  alfrescoId?: string;
  alfrescoNodeType?: string;
  alfrescoAspects?: string[];
}

export interface FolderItem extends FileItem {
  type: 'folder';
  children?: FileItem[];
  isExpanded?: boolean;
}

export interface FileAttributes {
  name: string;
  path: string;
  size: number;
  type: string;
  created: Date;
  modified: Date;
  accessed: Date;
  permissions: string;
  owner: string;
  group: string;
  mimeType?: string;
  extension?: string;
  isDirectory: boolean;
  isHidden: boolean;
  isReadOnly: boolean;
  alfrescoId?: string;
  alfrescoNodeType?: string;
  alfrescoAspects?: string[];
}

export interface PanelSizes {
  treeBrowser: number;
  attributesView: number;
  documentPreview: number;
}

export interface DMSState {
  currentPath: string;
  selectedItem: FileItem | null;
  panelSizes: PanelSizes;
  expandedFolders: string[];
  viewMode: 'grid' | 'list';
}

export interface TreeBrowserProps {
  rootPath: string;
  onItemSelect: (item: FileItem) => void;
  selectedItem?: FileItem | null;
  className?: string;
}

export interface AttributesViewProps {
  item: FileItem | null;
  className?: string;
}

export interface DocumentPreviewProps {
  item: FileItem | null;
  className?: string;
}

export interface DMSLayoutProps {
  rootPath: string;
  className?: string;
  initialPanelSizes?: Partial<PanelSizes>;
}

export interface ExplorerLayoutProps {
  rootPath: string;
  className?: string;
  initialPanelSizes?: {
    treeBrowser?: number;
    fileList?: number;
    metadata?: number;
    preview?: number;
  };
}
