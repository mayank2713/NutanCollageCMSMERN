import assert from "node:assert/strict";
import test from "node:test";

import Counter from "../modules/menu/counter.model.js";
import { initializeSequenceCounter } from "./counter.util.js";

test("sequence initialization advances to persisted maximum without resetting", async () => {
  const originalUpdateOne = Counter.updateOne;
  const session = {};
  const calls = {};
  const query = {
    sort(value) {
      calls.sort = value;
      return this;
    },
    select(value) {
      calls.select = value;
      return this;
    },
    session(value) {
      calls.querySession = value;
      return this;
    },
    async lean() {
      return { id: 8 };
    },
  };
  const model = {
    findOne() {
      return query;
    },
  };

  Counter.updateOne = async (...args) => {
    calls.update = args;
    return { acknowledged: true };
  };

  try {
    await initializeSequenceCounter(
      "acl_log_id",
      model,
      "id",
      session
    );

    assert.deepEqual(calls.sort, { id: -1 });
    assert.equal(calls.select, "id");
    assert.equal(calls.querySession, session);
    assert.deepEqual(calls.update, [
      { _id: "acl_log_id" },
      { $max: { sequence_value: 8 } },
      { upsert: true, session },
    ]);
  } finally {
    Counter.updateOne = originalUpdateOne;
  }
});
