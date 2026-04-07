import { fetchApi } from "./api";

export async function getProfile() {
  return fetchApi("/profile/");
}

export async function updateProfile(data) {
  return fetchApi("/profile/", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}
