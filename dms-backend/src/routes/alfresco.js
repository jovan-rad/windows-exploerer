import express from 'express';
import { listNodes, getNodeMetadata, createFolder } from '../controllers/alfrescoController.js';

const router = express.Router();

// List children of a node
router.get('/nodes/:nodeId/children', listNodes);

// Get node metadata
router.get('/nodes/:nodeId', getNodeMetadata);

// Create a folder (POST to children collection)
router.post('/nodes/:nodeId/children', createFolder);

export default router;
