import axios from "axios";

// Create configured Axios instance
const api = axios.create({
  baseURL: "http://localhost:3000",
  withCredentials: true, // Crucial for HTTP-only cookie session handling
});

// Response interceptor to format errors uniformly
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data || error.message || "An error occurred";
    return Promise.reject(new Error(message));
  }
);

export default api;
