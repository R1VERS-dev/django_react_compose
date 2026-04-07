export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// Configuración base de la API usando Fetch
export const API_URL = "/api";

export async function fetchApi(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  // CSRF token de las cookies (si está usando sesión)
  const getCookie = (name) => {
    let cookieValue = null;
    if (document.cookie && document.cookie !== "") {
      const cookies = document.cookie.split(";");
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.substring(0, name.length + 1) === name + "=") {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue;
  };

  if (options.method && options.method.toUpperCase() !== "GET") {
    headers["X-CSRFToken"] = getCookie("csrftoken");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include", // Enviar cookies siempre
  });

  if (!response.ok) {
    let errData;
    try {
      errData = await response.json();
    } catch {
      errData = { detail: "An unexpected error occurred." };
    }
    throw new ApiError(errData.detail || "API Error", response.status, errData);
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}