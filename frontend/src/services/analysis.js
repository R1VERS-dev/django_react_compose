import { fetchApi } from "./api";

// Sube el archivo CSV al backend
export async function uploadCsv(file) {
  const formData = new FormData();
  formData.append("file", file);

  // Evitar que el fetch sobrescriba con Content-Type: application/json
  // Necesitamos multipart/form-data automático que el navegador añade
  const headers = {};
  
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
  
  headers["X-CSRFToken"] = getCookie("csrftoken");

  const response = await fetch("/api/data/upload/", {
    method: "POST",
    headers,
    credentials: "include",
    body: formData, // enviar como formData
  });

  if (!response.ok) {
    let errData;
    try {
      errData = await response.json();
    } catch {
      errData = { detail: "Upload failed." };
    }
    throw new Error(errData.detail || "API Error");
  }

  return response.json();
}

// Estos son los métodos para obtener las gráficas pedidas por el usuario
export async function plotMissing(datasetId) {
  // Ajustado a las URLs definidas en urls.py en frontend. En nuestro Django está como .../plot/missing/ 
  // pero el backend retorna "Distribución de Churn".
  return fetchApi(`/data/${datasetId}/plot/missing/`);
}

export async function plotHistogram(datasetId, histCol) {
  // El backend no usa histCol para la nuestra de InternetService vs Churn, pero pasamos de todos modos.
  return fetchApi(`/data/${datasetId}/plot/histogram/?col=${encodeURIComponent(histCol || "")}`);
}

export async function plotCorrelation(datasetId) {
  // En backend retorna Tenure vs Churn
  return fetchApi(`/data/${datasetId}/plot/correlation/`);
}
