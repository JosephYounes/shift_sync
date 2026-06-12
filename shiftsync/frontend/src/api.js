import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  withCredentials: true,
});

// Auth
export const signup = (data) => api.post("/api/auth/signup", data);
export const login = (data) => api.post("/api/auth/login", data);
export const logout = () => api.post("/api/auth/logout");
export const getMe = () => api.get("/api/auth/me");

// Shifts
export const getOpenShifts = () => api.get("/api/shifts/");
export const getMyShifts = () => api.get("/api/shifts/mine");
export const getAllShifts = () => api.get("/api/shifts/all");
export const createShift = (data) => api.post("/api/shifts/", data);
export const updateShift = (id, data) => api.patch(`/api/shifts/${id}`, data);
export const deleteShift = (id) => api.delete(`/api/shifts/${id}`);

// Swap Requests
export const volunteerForShift = (shiftId) => api.post("/api/swaps/", { shift_id: shiftId });
export const getMySwaps = () => api.get("/api/swaps/mine");
export const getPendingSwaps = () => api.get("/api/swaps/pending");
export const approveSwap = (id, note) => api.patch(`/api/swaps/${id}/approve`, { manager_note: note });
export const denySwap = (id, note) => api.patch(`/api/swaps/${id}/deny`, { manager_note: note });

export default api;
