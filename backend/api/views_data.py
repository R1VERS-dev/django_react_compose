import base64
import io
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")  # necesario en server/docker
import matplotlib.pyplot as plt
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.contrib.auth.decorators import login_required
from .models import UploadedDataset
from .utils import json_error

def _get_dataset_or_404(user, dataset_id):
    ds = UploadedDataset.objects.filter(user=user, dataset_id=dataset_id).first()
    return ds

def _load_df(dataset: UploadedDataset) -> pd.DataFrame:
    # Se asume CSV; cada equipo puede extender a separadores o encoding
    return pd.read_csv(dataset.file.path)

def _fig_to_base64(fig) -> str:
    buf = io.BytesIO()
    fig.savefig(buf, format="png", bbox_inches="tight", dpi=130)
    plt.close(fig)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode("utf-8")

@login_required
@require_http_methods(["POST"])
def upload_csv_view(request):
    if "file" not in request.FILES:
        return json_error("file is required", status=400)

    f = request.FILES["file"]
    name = f.name or "data.csv"
    if not name.lower().endswith(".csv"):
        return json_error("Only .csv files are allowed", status=400)

    ds = UploadedDataset.objects.create(
        user=request.user,
        original_name=name,
        file=f,
    )

    # Meta rápida (para UI)
    try:
        df = _load_df(ds)
        cols = list(df.columns)
        numeric_cols = list(df.select_dtypes(include=[np.number]).columns)
        n_rows, n_cols = int(df.shape[0]), int(df.shape[1])
    except Exception as e:
        ds.delete()
        return json_error(f"Could not read CSV: {str(e)}", status=400)

    return JsonResponse({
        "dataset_id": str(ds.dataset_id),
        "filename": name,
        "n_rows": n_rows,
        "n_cols": n_cols,
        "columns": cols,
        "numeric_columns": numeric_cols,
    })


@login_required
@require_http_methods(["GET"])
def dataset_meta_view(request, dataset_id):
    ds = _get_dataset_or_404(request.user, dataset_id)
    if not ds:
        return json_error("Dataset not found", status=404)

    try:
        df = _load_df(ds)
        cols = list(df.columns)
        numeric_cols = list(df.select_dtypes(include=[np.number]).columns)
        n_rows, n_cols = int(df.shape[0]), int(df.shape[1])
    except Exception as e:
        return json_error(f"Could not read CSV: {str(e)}", status=400)

    return JsonResponse({
        "dataset_id": str(ds.dataset_id),
        "filename": ds.original_name,
        "n_rows": n_rows,
        "n_cols": n_cols,
        "columns": cols,
        "numeric_columns": numeric_cols,
    })


# 1. Distribución de Churn
@login_required
@require_http_methods(["GET"])
def plot_churn_distribution_view(request, dataset_id):
    ds = _get_dataset_or_404(request.user, dataset_id)
    if not ds:
        return json_error("Dataset not found", status=404)

    df = _load_df(ds)
    if "Churn" not in df.columns:
        return json_error("Column 'Churn' not found in dataset. Needs to be the Telco Customer Churn dataset.", status=400)

    churn_counts = df["Churn"].value_counts()
    total_clients = sum(churn_counts)

    fig = plt.figure(figsize=(6, 4))
    ax = fig.add_subplot(111)
    # Colores tipo Apple minimalista (azul y gris o rojo)
    churn_counts.plot(kind="bar", ax=ax, color=["#007AFF", "#FF3B30"], edgecolor="none", alpha=0.8)
    
    # Añadir los porcentajes encima de cada barra
    for p in ax.patches:
        height = p.get_height()
        percentage = f'{100 * height / total_clients:.1f}%'
        ax.annotate(percentage, (p.get_x() + p.get_width() / 2., height),
                    ha='center', va='bottom', xytext=(0, 5), textcoords='offset points',
                    fontweight='bold', color='#333333')
    ax.set_title("Distribución de Churn", fontweight="bold")
    ax.set_xlabel("Churn")
    ax.set_ylabel("Cantidad de Clientes")
    
    # Estilo minimalista
    ax.spines['top'].set_visible(False)
    ax.spines['right'].set_visible(False)
    ax.grid(axis='y', linestyle='--', alpha=0.5)
    plt.xticks(rotation=0)

    fig.tight_layout()

    return JsonResponse({
        "title": "Distribución de Churn",
        "image_base64": _fig_to_base64(fig),
    })


