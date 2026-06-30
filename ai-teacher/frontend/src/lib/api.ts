import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem("refresh_token");
        if (!refresh) throw new Error("No refresh token");
        const { data } = await axios.post(`${API_URL}/auth/token/refresh/`, { refresh });
        localStorage.setItem("access_token", data.access);
        original.headers.Authorization = `Bearer ${data.access}`;
        return api(original);
      } catch {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data: any) => api.post("/auth/register/", data),
  login: (email: string, password: string) =>
    api.post("/auth/login/", { email, password }),
  logout: (refresh: string) => api.post("/auth/logout/", { refresh }),
  getProfile: () => api.get("/auth/profile/"),
  updateProfile: (data: any) => api.patch("/auth/profile/", data),
  changePassword: (data: any) => api.post("/auth/change-password/", data),
  forgotPassword: (email: string) => api.post("/auth/forgot-password/", { email }),
  resetPassword: (data: any) => api.post("/auth/reset-password/", data),
};

// ── Documents ─────────────────────────────────────────────────────────────────
export const documentsAPI = {
  list: () => api.get("/documents/"),
  upload: (formData: FormData) =>
    api.post("/documents/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  get: (id: number) => api.get(`/documents/${id}/`),
  delete: (id: number) => api.delete(`/documents/${id}/`),
};

// ── Analysis ──────────────────────────────────────────────────────────────────
export const analysisAPI = {
  get: (docId: number) => api.get(`/analysis/${docId}/`),
  regenerate: (docId: number) => api.post(`/analysis/${docId}/regenerate/`),
};

// ── Quizzes ───────────────────────────────────────────────────────────────────
export const quizzesAPI = {
  generate: (docId: number, options: any) =>
    api.post(`/quizzes/generate/${docId}/`, options),
  list: (docId?: number) =>
    api.get("/quizzes/", { params: docId ? { document_id: docId } : {} }),
  get: (id: number) => api.get(`/quizzes/${id}/`),
  delete: (id: number) => api.delete(`/quizzes/${id}/`),
  submit: (data: any) => api.post("/quizzes/submit/", data),
  results: () => api.get("/quizzes/results/"),
};

// ── Flashcards ────────────────────────────────────────────────────────────────
export const flashcardsAPI = {
  generate: (docId: number, count?: number) =>
    api.post(`/flashcards/generate/${docId}/`, { count: count || 20 }),
  decks: () => api.get("/flashcards/decks/"),
  deck: (id: number) => api.get(`/flashcards/decks/${id}/`),
  deleteDeck: (id: number) => api.delete(`/flashcards/decks/${id}/`),
  review: (cardId: number, quality: number) =>
    api.post(`/flashcards/review/${cardId}/`, { quality }),
};

// ── Chats ─────────────────────────────────────────────────────────────────────
export const chatsAPI = {
  list: () => api.get("/chats/"),
  create: (data: any) => api.post("/chats/", data),
  get: (id: number) => api.get(`/chats/${id}/`),
  delete: (id: number) => api.delete(`/chats/${id}/`),
  send: (chatId: number, content: string) =>
    api.post(`/chats/${chatId}/send/`, { content }),
};

// ── Study Plans ───────────────────────────────────────────────────────────────
export const plansAPI = {
  generate: (docId: number, data: any) =>
    api.post(`/study-plans/generate/${docId}/`, data),
  list: () => api.get("/study-plans/"),
  get: (id: number) => api.get(`/study-plans/${id}/`),
  delete: (id: number) => api.delete(`/study-plans/${id}/`),
  updateSession: (sessionId: number, data: any) =>
    api.patch(`/study-plans/sessions/${sessionId}/`, data),
};

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsAPI = {
  dashboard: () => api.get("/analytics/dashboard/"),
};

// ── Subscriptions ─────────────────────────────────────────────────────────────
export const subscriptionsAPI = {
  get: () => api.get("/subscriptions/"),
};
