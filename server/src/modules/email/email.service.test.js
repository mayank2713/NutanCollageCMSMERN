import test from "node:test";
import assert from "node:assert/strict";
import {
  getSmtpConfig,
  isSmtpConfigured,
  verifySmtpConnection,
  sendPasswordResetEmail,
  sendWelcomeEmail,
} from "./email.service.js";

test("getSmtpConfig reads Gmail SMTP defaults and env variables", () => {
  const cfg = getSmtpConfig({
    SMTP_USER: "cms@example.com",
    SMTP_APP_PASSWORD: "app-password",
  });
  assert.equal(cfg.host, "smtp.gmail.com");
  assert.equal(cfg.port, 587);
  assert.equal(cfg.secure, false);
  assert.equal(cfg.user, "cms@example.com");
  assert.equal(cfg.from, "cms@example.com");
});

test("isSmtpConfigured returns false when credentials are missing", () => {
  assert.equal(isSmtpConfigured({}), false);
  assert.equal(
    isSmtpConfigured({ SMTP_USER: "cms@example.com", SMTP_APP_PASSWORD: "secret" }),
    true
  );
});

test("verifySmtpConnection succeeds with mocked transport", async () => {
  let verified = false;
  const result = await verifySmtpConnection({
    env: { SMTP_USER: "cms@example.com", SMTP_APP_PASSWORD: "secret" },
    transportFactory: () => ({
      verify: async () => {
        verified = true;
      },
    }),
  });
  assert.equal(result.ok, true);
  assert.equal(verified, true);
});

test("sendPasswordResetEmail sends via mocked transport and never throws on SMTP error", async () => {
  let sentPayload = null;
  const okResult = await sendPasswordResetEmail(
    {
      to: "admin@example.com",
      name: "Admin User",
      resetUrl: "http://localhost:5175/reset-password/token123",
    },
    {
      env: {
        SMTP_USER: "cms@example.com",
        SMTP_APP_PASSWORD: "secret",
        MAIL_FROM: "Nutan College <cms@example.com>",
      },
      transportFactory: () => ({
        sendMail: async (payload) => {
          sentPayload = payload;
        },
      }),
    }
  );
  assert.equal(okResult.ok, true);
  assert.equal(sentPayload.to, "admin@example.com");
  assert.match(sentPayload.text, /reset-password\/token123/);

  const failResult = await sendPasswordResetEmail(
    {
      to: "admin@example.com",
      name: "Admin User",
      resetUrl: "http://localhost:5175/reset-password/token123",
    },
    {
      env: { SMTP_USER: "cms@example.com", SMTP_APP_PASSWORD: "secret" },
      transportFactory: () => ({
        sendMail: async () => {
          throw new Error("SMTP unavailable");
        },
      }),
    }
  );
  assert.equal(failResult.ok, false);
  assert.match(failResult.error, /SMTP unavailable/);
});


test("sendWelcomeEmail sends username and temporary password via mocked transport and handles SMTP failure", async () => {
  let sentPayload = null;
  const okResult = await sendWelcomeEmail(
    {
      to: "newuser@example.com",
      name: "New User",
      username: "newuser",
      temporaryPassword: "TempPassword1",
      loginUrl: "http://127.0.0.1:5175/login",
    },
    {
      env: {
        SMTP_USER: "cms@example.com",
        SMTP_APP_PASSWORD: "secret",
        MAIL_FROM: "Nutan College <cms@example.com>",
      },
      transportFactory: () => ({
        sendMail: async (payload) => {
          sentPayload = payload;
        },
      }),
    }
  );
  assert.equal(okResult.ok, true);
  assert.equal(sentPayload.to, "newuser@example.com");
  assert.equal(sentPayload.subject, "Your Nutan College CMS Account Has Been Created");
  assert.match(sentPayload.text, /newuser/);
  assert.match(sentPayload.text, /TempPassword1/);

  const failResult = await sendWelcomeEmail(
    {
      to: "newuser@example.com",
      name: "New User",
      username: "newuser",
      temporaryPassword: "TempPassword1",
      loginUrl: "http://127.0.0.1:5175/login",
    },
    {
      env: { SMTP_USER: "cms@example.com", SMTP_APP_PASSWORD: "secret" },
      transportFactory: () => ({
        sendMail: async () => {
          throw new Error("SMTP unavailable");
        },
      }),
    }
  );
  assert.equal(failResult.ok, false);
  assert.match(failResult.error, /SMTP unavailable/);
});
