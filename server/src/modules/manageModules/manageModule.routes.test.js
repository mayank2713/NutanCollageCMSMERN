import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import test from "node:test";
import { uploadAttachment } from "./manageModule.routes.js";

test("multipart text fields reach no-upload Manage Module controllers", async () => {
  const app = express();
  app.put("/:moduleKey/:id", uploadAttachment, (req, res) => {
    res.json({
      id: req.params.id,
      title_en: req.body.title_en,
      description_hi: req.body.description_hi,
      description_en: req.body.description_en,
    });
  });

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    const payload = new FormData();
    payload.set("title_en", "Admissions");
    payload.set("description_hi", "प्रवेश");
    payload.set("description_en", "Admission information");
    const response = await fetch(
      `http://127.0.0.1:${address.port}/services/9`,
      { method: "PUT", body: payload }
    );

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      id: "9",
      title_en: "Admissions",
      description_hi: "प्रवेश",
      description_en: "Admission information",
    });
  } finally {
    server.close();
    await once(server, "close");
  }
});
