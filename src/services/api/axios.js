import axios from "axios";

const api = axios.create({
  // ── LOCAL (Daphne on LAN) ──────────────────────────────────
  // baseURL: "http://192.168.29.63:8000/",

  // ── PRODUCTION (Render.com) ────────────────────────────────
  baseURL: "https://aonegt-api.onrender.com/",

  timeout: 50000,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;   