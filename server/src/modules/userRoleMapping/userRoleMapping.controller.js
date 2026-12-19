import path from 'path';
import fs from 'fs';

import {
  listMappings,
  listManageableUsers,
  getMappingOptions,
  createMapping,
  changeMappingStatus,
  setDefaultMapping,
  getAccessibleMappingDocument,
} from './userRoleMapping.service.js';
import { ROLE_IDS } from '../role/rolePolicy.js';

const role = (req) => {
  const primaryRoleId = Number(
    req.activePrivilege?.primary_role_id ?? 0
  );

  return primaryRoleId === ROLE_IDS.SUPER_ADMIN
    ? primaryRoleId
    : Number(
        req.activePrivilege?.role_id ??
          req.user?.admin_upm_id ??
          0
      );
};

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

export const users = async (req, res) => {
  try {
    const result = await listManageableUsers({
      currentRoleId: role(req),
      roleId: req.query.roleId ?? '',
      status: req.query.status ?? '',
      page: req.query.page ?? 1,
    });

    return res.status(200).json({
      success: true,
      message: 'User list retrieved successfully.',
      data: result.records,
      pagination: result.pagination,
    });
  } catch (e) {
    return fail(res, e);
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
    const name = path.basename(req.params.name || '');

    if (!/^[0-9]+-[a-f0-9-]+\.(pdf|jpg|png)$/i.test(name)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document name.',
      });
    }

    const mapping = await getAccessibleMappingDocument({
      verificationDoc: `/uploads/role-verifications/${name}`,
      currentRoleId: role(req),
    });

    if (!mapping) {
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