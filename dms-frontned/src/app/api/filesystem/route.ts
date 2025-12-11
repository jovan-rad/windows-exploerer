import { NextRequest, NextResponse } from 'next/server';
import { FileItem, FileAttributes } from '@/types/dms';

// Backend API configuration
const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL || 'http://localhost:3001';
const ALFRESCO_API_URL = `${BACKEND_BASE_URL}/alfresco/api/-default-/public/alfresco/versions/1`;

function alfrescoEntryToFileItem(entry: any): FileItem {
  return {
    name: entry.name,
    path: entry.name, // For now, just use the name as path
    type: entry.isFolder ? 'folder' : 'file',
    size: entry.content?.sizeInBytes || 0,
    modified: new Date(entry.modifiedAt),
    created: new Date(entry.createdAt),
    extension: entry.isFile ? getFileExtension(entry.name) : undefined,
    isDirectory: entry.isFolder,
    mimeType: entry.content?.mimeType,
    alfrescoId: entry.id,
    alfrescoNodeType: entry.nodeType,
    alfrescoAspects: entry.aspectNames || [],
  };
}

function alfrescoEntryToFileAttributes(entry: any): FileAttributes {
  return {
    name: entry.name,
    path: entry.name,
    size: entry.content?.sizeInBytes || 0,
    type: entry.isFolder ? 'Directory' : 'File',
    created: new Date(entry.createdAt),
    modified: new Date(entry.modifiedAt),
    accessed: new Date(entry.modifiedAt),
    permissions: 'Read/Write',
    owner: entry.createdByUser.displayName,
    group: 'group', 
    mimeType: entry.content?.mimeType,
    extension: entry.isFile ? getFileExtension(entry.name) : undefined,
    isDirectory: entry.isFolder,
    isHidden: entry.name.startsWith('.'),
    isReadOnly: false,
    alfrescoId: entry.id,
    alfrescoNodeType: entry.nodeType,
    alfrescoAspects: entry.aspectNames || [],
  };
}

function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  return lastDot !== -1 ? filename.substring(lastDot).toLowerCase() : '';
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'list';
    const skipCount = searchParams.get('skipCount') || '0';
    const maxItems = searchParams.get('maxItems') || '100';
    const nodeId = searchParams.get('nodeId') || '-root-';
    const include = searchParams.get('include') || '';
    const fields = searchParams.get('fields') || '';
    const relativePath = searchParams.get('relativePath') || '';
    const where = searchParams.get('where') || '';
    const orderBy = searchParams.get('orderBy') || '';

    switch (action) {
      case 'list':
        return await listDirectory(nodeId, skipCount, maxItems, include, fields, relativePath, where, orderBy);
      case 'metadata':
        return await getNodeMetadata(nodeId, include, fields, relativePath);
      case 'attributes':
        return await getFileAttributes(searchParams.get('nodeId') || '');
      case 'read':
        return await readFile(searchParams.get('nodeId') || '');
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Filesystem API error:', error);
    return NextResponse.json(
      { error: 'Failed to access file system' },
      { status: 500 }
    );
  }
}

async function listDirectory(
  nodeId: string, 
  skipCount: string, 
  maxItems: string, 
  include: string, 
  fields: string, 
  relativePath: string,
  where: string,
  orderBy: string
): Promise<NextResponse> {
  try {
    const queryParams = new URLSearchParams({
      skipCount,
      maxItems,
    });
    
    if (include) queryParams.append('include', include);
    if (fields) queryParams.append('fields', fields);
    if (relativePath) queryParams.append('relativePath', relativePath);
    if (where) queryParams.append('where', where);
    if (orderBy) queryParams.append('orderBy', orderBy);

    const response = await fetch(
      `${ALFRESCO_API_URL}/nodes/${nodeId}/children?${queryParams.toString()}`,
      {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    const fileItems: FileItem[] = data.list.entries.map((entry: any) => {
      const actualEntry = entry.entry?.entry || entry.entry || entry;
      return alfrescoEntryToFileItem(actualEntry);
    });

    return NextResponse.json({ 
      items: fileItems, 
      path: '/home',
      pagination: data.list.pagination 
    });
  } catch (error) {
    console.error('Error listing directory:', error);
    return NextResponse.json(
      { error: 'Failed to read directory' },
      { status: 500 }
    );
  }
}

async function getFileAttributes(nodeId: string): Promise<NextResponse> {
  try {
    const attributes: FileAttributes = {
      name: 'Sample Item',
      path: '/home/sample',
      size: 0,
      type: 'Directory',
      created: new Date(),
      modified: new Date(),
      accessed: new Date(),
      permissions: 'Read/Write',
      owner: 'System',
      group: 'group',
      mimeType: undefined,
      extension: undefined,
      isDirectory: true,
      isHidden: false,
      isReadOnly: false,
      alfrescoId: nodeId,
      alfrescoNodeType: 'cm:folder',
      alfrescoAspects: ['cm:titled', 'cm:auditable'],
    };

    return NextResponse.json({ attributes });
  } catch (error) {
    console.error('Error getting file attributes:', error);
    return NextResponse.json(
      { error: 'Failed to get file attributes' },
      { status: 500 }
    );
  }
}

async function getNodeMetadata(
  nodeId: string,
  include: string,
  fields: string,
  relativePath: string
): Promise<NextResponse> {
  try {
    const queryParams = new URLSearchParams();
    
    if (include) queryParams.append('include', include);
    if (fields) queryParams.append('fields', fields);
    if (relativePath) queryParams.append('relativePath', relativePath);

    const response = await fetch(
      `${ALFRESCO_API_URL}/nodes/${nodeId}?${queryParams.toString()}`,
      {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    const entry = data.entry;
    const fileItem: FileItem = {
      name: entry.name,
      path: entry.name,
      type: entry.isFolder ? 'folder' : 'file',
      size: entry.content?.sizeInBytes || 0,
      modified: new Date(entry.modifiedAt),
      created: new Date(entry.createdAt),
      extension: entry.isFile ? getFileExtension(entry.name) : undefined,
      isDirectory: entry.isFolder,
      mimeType: entry.content?.mimeType,
      alfrescoId: entry.id,
      alfrescoNodeType: entry.nodeType,
      alfrescoAspects: entry.aspectNames || [],
    };

    return NextResponse.json({
      metadata: entry,
      fileItem: fileItem
    });
  } catch (error) {
    console.error('Error getting node metadata:', error);
    return NextResponse.json(
      { error: 'Failed to get node metadata' },
      { status: 500 }
    );
  }
}

async function readFile(nodeId: string): Promise<NextResponse> {
  try {
    const response = await fetch(
      `${BACKEND_BASE_URL}/api/files/${nodeId}/content`,
      {
        method: 'GET',
        headers: {
          'Accept': '*/*',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }

    const fileBuffer = await response.arrayBuffer();
    
    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileBuffer.byteLength.toString(),
        'Cache-Control': 'public, max-age=3600',
        'Content-Disposition': response.headers.get('content-disposition') || 'inline',
      },
    });
  } catch (error) {
    console.error('Error reading file:', error);
    return NextResponse.json(
      { error: 'Failed to read file' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, nodeId, name, nodeType, properties } = body;

    if (action === 'create-folder') {
      const response = await fetch(`${ALFRESCO_API_URL}/nodes/${nodeId}/children`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          nodeType: nodeType || 'cm:folder',
          properties: properties || {}
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return NextResponse.json(
          { error: errorData.error || 'Failed to create folder' },
          { status: response.status }
        );
      }

      const data = await response.json();
      return NextResponse.json(data);
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Error in POST handler:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
