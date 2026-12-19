
import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV && window.location.port === "5175"
    ? "/api"
    : "http://localhost:5000/api");

const api = axios.create({
  baseURL,

  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
