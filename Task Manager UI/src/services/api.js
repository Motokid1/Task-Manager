// ============================================================
// API Service Layer (CORS FIXED USING VITE PROXY)
// ============================================================

const BASE_URL = "http://localhost:8000";

// ----------------------------------------------------------
// Get JWT Token
// ----------------------------------------------------------
function getToken() {
  return localStorage.getItem("access_token");
}

// ----------------------------------------------------------
// Auth Headers
// ----------------------------------------------------------
function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
    Accept: "application/json",
  };
}

// ----------------------------------------------------------
// Base Request Function
// ----------------------------------------------------------
async function request(method, path, body = null, auth = true) {
  const options = {
    method,
    headers: auth
      ? authHeaders()
      : {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${BASE_URL}${path}`, options);

    // Handle empty response (DELETE)
    if (response.status === 204) return null;

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Something went wrong");
    }

    return data;
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

// ============================================================
// AUTH API
// ============================================================

export const authAPI = {
  // Register
  register: (username, email, password) =>
    request("POST", "/auth/register", { username, email, password }, false),

  // Login (FORM DATA - IMPORTANT)
  login: async (username, password) => {
    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);

    try {
      const response = await fetch(`${BASE_URL}/auth/login`, {
        method: "POST",
        body: formData,
        headers: {
          Accept: "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Login failed");
      }

      return data;
    } catch (error) {
      console.error("Login Error:", error);
      throw error;
    }
  },

  // Get Current User
  getMe: () => request("GET", "/auth/me"),
};

// ============================================================
// TASKS API
// ============================================================

export const tasksAPI = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams();

    if (filters.completed !== undefined && filters.completed !== "all") {
      params.append("completed", filters.completed);
    }
    if (filters.skip) params.append("skip", filters.skip);
    if (filters.limit) params.append("limit", filters.limit);

    const query = params.toString() ? `?${params}` : "";

    return request("GET", `/tasks/${query}`);
  },

  getOne: (id) => request("GET", `/tasks/${id}`),

  create: (task) => request("POST", "/tasks/", task),

  update: (id, changes) => request("PATCH", `/tasks/${id}`, changes),

  delete: (id) => request("DELETE", `/tasks/${id}`),
};
