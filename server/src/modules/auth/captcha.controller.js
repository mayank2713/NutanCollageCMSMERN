
import svgCaptcha from "svg-captcha";
import crypto from "node:crypto";

const CAPTCHA_EXPIRY = 20 * 60 * 1000;

function hashCaptcha(answer, salt) {
  return crypto
    .createHash("sha256")
    .update(salt + answer.toUpperCase())
    .digest("hex");
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

// Generate a new CAPTCHA
export async function generateCaptcha(req, res) {
  try {
    const captcha = svgCaptcha.create({
    size: 6,
    width: 240,
    height: 80,
    fontSize: 38,
    background: "#ffffff",
    color: true,
    noise: 1,
    charPreset: "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
});

    const salt = crypto.randomBytes(16).toString("hex");

    req.session.captchaChallenge = {
      salt,
      answerHash: hashCaptcha(captcha.text, salt),
      expiresAt: Date.now() + CAPTCHA_EXPIRY,
    };

    await saveSession(req);

    const image = Buffer.from(captcha.data).toString("base64");

    res.set("Cache-Control", "no-store, no-cache, must-revalidate");

    return res.status(200).json({
      success: true,
      data: {
        image: `data:image/svg+xml;base64,${image}`,
      },
    });
  } catch (error) {
    console.error("CAPTCHA generation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate security code.",
    });
  }
}

// Verify and consume CAPTCHA (single-use)
export async function consumeCaptcha(req, suppliedAnswer) {
  const challenge = req.session?.captchaChallenge;

  // Consume the challenge before checking the submitted answer.
  if (req.session) {
    delete req.session.captchaChallenge;
    await saveSession(req);
  }

  if (
    !challenge ||
    !challenge.salt ||
    !challenge.answerHash ||
    !challenge.expiresAt ||
    Date.now() > challenge.expiresAt
  ) {
    return false;
  }

  const answer = String(suppliedAnswer ?? "").trim().toUpperCase();

  if (!answer) {
    return false;
  }

  const submittedHash = hashCaptcha(answer, challenge.salt);

  const expectedBuffer = Buffer.from(challenge.answerHash, "hex");
  const submittedBuffer = Buffer.from(submittedHash, "hex");

  if (
    expectedBuffer.length !== submittedBuffer.length ||
    expectedBuffer.length === 0
  ) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, submittedBuffer);
}
