import path from 'path';
import fs from 'fs';

import PrivilegeAssignment from '../privilegeAssignment/privilegeAssignment.model.js';

import {
  listMappings,
  getMappingOptions,
  createMapping,
  changeMappingStatus,
  setDefaultMapping,
} from './userRoleMapping.service.js';

const role = (req) =>
  Number(req.activePrivilege?.role_id ?? req.user?.admin_upm_id ?? 0);

const actor = (req) =>
  Number(req.user?.admin_id ?? req.user?.id ?? 0);

const fail = (res, error) =>
  res
    .status(
      /not authorized/i.test(error.message)
        ? 403
        : /not found/i.test(error.message)
          ? 404
          : /already exists|overlap/i.test(error.message)
            ? 409
            : 400
    )
    .json({
      success: false,
      message: error.message || 'Request failed.',
    });

export const list = async (req, res) => {
  try {
    const data = await listMappings({
      currentRoleId: role(req),
      userId: req.query.userId || '',
      status: req.query.status ?? '',
    });

    res.json({ success: true, data });
  } catch (e) {
    fail(res, e);
  }
};

export const options = async (req, res) => {
  try {
    res.json({
      success: true,
      data: await getMappingOptions({
        currentRoleId: role(req),
      }),
    });
  } catch (e) {
    fail(res, e);
  }
};

export const create = async (req, res) => {
  try {
    const data = await createMapping({
      payload: req.body,
      actorId: actor(req),
      currentRoleId: role(req),
    });

    res.status(201).json({
      success: true,
      message: 'User role mapping created successfully.',
      data,
    });
  } catch (e) {
    fail(res, e);
  }
};

export const updateStatus = async (req, res) => {
  try {
    const data = await changeMappingStatus({
      id: req.params.id,
      status: req.body.status,
      actorId: actor(req),
      currentRoleId: role(req),
    });

    res.json({
      success: true,
      message: 'Mapping status updated.',
      data,
    });
  } catch (e) {
    fail(res, e);
  }
};

export const makeDefault = async (req, res) => {
  try {
    const data = await setDefaultMapping({
      id: req.params.id,
      actorId: actor(req),
      currentRoleId: role(req),
    });

    res.json({
      success: true,
      message: 'Default role mapping updated.',
      data,
    });
  } catch (e) {
    fail(res, e);
  }
};

export const getDocument = async (req, res) => {
  try {
    if (![1, 2].includes(role(req))) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized.',
      });
    }

    const name = path.basename(req.params.name || '');

    if (!/^[0-9]+-[a-f0-9-]+\.(pdf|jpg|png)$/i.test(name)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document name.',
      });
    }

    const exists = await PrivilegeAssignment.exists({
      verification_doc: `/uploads/role-verifications/${name}`,
      is_delete: 0,
    });

    if (!exists) {
      return res.status(404).json({
        success: false,
        message: 'Document not found.',
      });
    }

    const file = path.resolve(
      process.cwd(),
      'uploads',
      'role-verifications',
      name
    );

    if (!fs.existsSync(file)) {
      return res.status(404).json({
        success: false,
        message: 'Document file is missing.',
      });
    }

    return res.sendFile(file);
  } catch (e) {
    return fail(res, e);
  }
};