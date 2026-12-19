import api from "./api";

export const fetchOwnProfile = async () => {
  const response = await api.get("/profile");
  return response.data?.data?.profile;
};

export const updateOwnProfile = async (profile) => {
  const response = await api.put("/profile", profile);
  return response.data;
};

export const changeOwnPassword = async (payload) => {
  const response = await api.put("/profile/password", payload);
  return response.data;
};

export const requestOwnMobileOtp = async () => {
  const response = await api.post("/profile/mobile-otp");
  return response.data;
};

export const verifyOwnMobileOtp = async (otp) => {
  const response = await api.post("/profile/mobile-otp/verify", { otp });
  return response.data;
};
