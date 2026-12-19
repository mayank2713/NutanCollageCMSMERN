import test from "node:test";
import assert from "node:assert/strict";

import {
  parseMaintenanceSql,
  planMaintenanceMigration,
} from "./migratePortalMaintenance.js";

const sqlFixture = `
CREATE TABLE \`m_portal_maintenance\` (
  \`id\` int(11) NOT NULL,
  \`maintenance_status\` tinyint(4) NOT NULL DEFAULT 0 COMMENT '1 = Under maintenance, 0 = Portal Open',
  \`remarks\` varchar(255) DEFAULT NULL,
  \`created_date\` datetime DEFAULT NULL,
  \`created_by\` int(11) NOT NULL DEFAULT 0,
  \`updated_date\` datetime DEFAULT NULL,
  \`updated_by\` int(11) DEFAULT 0
) ENGINE=InnoDB;
ALTER TABLE \`m_portal_maintenance\` ADD PRIMARY KEY (\`id\`);
ALTER TABLE \`m_portal_maintenance\`
  MODIFY \`id\` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;
INSERT INTO \`m_portal_maintenance\`
(\`id\`, \`maintenance_status\`, \`remarks\`, \`created_date\`, \`created_by\`, \`updated_date\`, \`updated_by\`) VALUES
(1, 1, 'Live Code working', '2025-06-06 11:48:43', 1, NULL, 0),
(2, 0, 'work Done', '2025-06-06 11:50:07', 1, NULL, 0),
(3, 1, 'Live Code working', '2025-06-06 12:12:54', 1, NULL, 0),
(4, 0, 'work Done', '2025-06-06 12:16:27', 1, NULL, 0);
`;

test("maintenance SQL parser preserves the four original history rows", () => {
  const records = parseMaintenanceSql(sqlFixture);

  assert.equal(records.length, 4);
  assert.deepEqual(records.map(({ id, maintenance_status }) => [
    id,
    maintenance_status,
  ]), [[1, 1], [2, 0], [3, 1], [4, 0]]);
  assert.equal(records[0].remarks, "Live Code working");
  assert.equal(records[3].created_date, "2025-06-06 12:16:27");
  assert.equal(records[3].updated_date, null);
  assert.equal(records[3].created_by, 1);
});

test("migration plan inserts only missing records and preserves online status", () => {
  const records = parseMaintenanceSql(sqlFixture);
  const plan = planMaintenanceMigration(records, []);

  assert.deepEqual(plan.insertRecords.map(({ id }) => id), [1, 2, 3, 4]);
  assert.equal(plan.beforeStatus, 0);
  assert.equal(plan.afterStatus, 0);
  assert.equal(plan.statusWouldChange, false);

  const repeatedPlan = planMaintenanceMigration(records, records);
  assert.deepEqual(repeatedPlan.identicalIds, [1, 2, 3, 4]);
  assert.deepEqual(repeatedPlan.insertRecords, []);
});

test("migration plan rejects conflicting existing IDs without overwriting", () => {
  const records = parseMaintenanceSql(sqlFixture);
  const conflicting = { ...records[0], remarks: "Different note" };

  assert.throws(
    () => planMaintenanceMigration(records, [conflicting]),
    /already exists with different data/
  );
});

test("migration plan blocks an unintended portal status change", () => {
  const records = parseMaintenanceSql(sqlFixture);
  const currentHistory = [
    { ...records[0] },
    { ...records[1] },
    { ...records[2] },
  ];
  const plan = planMaintenanceMigration(records, currentHistory);

  assert.equal(plan.beforeStatus, 1);
  assert.equal(plan.afterStatus, 0);
  assert.equal(plan.statusWouldChange, true);
});

test("migration plan preserves a later current portal status", () => {
  const records = parseMaintenanceSql(sqlFixture);
  const currentHistory = [
    ...records,
    { ...records[3], id: 5, maintenance_status: 1 },
  ];
  const plan = planMaintenanceMigration(records, currentHistory);

  assert.equal(plan.beforeStatus, 1);
  assert.equal(plan.afterStatus, 1);
  assert.equal(plan.statusWouldChange, false);
  assert.equal(plan.projectedLatestId, 5);
});

test("maintenance parser rejects altered schema or incomplete source rows", () => {
  assert.throws(
    () => parseMaintenanceSql(sqlFixture.replace("varchar(255)", "varchar(200)")),
    /Unexpected SQL type/
  );
  assert.throws(
    () => parseMaintenanceSql(
      sqlFixture.replace(
        /,\n\(4, 0, 'work Done', '2025-06-06 12:16:27', 1, NULL, 0\);/,
        ";"
      )
    ),
    /four original maintenance records/
  );
});
