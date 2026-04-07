// Login.jsx
import { useMemo, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/api";

import Alert from "../components/ui/Alert";
import Spinner from "../components/ui/Spinner";
import TextField from "../components/ui/TextField";

// Evita open redirect (básico): solo permitimos rutas internas "/..."
function safeNext(next) {
  if (!next || typeof next !== "string") return "/dashboard";
  if (!next.startsWith("/")) return "/dashboard";
  if (next.startsWith("//")) return "/dashboard";
  return next;
}

function validate({ username, password }) {
  const errors = {};

  if (!username.trim()) errors.username = "Username is required.";
  else if (username.trim().length < 3) errors.username = "Min 3 characters.";

  if (!password) errors.password = "Password is required.";
  else if (password.length < 4) errors.password = "Min 4 characters.";

  return errors;
}

export default function Login() {
  const { login, status } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const nextParam = searchParams.get("next");
  const nextPath = safeNext(nextParam);

  const [form, setForm] = useState({ username: "", password: "" });
  const [touched, setTouched] = useState({ username: false, password: false });

  const [submitError, setSubmitError] = useState(null);
  const [loading, setLoading] = useState(false);

  const errors = useMemo(() => validate(form), [form]);
  const hasErrors = Object.keys(errors).length > 0;

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function touch(name) {
    setTouched((prev) => ({ ...prev, [name]: true }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);

    // Marcar todo como touched al enviar
    setTouched({ username: true, password: true });

    // Si hay errores, no mandamos request
    const currentErrors = validate(form);
    if (Object.keys(currentErrors).length > 0) return;

    try {
      setLoading(true);
      await login(form.username, form.password);
      // Regresa a la ruta original
      navigate(nextPath, { replace: true });
    } catch (err) {
      // Mensajes más claros por tipo de error
      if (err instanceof ApiError) {
        if (err.status === 401 || err.status === 400) {
          setSubmitError("Invalid credentials. Please try again.");
        } else if (err.status >= 500) {
          setSubmitError("Server error. Try again later.");
        } else {
          setSubmitError(err.message);
        }
      } else {
        setSubmitError("Network error. Check connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  // Mientras verificamos sesión al cargar la app
  if (status === "checking") {
    return (
      <div className="page-wrap">
        <div className="container" style={{ maxWidth: 520 }}>
          <div className="glass-card">
            <div className="card-body">
              <div className="d-flex align-items-center gap-2">
                <Spinner />
                <span>Checking session...</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Si ya está autenticado, no debe ver login
  if (status === "authed") {
    return <Navigate to={nextPath} replace />;
  }

  return (
    <div className="page-wrap">
      <div className="container" style={{ maxWidth: 520 }}>
        <div className="glass-card">
          <div className="card-body">
            <div className="mb-4">
              <div className="apple-title">Sign in</div>
              <div className="apple-subtitle">
                Use your Django user credentials.
              </div>
            </div>

            {submitError && (
              <Alert variant="danger" title="Login failed">
                {submitError}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <TextField
                id="username"
                label="Username"
                value={form.username}
                onChange={(e) => setField("username", e.target.value)}
                onBlur={() => touch("username")}
                placeholder="e.g. emiliano"
                autoComplete="username"
                error={errors.username}
                touched={touched.username}
              />

              <TextField
                id="password"
                label="Password"
                type="password"
                value={form.password}
                onChange={(e) => setField("password", e.target.value)}
                onBlur={() => touch("password")}
                placeholder="••••••••"
                autoComplete="current-password"
                error={errors.password}
                touched={touched.password}
              />

              <button
                type="submit"
                className="btn btn-primary w-100"
                disabled={loading || (touched.username || touched.password ? hasErrors : false)}
              >
                {loading ? (
                  <span className="d-inline-flex align-items-center gap-2">
                    <Spinner />
                    Signing in...
                  </span>
                ) : (
                  "Sign in"
                )}
              </button>

              <div className="small text-muted mt-3">
                After login you will be redirected to:{" "}
                <code>{nextPath}</code>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}