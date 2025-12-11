import { promises as fs } from 'fs';
import path from 'path';
import { getDefaultRootPath, isPathAllowed } from '../utils/pathUtils.js';
import { getMimeType, getMimeTypeName } from '../utils/fileUtils.js';
import { 
  createNodeIdForPath, 
  getPathFromNodeId, 
  applyWhereFilter, 
  applyOrderBy 
} from '../utils/nodeUtils.js';


/**
 * List children of a node (folders and files)
 */
export async function listNodes(req, res) {
  try {
    const { nodeId } = req.params;
    const { 
      skipCount = 0, 
      maxItems = 100, 
      include = '', 
      fields = '', 
      relativePath = '',
      where = '',
      orderBy = ''
    } = req.query;

    // Get the target path
    let targetPath;
    if (nodeId === '-root-' || !nodeId) {
      targetPath = getDefaultRootPath();
    } else {
      const mappedPath = getPathFromNodeId(nodeId);
      if (mappedPath) {
        targetPath = mappedPath;
      } else {
        return res.status(404).json({ error: 'Node not found' });
      }
    }

    if (relativePath) {
      targetPath = path.join(targetPath, relativePath);
    }

    if (!isPathAllowed(targetPath)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    try {
      const stats = await fs.stat(targetPath);
      if (!stats.isDirectory()) {
        return res.status(400).json({ error: 'Node is not a folder' });
      }
    } catch (error) {
      return res.status(404).json({ error: 'Node not found' });
    }

    const entries = await fs.readdir(targetPath, { withFileTypes: true });
    
    const alfrescoEntries = await Promise.all(
      entries.map(async (entry) => {
        const entryPath = path.join(targetPath, entry.name);
        const stats = await fs.stat(entryPath);
        
        const entryNodeId = createNodeIdForPath(entryPath);
        
        const alfrescoEntry = {
          id: entryNodeId,
          name: entry.name,
          nodeType: entry.isDirectory() ? 'cm:folder' : 'cm:content',
          isFolder: entry.isDirectory(),
          isFile: !entry.isDirectory(),
          createdAt: stats.birthtime.toISOString(),
          modifiedAt: stats.mtime.toISOString(),
          createdByUser: {
            id: 'system',
            displayName: 'System'
          },
          modifiedByUser: {
            id: 'system',
            displayName: 'System'
          },
          parentId: nodeId
        };

        if (include.includes('aspectNames')) {
          alfrescoEntry.aspectNames = ['cm:auditable'];
          if (entry.isDirectory()) {
            alfrescoEntry.aspectNames.push('cm:titled');
          }
        }

        if (include.includes('properties')) {
          alfrescoEntry.properties = {
            'cm:name': entry.name
          };
          
          if (entry.isDirectory()) {
            alfrescoEntry.properties['cm:title'] = entry.name;
            alfrescoEntry.properties['cm:description'] = 'Folder';
          }
        }

        if (!entry.isDirectory()) {
          const extension = path.extname(entry.name).toLowerCase();
          const mimeType = getMimeType(extension);
          const mimeTypeName = getMimeTypeName(mimeType);
          
          alfrescoEntry.content = {
            mimeType,
            mimeTypeName,
            sizeInBytes: stats.size,
            encoding: 'UTF-8'
          };
        }

        return { entry: alfrescoEntry };
      })
    );

    let filteredEntries = alfrescoEntries;
    if (where) {
      filteredEntries = applyWhereFilter(alfrescoEntries, where);
    }

    if (orderBy) {
      filteredEntries = applyOrderBy(filteredEntries, orderBy);
    }

    const totalItems = filteredEntries.length;
    const startIndex = parseInt(skipCount);
    const endIndex = startIndex + parseInt(maxItems);
    const paginatedEntries = filteredEntries.slice(startIndex, endIndex);

    let finalEntries = paginatedEntries;
    if (fields) {
      const fieldList = fields.split(',').map(f => f.trim());
      finalEntries = paginatedEntries.map(entry => {
        const filteredEntry = { entry: {} };
        fieldList.forEach(field => {
          if (entry.entry[field] !== undefined) {
            filteredEntry.entry[field] = entry.entry[field];
          }
        });
        return filteredEntry;
      });
    }

    res.json({
      list: {
        pagination: {
          count: finalEntries.length,
          hasMoreItems: endIndex < totalItems,
          totalItems,
          skipCount: startIndex,
          maxItems: parseInt(maxItems)
        },
        entries: finalEntries
      }
    });

  } catch (error) {
    console.error('Error listing nodes:', error);
    res.status(500).json({
      error: {
        statusCode: 500,
        briefSummary: 'Internal server error',
        stackTrace: error.message
      }
    });
  }
}

/**
 * Get metadata for a specific node
 */
export async function getNodeMetadata(req, res) {
  try {
    const { nodeId } = req.params;
    const { include = '', fields = '', relativePath = '' } = req.query;

    let targetPath;
    if (nodeId === '-root-' || !nodeId) {
      targetPath = getDefaultRootPath();
    } else {
      const mappedPath = getPathFromNodeId(nodeId);
      if (mappedPath) {
        targetPath = mappedPath;
      } else {
        return res.status(404).json({ error: 'Node not found' });
      }
    }

    if (relativePath) {
      targetPath = path.join(targetPath, relativePath);
    }

    if (!isPathAllowed(targetPath)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    let stats;
    try {
      stats = await fs.stat(targetPath);
    } catch (error) {
      return res.status(404).json({ error: 'Node not found' });
    }

    const entry = {
      id: nodeId,
      name: path.basename(targetPath),
      nodeType: stats.isDirectory() ? 'cm:folder' : 'cm:content',
      isFolder: stats.isDirectory(),
      isFile: !stats.isDirectory(),
      createdAt: stats.birthtime.toISOString(),
      modifiedAt: stats.mtime.toISOString(),
      createdByUser: {
        id: 'system',
        displayName: 'System'
      },
      modifiedByUser: {
        id: 'system',
        displayName: 'System'
      }
    };

    if (include.includes('aspectNames')) {
      entry.aspectNames = ['cm:auditable'];
      if (stats.isDirectory()) {
        entry.aspectNames.push('cm:titled');
      }
    }

    if (include.includes('properties')) {
      entry.properties = {
        'cm:name': path.basename(targetPath)
      };
      
      if (stats.isDirectory()) {
        entry.properties['cm:title'] = path.basename(targetPath);
        entry.properties['cm:description'] = 'Folder';
      }
    }

    if (!stats.isDirectory()) {
      const extension = path.extname(path.basename(targetPath)).toLowerCase();
      const mimeType = getMimeType(extension);
      const mimeTypeName = getMimeTypeName(mimeType);
      
      entry.content = {
        mimeType,
        mimeTypeName,
        sizeInBytes: stats.size,
        encoding: 'UTF-8'
      };
    }

    if (include.includes('association')) {
      entry.association = {
        isPrimary: true,
        assocType: 'cm:contains'
      };
    }

    if (include.includes('path')) {
      entry.path = {
        name: targetPath,
        isComplete: true,
        elements: [
          {
            id: nodeId,
            name: path.basename(targetPath),
            nodeType: entry.nodeType,
            aspectNames: entry.aspectNames || []
          }
        ]
      };
    }

    if (include.includes('permissions')) {
      entry.permissions = {
        inherited: [
          {
            authorityId: 'GROUP_EVERYONE',
            name: 'Consumer',
            accessStatus: 'ALLOWED'
          }
        ],
        settable: ['Contributor', 'Collaborator', 'Coordinator', 'Editor', 'Consumer'],
        isInheritanceEnabled: true
      };
    }

    if (fields) {
      const fieldList = fields.split(',').map(f => f.trim());
      const filteredEntry = {};
      fieldList.forEach(field => {
        if (entry[field] !== undefined) {
          filteredEntry[field] = entry[field];
        }
      });
      res.json({ entry: filteredEntry });
    } else {
      res.json({ entry });
    }
    
  } catch (error) {
    console.error('Error getting node metadata:', error);
    res.status(500).json({
      error: {
        statusCode: 500,
        briefSummary: 'Internal server error',
        stackTrace: error.message
      }
    });
  }
}

/**
 * Create a new folder
 */
export async function createFolder(req, res) {
  try {
    const { nodeId } = req.params;
    const { name, nodeType = 'cm:folder', properties = {} } = req.body;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({ error: 'Folder name is required' });
    }

    const sanitizedName = name.trim().replace(/[<>:"/\\|?*]/g, '_');
    if (sanitizedName !== name.trim()) {
      return res.status(400).json({ error: 'Folder name contains invalid characters' });
    }

    let parentPath;
    if (nodeId === '-root-') {
      parentPath = getDefaultRootPath();
    } else {
      parentPath = getPathFromNodeId(nodeId);
      if (!parentPath) {
        return res.status(404).json({ error: 'Parent node not found' });
      }
    }

    if (!isPathAllowed(parentPath)) {
      return res.status(403).json({ error: 'Access denied to parent folder' });
    }

    const parentStats = await fs.stat(parentPath);
    if (!parentStats.isDirectory()) {
      return res.status(400).json({ error: 'Parent node is not a folder' });
    }

    const newFolderPath = path.join(parentPath, sanitizedName);

    try {
      await fs.access(newFolderPath);
      return res.status(409).json({ error: 'Folder already exists' });
    } catch (error) {
      console.log('Folder does not exist, which is what we want', error);
    }

    await fs.mkdir(newFolderPath, { recursive: false });

    const newNodeId = createNodeIdForPath(newFolderPath);

    const stats = await fs.stat(newFolderPath);

    const entry = {
      id: newNodeId,
      name: sanitizedName,
      nodeType: nodeType,
      isFolder: true,
      isFile: false,
      createdAt: stats.birthtime.toISOString(),
      modifiedAt: stats.mtime.toISOString(),
      createdByUser: {
        id: 'system',
        displayName: 'System'
      },
      modifiedByUser: {
        id: 'system',
        displayName: 'System'
      },
      parentId: nodeId,
      aspectNames: ['cm:titled', 'cm:auditable'],
      properties: {
        'cm:name': sanitizedName,
        'cm:title': properties['cm:title'] || sanitizedName,
        'cm:description': properties['cm:description'] || 'New folder',
        ...properties
      }
    };

    res.status(201).json({ entry });

  } catch (error) {
    console.error('Error creating folder:', error);
    if (error.code === 'EEXIST') {
      res.status(409).json({ error: 'Folder already exists' });
    } else if (error.code === 'EACCES') {
      res.status(403).json({ error: 'Permission denied' });
    } else {
      res.status(500).json({ error: 'Failed to create folder' });
    }
  }
}