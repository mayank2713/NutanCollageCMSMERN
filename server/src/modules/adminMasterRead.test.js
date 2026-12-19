import assert from "node:assert/strict";
import test from "node:test";

import AccessList from "./accessList/accessList.model.js";
import ACL from "./acl/acl.model.js";
import Role from "./role/role.model.js";
import Menu from "./menu/menu.model.js";
import {
  getAllAccessLists,
} from "./accessList/accessList.service.js";
import { getAllACLs } from "./acl/acl.service.js";

test("Access List listing includes inactive records for Super Admin management", async () => {
  const originalAccessListFind = AccessList.find;
  const originalMenuFind = Menu.find;
  const records = [
    { id: 1, menu_id: 7, status: 1, added_by: 0, edit_by: 0 },
    { id: 2, menu_id: 8, status: 0, added_by: 0, edit_by: 0 },
  ];
  let filter;

  AccessList.find = (queryFilter) => {
    filter = queryFilter;
    return {
      sort() {
        return this;
      },
      async lean() {
        return records;
      },
    };
  };
  Menu.find = () => ({
    select() {
      return this;
    },
    async lean() {
      return [
        { id: 7, menu_name: "Admin Menu" },
        { id: 8, menu_name: "Access List" },
      ];
    },
  });

  try {
    const result = await getAllAccessLists();

    assert.equal(filter, undefined);
    assert.deepEqual(
      result.map((record) => record.status),
      [1, 0]
    );
  } finally {
    AccessList.find = originalAccessListFind;
    Menu.find = originalMenuFind;
  }
});

test("ACL listing includes inactive records for Super Admin management", async () => {
  const originalACLFind = ACL.find;
  const originalRoleFind = Role.find;
  const originalAccessListFind = AccessList.find;
  const records = [
    {
      auth_id: 1,
      priviledge_id: 2,
      menu_id: 7,
      status: 1,
      added_by: 0,
      edit_by: 0,
    },
    {
      auth_id: 2,
      priviledge_id: 2,
      menu_id: 8,
      status: 0,
      added_by: 0,
      edit_by: 0,
    },
  ];
  let filter;

  ACL.find = (queryFilter) => {
    filter = queryFilter;
    return {
      sort() {
        return this;
      },
      async lean() {
        return records;
      },
    };
  };
  Role.find = () => ({
    select() {
      return this;
    },
    async lean() {
      return [{ id: 2, upm_name: "Administrator" }];
    },
  });
  AccessList.find = () => ({
    select() {
      return this;
    },
    async lean() {
      return [
        { menu_id: 7, controller_title: "Admin Menu" },
        { menu_id: 8, controller_title: "Access List" },
      ];
    },
  });

  try {
    const result = await getAllACLs();

    assert.equal(filter, undefined);
    assert.deepEqual(
      result.map((record) => record.status),
      [1, 0]
    );
  } finally {
    ACL.find = originalACLFind;
    Role.find = originalRoleFind;
    AccessList.find = originalAccessListFind;
  }
});
