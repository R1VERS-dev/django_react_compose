import { fetchApi } from "./api";

export async function checkCsrf() {
  return fetchApi("/auth/csrf/");
}

export async function getMe() {
  return fetchApi("/auth/me/");
}

export async function loginUser(username, password) {
  return fetchApi("/auth/login/", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function logoutUser() {
  return fetchApi("/auth/logout/", {
    method: "POST",
  });
}

export async function registerUser(data) {
  return fetchApi("/auth/register/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function requestRecovery(email) {
  return fetchApi("/auth/recovery/request/", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function confirmRecovery(token, new_password) {
  return fetchApi("/auth/recovery/confirm/", {
    method: "POST",
    body: JSON.stringify({ token, new_password }),
  });
}
