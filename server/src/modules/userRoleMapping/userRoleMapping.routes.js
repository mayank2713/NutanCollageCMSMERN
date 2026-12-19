import express from 'express';
import authMiddleware from '../../middlewares/auth.middleware.js';
import activePrivilegeMiddleware from '../../middlewares/activePrivilege.middleware.js';

import {
  list,
  users,
  options,
  create,
  updateStatus,
  makeDefault,
  getDocument,
} from './userRoleMapping.controller.js';

const router = express.Router();

router.use(authMiddleware, activePrivilegeMiddleware);

router.get('/', list);
router.get('/users', users);
router.get('/options', options);
router.get('/document/:name', getDocument);
router.post('/', create);
router.patch('/:id/status', updateStatus);
router.patch('/:id/default', makeDefault);

export default router;