# 2. InternetService vs Churn (Bar chart)
@login_required
@require_http_methods(["GET"])
def plot_internet_vs_churn_view(request, dataset_id):
    ds = _get_dataset_or_404(request.user, dataset_id)
    if not ds:
        return json_error("Dataset not found", status=404)

    df = _load_df(ds)
    if "InternetService" not in df.columns or "Churn" not in df.columns:
        return json_error("Required columns ('InternetService', 'Churn') not found in dataset.", status=400)

    # Agrupar datos por InternetService y Churn
    churn_internet = pd.crosstab(df['InternetService'], df['Churn'])
    total_clients = len(df.dropna(subset=['InternetService', 'Churn']))

    fig = plt.figure(figsize=(7, 4.5))
    ax = fig.add_subplot(111)
    
    # Colores minimalist Apple
    churn_internet.plot(kind="bar", stacked=False, ax=ax, color=["#E5E5EA", "#FF3B30"], edgecolor="none", alpha=0.9)

    # Añadir porcentajes a las barras
    for p in ax.patches:
        height = p.get_height()
        if height > 0:
            percentage = f'{100 * height / total_clients:.1f}%'
            ax.annotate(percentage, (p.get_x() + p.get_width() / 2., height),
                        ha='center', va='bottom', xytext=(0, 5), textcoords='offset points',
                        fontsize=9, color='#333333')
    ax.set_title("Internet Service vs Churn", fontweight="bold")
    ax.set_xlabel("Servicio de Internet")
    ax.set_ylabel("Cantidad")
    
    ax.spines['top'].set_visible(False)
    ax.spines['right'].set_visible(False)
    ax.grid(axis='y', linestyle='--', alpha=0.5)
    plt.xticks(rotation=0)
    plt.legend(title='Churn', frameon=False)
    
    fig.tight_layout()

    return JsonResponse({
        "title": "Internet Service vs Churn",
        "image_base64": _fig_to_base64(fig),
    })


# 3. Tenure vs Churn (Histograma)
@login_required
@require_http_methods(["GET"])
def plot_tenure_vs_churn_view(request, dataset_id):
    ds = _get_dataset_or_404(request.user, dataset_id)
    if not ds:
        return json_error("Dataset not found", status=404)

    df = _load_df(ds)
    if "tenure" not in df.columns or "Churn" not in df.columns:
        return json_error("Required columns ('tenure', 'Churn') not found in dataset.", status=400)

    # Separar tenure por Churn status
    tenure_no_churn = df[df['Churn'] == 'No']['tenure'].dropna()
    tenure_yes_churn = df[df['Churn'] == 'Yes']['tenure'].dropna()

    fig = plt.figure(figsize=(7, 4.5))
    ax = fig.add_subplot(111)
    
    ax.hist(tenure_no_churn, bins=30, color='#007AFF', alpha=0.6, label='No Churn (Se quedan)')
    ax.hist(tenure_yes_churn, bins=30, color='#FF3B30', alpha=0.6, label='Churn (Se van)')
    
    ax.set_title("Relación: Tiempo como Cliente (Tenure) vs Probabilidad de Churn", fontweight="bold")
    ax.set_xlabel("Meses como Cliente (Tenure)")
    ax.set_ylabel("Frecuencia")
    
    ax.spines['top'].set_visible(False)
    ax.spines['right'].set_visible(False)
    ax.grid(axis='y', linestyle='--', alpha=0.5)
    plt.legend(frameon=False)
    
    fig.tight_layout()

    return JsonResponse({
        "title": "Tenure vs Churn (Histogram)",
        "image_base64": _fig_to_base64(fig),
    })
