import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let nodeIdToPathMap = new Map();
let pathToNodeIdMap = new Map();

loadNodeMappings();

async function loadNodeMappings() {
  try {
    const mappingsFile = path.join(__dirname, '..', '..', 'node-mappings.json');
    const data = await fs.readFile(mappingsFile, 'utf8');
    const mappings = JSON.parse(data);
    
    nodeIdToPathMap = new Map(mappings.nodeIdToPath || []);
    pathToNodeIdMap = new Map(mappings.pathToNodeId || []);
    
    console.log(`Loaded ${nodeIdToPathMap.size} node mappings from storage`);
  } catch (error) {
    console.log('No existing node mappings found, starting fresh');
    nodeIdToPathMap = new Map();
    pathToNodeIdMap = new Map();
  }
}

export function createNodeIdForPath(filePath) {
  const normalizedPath = path.resolve(filePath);
  
  if (pathToNodeIdMap.has(normalizedPath)) {
    return pathToNodeIdMap.get(normalizedPath);
  }
  
  const nodeId = uuidv4();
  
  nodeIdToPathMap.set(nodeId, normalizedPath);
  pathToNodeIdMap.set(normalizedPath, nodeId);
  
  return nodeId;
}

export function getPathFromNodeId(nodeId) {
  return nodeIdToPathMap.get(nodeId);
}

export function parseWhereClause(whereClause) {
  if (!whereClause) return null;
  
  try {
    const match = whereClause.match(/^(\w+)\s*(=|!=|>|<|>=|<=|LIKE|IN)\s*(.+)$/i);
    if (!match) return null;
    
    const [, property, operator, value] = match;
    
    let cleanValue = value.trim();
    if ((cleanValue.startsWith("'") && cleanValue.endsWith("'")) ||
        (cleanValue.startsWith('"') && cleanValue.endsWith('"'))) {
      cleanValue = cleanValue.slice(1, -1);
    }
    
    return {
      property,
      operator: operator.toUpperCase(),
      value: cleanValue
    };
  } catch (error) {
    console.error('Error parsing WHERE clause:', error);
    return null;
  }
}

export function applyWhereFilter(entries, whereClause) {
  if (!whereClause) return entries;
  
  const filter = parseWhereClause(whereClause);
  if (!filter) return entries;
  
  return entries.filter(entry => {
    const entryData = entry.entry || entry;
    const value = entryData[filter.property];
    
    if (value === undefined) return false;
    
    switch (filter.operator) {
      case '=':
        return value === filter.value;
      case '!=':
        return value !== filter.value;
      case '>':
        return value > filter.value;
      case '<':
        return value < filter.value;
      case '>=':
        return value >= filter.value;
      case '<=':
        return value <= filter.value;
      case 'LIKE':
        return String(value).toLowerCase().includes(filter.value.toLowerCase());
      case 'IN':
        const values = filter.value.split(',').map(v => v.trim());
        return values.includes(value);
      default:
        return true;
    }
  });
}

export function applyOrderBy(entries, orderBy) {
  if (!orderBy) return entries;
  
  try {
    const parts = orderBy.trim().split(/\s+/);
    const property = parts[0];
    const direction = parts[1]?.toUpperCase() || 'ASC';
    
    return entries.sort((a, b) => {
      const entryA = a.entry || a;
      const entryB = b.entry || b;
      
      let valueA = entryA[property];
      let valueB = entryB[property];
      
      if (property === 'name') {
        valueA = String(valueA || '').toLowerCase();
        valueB = String(valueB || '').toLowerCase();
        
        const comparison = valueA.localeCompare(valueB);
        return direction === 'DESC' ? -comparison : comparison;
      } else if (property === 'modifiedAt' || property === 'createdAt') {
        const dateA = new Date(valueA || 0);
        const dateB = new Date(valueB || 0);
        
        const comparison = dateA.getTime() - dateB.getTime();
        return direction === 'DESC' ? -comparison : comparison;
      } else if (property === 'size' || property === 'sizeInBytes') {
        const numA = Number(valueA || 0);
        const numB = Number(valueB || 0);
        
        const comparison = numA - numB;
        return direction === 'DESC' ? -comparison : comparison;
      } else {
        const comparison = String(valueA || '').localeCompare(String(valueB || ''));
        return direction === 'DESC' ? -comparison : comparison;
      }
    });
  } catch (error) {
    console.error('Error applying ORDER BY:', error);
    return entries;
  }
}
