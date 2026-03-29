import axios from "axios";

// ✅ Base API client
const apiClient = axios.create({
  baseURL: "http://localhost:8080", // <-- replace with your backend port
});

// Attach token automatically
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// LOGIN
export const login = async ({ username, password }) => {
  try {
    const res = await apiClient.post("/api/auth/login", { username, password });
    if (res.data.token) {
      localStorage.setItem("authToken", res.data.token);
    }
    return res;
  } catch (err) {
    // Return proper error
    console.error("API login error:", err.response || err);
    throw err.response?.data || { error: "Backend not reachable" };
  }
};

// REGISTER
export const register = async ({ username, password, role }) => {
  try {
    const res = await apiClient.post("/api/auth/register", { username, password, role });
    if (res.data.token) {
      localStorage.setItem("authToken", res.data.token);
    }
    return res;
  } catch (err) {
    console.error("API register error:", err.response || err);
    throw err.response?.data || { error: "Backend not reachable" };
  }
};

// LOGOUT
export const logout = () => {
  localStorage.removeItem("authToken");
};

// GET BILLS
export const getBills = async () => {
  const res = await apiClient.get("/api/bills");

  // Normalize payload: backend returns { bills: [...] }
  if (res && res.data && Array.isArray(res.data.bills)) {
    return { ...res, data: res.data.bills };
  }

  // Fallback when backend may already return array
  if (res && Array.isArray(res.data)) {
    return res;
  }

  // Defensive fallback
  return { ...res, data: [] };
};

// ADD BILL
export const addBill = async (billData) => {
  const res = await apiClient.post("/api/bills", billData);
  return res;
};

// UPLOAD BILL
export const uploadBill = async (formDataOrFile) => {
  let body;

  if (formDataOrFile instanceof FormData) {
    body = formDataOrFile;
  } else if (formDataOrFile && formDataOrFile.name) {
    body = new FormData();
    body.append("file", formDataOrFile);
  } else {
    throw new Error("uploadBill expects a File or FormData");
  }

  const res = await apiClient.post("/api/bills/upload", body, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res;
};

// PREDICT BILL
export const predictBill = async (data) => {
  const res = await apiClient.post("/api/bills/predict", data);
  return res;
};

// CHATBOT
export const chatWithBot = async (message) => {
  const res = await apiClient.post("/api/chatbot", { message });

  // Normalize path (some servers may send {reply})
  if (res?.data?.reply && !res.data.text) {
    return { ...res, data: { ...res.data, text: res.data.reply } };
  }

  return res;
};