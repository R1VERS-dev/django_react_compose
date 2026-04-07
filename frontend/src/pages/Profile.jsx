import { useEffect, useState } from "react";
import { getProfile, updateProfile } from "../services/profile";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/api";
import Spinner from "../components/ui/Spinner";
import TextField from "../components/ui/TextField";
import Alert from "../components/ui/Alert";

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const [form, setForm] = useState({
    email: "",
    full_name: "",
    team_name: "",
    university_id: "",
    project_name: "",
    dataset_name: "",
    target_variable: "",
    problem_type: "classification",
    model_choice: "",
    notes: "",
  });

  async function loadProfile() {
    try {
      setLoading(true);
      setError(null);
      const data = await getProfile();
      setProfile(data);
      setForm({
        email: data.email || "",
        full_name: data.full_name || "",
        team_name: data.team_name || "",
        university_id: data.university_id || "",
        project_name: data.project_name || "",
        dataset_name: data.dataset_name || "",
        target_variable: data.target_variable || "",
        problem_type: data.problem_type || "classification",
        model_choice: data.model_choice || "",
        notes: data.notes || "",
      });
    } catch (err) {
      setError("Error loading profile: " + (err instanceof ApiError ? err.message : err.message));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      setSaving(true);
      const res = await updateProfile(form);
      setProfile(res.profile);
      setMessage("Profile saved successfully.");
      
      // Limpiar mensaje tras unos segundos
      setTimeout(() => setMessage(null), 4000);
    } catch (err) {
      if (err instanceof ApiError && err.data?.errors) {
        const errStrings = Object.entries(err.data.errors).map(([k, v]) => `${document.getElementById(k)?.previousSibling?.textContent || k}: ${v}`);
        setError("Validation error: " + errStrings.join(", "));
      } else {
        setError(err instanceof ApiError ? err.message : "Network error");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-wrap d-flex justify-content-center align-items-center">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      {/* Notificación Flotante (Toast) para el éxito al nivel más alto */}
      {message && (
        <div className="position-fixed top-0 end-0 p-4" style={{ zIndex: 9999, marginTop: '20px', animation: 'fadeIn 0.3s ease-in-out' }}>
          <div className="shadow-lg p-3 d-flex align-items-center gap-3" style={{ borderRadius: '14px', minWidth: '280px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', border: '1px solid rgba(0,0,0,0.05)', borderLeft: '5px solid #34C759' }}>
            <div style={{ color: '#34C759' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16">
                <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/>
              </svg>
            </div>
            <div>
              <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>Success</div>
              <div className="mb-0 text-muted" style={{ fontSize: '0.85rem' }}>{message}</div>
            </div>
          </div>
        </div>
      )}

      <div className="page-wrap d-flex justify-content-center py-5">
        <div className="container" style={{ maxWidth: 800 }}>
          <div className="glass-card shadow-sm p-5">
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div>
                <h2 className="mb-1 apple-title fs-3">User Profile</h2>
                <p className="text-muted opacity-75 mb-0">Manage your ML project and account settings</p>
              </div>
            </div>

            {error && <Alert variant="danger" title="Error">{error}</Alert>}

            <form onSubmit={handleSubmit}>
            <div className="row g-4">
              <div className="col-12">
                <h5 className="border-bottom pb-2 fw-semibold">1. Account & Identity</h5>
              </div>
              
              <div className="col-md-6">
                <TextField 
                  id="email" 
                  name="email" 
                  label="Email Address" 
                  value={form.email} 
                  onChange={handleChange} 
                  placeholder="contact@example.com"
                />
              </div>
              <div className="col-md-6">
                <div className="mb-3">
                  <label className="form-label text-muted small fw-semibold mb-1">Username (Read-only)</label>
                  <input type="text" className="form-control form-control-lg" value={user?.username || ''} disabled style={{ background: 'rgba(0,0,0,0.05)', borderRadius: '10px' }} />
                </div>
              </div>

              <div className="col-md-12">
                <TextField 
                  id="full_name" 
                  name="full_name" 
                  label="Full Name" 
                  value={form.full_name} 
                  onChange={handleChange} 
                />
              </div>

              <div className="col-md-6">
                <TextField 
                  id="team_name" 
                  name="team_name" 
                  label="Team Name" 
                  value={form.team_name} 
                  onChange={handleChange} 
                  placeholder="Optional"
                />
              </div>

              <div className="col-md-6">
                <TextField 
                  id="university_id" 
                  name="university_id" 
                  label="University ID (Matrícula)" 
                  value={form.university_id} 
                  onChange={handleChange} 
                  placeholder="Optional"
                />
              </div>

              <div className="col-12 mt-4">
                <h5 className="border-bottom pb-2 fw-semibold">2. IA Project Settings</h5>
              </div>

              <div className="col-md-6">
                <TextField 
                  id="project_name" 
                  name="project_name" 
                  label="Project Name" 
                  value={form.project_name} 
                  onChange={handleChange} 
                />
              </div>

              <div className="col-md-6">
                <TextField 
                  id="dataset_name" 
                  name="dataset_name" 
                  label="Dataset Source" 
                  value={form.dataset_name} 
                  onChange={handleChange} 
                />
              </div>

              <div className="col-md-4">
                <div className="mb-3">
                  <label htmlFor="problem_type" className="form-label text-muted small fw-semibold mb-1">Problem Type</label>
                  <select 
                    id="problem_type" 
                    name="problem_type" 
                    className="form-select form-select-lg" 
                    value={form.problem_type} 
                    onChange={handleChange}
                    style={{ borderRadius: '10px', border: '1px solid rgba(0,0,0,0.1)', background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(5px)' }}
                  >
                    <option value="classification">Classification</option>
                    <option value="regression">Regression</option>
                  </select>
                </div>
              </div>

              <div className="col-md-4">
                <TextField 
                  id="target_variable" 
                  name="target_variable" 
                  label="Target Variable" 
                  value={form.target_variable} 
                  onChange={handleChange} 
                />
              </div>

              <div className="col-md-4">
                <TextField 
                  id="model_choice" 
                  name="model_choice" 
                  label="Model Chosen" 
                  value={form.model_choice} 
                  onChange={handleChange} 
                  placeholder="e.g. Random Forest"
                />
              </div>

              <div className="col-12 mt-4">
                <h5 className="border-bottom pb-2 fw-semibold">3. Additional Notes</h5>
              </div>

              <div className="col-12">
                <div className="mb-3">
                  <label htmlFor="notes" className="form-label text-muted small fw-semibold mb-1">Notes (max 500 chars)</label>
                  <textarea 
                    id="notes" 
                    name="notes" 
                    className="form-control" 
                    rows="3" 
                    value={form.notes} 
                    onChange={handleChange}
                    style={{ borderRadius: '10px', border: '1px solid rgba(0,0,0,0.1)', background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(5px)' }}
                  />
                  <div className="text-end small text-muted mt-1">{form.notes.length}/500</div>
                </div>
              </div>
            </div>

            <div className="d-flex justify-content-end mt-4 pt-3 border-top">
              <button type="submit" className="btn btn-dark px-5 py-2 rounded-pill fw-semibold" disabled={saving}>
                {saving ? (
                  <span className="d-inline-flex align-items-center gap-2">
                    <Spinner size="sm" /> Saving...
                  </span>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
      </div>
    </>
  );
}