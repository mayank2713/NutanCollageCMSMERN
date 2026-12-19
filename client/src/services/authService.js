
import api from "./api";

// Generate CAPTCHA
export const getCaptcha = async () => {
  const response = await api.get("/auth/captcha");
  return response.data;
};

// Admin login
export const loginAdmin = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

// Verify current admin session
export const getCurrentAdmin = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

// Admin logout
export const logoutAdmin = async () => {
  const response = await api.post("/auth/logout");
  return response.data;
};


// Request password reset
export const requestPasswordReset = async (identifier, captcha, deliveryMethod = "email") => {
  const response = await api.post("/auth/forgot-password", {
    identifier,
    captcha,
    deliveryMethod,
  });

  return response.data;
};

export const lookupUsernameRecovery = async (username, captcha) => {
  const response = await api.post("/auth/forgot-password/username", {
    username,
    captcha,
  });

  return response.data;
};

export const deliverUsernameRecovery = async (recoveryRef, deliveryMethod) => {
  const response = await api.post("/auth/forgot-password/username/deliver", {
    recoveryRef,
    deliveryMethod,
  });

  return response.data;
};

// Validate password reset link
export const validatePasswordResetToken = async (token) => {
  const response = await api.get(
    `/auth/reset-password/${encodeURIComponent(token)}`
  );

  return response.data;
};

// Submit new password
export const resetAdminPassword = async ({
  token,
  password,
  confirmPassword,
  captcha,
}) => {
  const response = await api.post("/auth/reset-password", {
    token,
    password,
    confirmPassword,
    captcha,
  });

  return response.data;
};

