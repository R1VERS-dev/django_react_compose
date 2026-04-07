import { useMemo, useState } from "react";
import Alert from "../components/ui/Alert";
import Spinner from "../components/ui/Spinner";
import { uploadCsv, plotMissing, plotHistogram, plotCorrelation } from "../services/analysis";

function PlotCard({ title, image_base64 }) {
  return (
    <div className="glass-card shadow-sm h-100">
      <div className="card-body d-flex flex-column p-4">
        <h6 className="mb-3 apple-title fs-5 fw-bold">{title}</h6>
        <div className="flex-grow-1 d-flex justify-content-center align-items-center bg-light rounded" style={{ minHeight: '300px', overflow: 'hidden' }}>
          <img
            alt={title}
            className="img-fluid"
            src={`data:image/png;base64,${image_base64}`}
            style={{ objectFit: 'contain', width: '100%', height: '100%', borderRadius: '8px' }}
          />
        </div>
      </div>
    </div>
  );
}

export default function Analysis() {
  const [file, setFile] = useState(null);
  const [dataset, setDataset] = useState(null); // {dataset_id, columns, numeric_columns...}

  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState({ missing: false, hist: false, corr: false });

  const [error, setError] = useState(null);
  const [plots, setPlots] = useState([]); // array of {title, image_base64}

  async function onUpload(e) {
    e.preventDefault();
    setError(null);

    if (!file) {
      setError("CSV file is required.");
      return;
    }

    try {
      setUploading(true);
      const res = await uploadCsv(file);
      setDataset(res);
      setPlots([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setUploading(false);
    }
  }

  async function runMissing() {
    setError(null);
    if (!dataset?.dataset_id) return;

    try {
      setBusy((p) => ({ ...p, missing: true }));
      const res = await plotMissing(dataset.dataset_id);
      setPlots((p) => [...p, res]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy((p) => ({ ...p, missing: false }));
    }
  }

  async function runHistogram() {
    setError(null);
    if (!dataset?.dataset_id) return;

    try {
      setBusy((p) => ({ ...p, hist: true }));
      // We pass an empty column, the backend logic handles the specific telco-customer-churn plot.
      const res = await plotHistogram(dataset.dataset_id, "");
      setPlots((p) => [...p, res]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy((p) => ({ ...p, hist: false }));
    }
  }

  async function runCorrelation() {
    setError(null);
    if (!dataset?.dataset_id) return;

    try {
      setBusy((p) => ({ ...p, corr: true }));
      const res = await plotCorrelation(dataset.dataset_id);
      setPlots((p) => [...p, res]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy((p) => ({ ...p, corr: false }));
    }
  }

  return (
    <div className="page-wrap d-flex justify-content-center py-5">
      <div className="container" style={{ maxWidth: 1200 }}>
        
        <div className="d-flex align-items-center justify-content-between mb-4 px-2">
          <div>
            <h2 className="mb-1 apple-title fs-2">Dataset Analysis</h2>
            <p className="text-muted mb-0 opacity-75">
              Upload your CSV to compute Telco Churn metrics securely on our backend infrastructure.
            </p>
          </div>
        </div>

        {error && <Alert variant="danger" title="Analysis Error">{error}</Alert>}

        <div className="row g-4">
          <div className="col-lg-5">
            <div className="glass-card shadow-sm mb-4">
              <div className="card-body p-4">
                <h5 className="mb-3 fw-bold apple-subtitle fs-5 border-bottom pb-2">Step 1 — Upload Dataset</h5>

                <form onSubmit={onUpload} className="d-flex flex-column gap-3">
                  <div className="mb-1">
                    <label className="form-label small fw-semibold text-muted">Select CSV file</label>
                    <input
                      type="file"
                      accept=".csv"
                      className="form-control form-control-lg"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      style={{ borderRadius: '10px', background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(5px)' }}
                    />
                  </div>
                  <button className="btn btn-dark w-100 rounded-pill py-2 fw-semibold" disabled={uploading}>
                    {uploading ? (
                      <span className="d-inline-flex align-items-center gap-2">
                        <Spinner size="sm" /> Uploading dataset...
                      </span>
                    ) : (
                      "Upload and Parse CSV"
                    )}
                  </button>
                </form>

                {dataset && (
                  <div className="mt-4 p-3 bg-light rounded shadow-sm border small d-flex flex-column gap-1">
                    <div className="d-flex justify-content-between">
                      <strong className="text-muted">Dataset ID:</strong> <code className="text-dark bg-white px-2 rounded border">{dataset.dataset_id}</code>
                    </div>
                    <div className="d-flex justify-content-between">
                      <strong className="text-muted">Rows:</strong> <span>{dataset.n_rows}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <strong className="text-muted">Columns:</strong> <span>{dataset.n_cols}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <strong className="text-muted">Numeric features:</strong> <span>{dataset.numeric_columns?.length || 0}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="glass-card shadow-sm">
              <div className="card-body p-4">
                <h5 className="mb-3 fw-bold apple-subtitle fs-5 border-bottom pb-2">Step 2 — Generate Insights</h5>

                {!dataset ? (
                  <div className="text-center p-4">
                    <p className="text-muted mb-0 small">Please upload a dataset first to unlock computation models.</p>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3 mt-3">
                    <button className="btn btn-outline-dark rounded-pill fw-semibold py-2 text-start px-4 d-flex justify-content-between align-items-center" onClick={runMissing} disabled={busy.missing}>
                      <span>1. Distribución de Churn</span>
                      {busy.missing && <Spinner size="sm" />}
                    </button>

                    <button className="btn btn-outline-dark rounded-pill fw-semibold py-2 text-start px-4 d-flex justify-content-between align-items-center" onClick={runHistogram} disabled={busy.hist}>
                      <span>2. InternetService vs Churn</span>
                      {busy.hist && <Spinner size="sm" />}
                    </button>

                    <button className="btn btn-outline-dark rounded-pill fw-semibold py-2 text-start px-4 d-flex justify-content-between align-items-center" onClick={runCorrelation} disabled={busy.corr}>
                      <span>3. Tenure vs Prob. de Churn</span>
                      {busy.corr && <Spinner size="sm" />}
                    </button>
                    
                    <div className="small text-muted mt-3 p-3 bg-light rounded text-center opacity-75 fst-italic">
                      "Computed securely on Django backend, using python pandas and matplotlib."
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <h5 className="mb-3 ps-2 opacity-75">Rendered Visualizations ({plots.length}/3)</h5>
            {plots.length === 0 ? (
              <div className="h-100 w-100 d-flex justify-content-center align-items-center bg-transparent border-dashed rounded p-5" style={{ minHeight: '400px', border: '2px dashed rgba(0,0,0,0.1)' }}>
                <p className="text-muted mb-0">No insights generated yet. Click the buttons on the left.</p>
              </div>
            ) : (
              <div className="row g-4">
                {plots.map((p, idx) => (
                  <div className="col-12" key={idx}>
                    <PlotCard title={p.title} image_base64={p.image_base64} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
