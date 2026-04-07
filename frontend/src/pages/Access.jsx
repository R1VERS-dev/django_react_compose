import { useMemo, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/ui/Alert";
import Spinner from "../components/ui/Spinner";
import TextField from "../components/ui/TextField";
import { registerUser, requestRecovery, confirmRecovery } from "../services/auth";

function safeNext(next) {
  if (!next || typeof next !== "string") return "/dashboard";
  if (!next.startsWith("/")) return "/dashboard";
  if (next.startsWith("//")) return "/dashboard";
  return next;
}

function validateLogin({ username, password }) {
  const e = {};
  if (!username.trim()) e.username = "Username is required";
  if (!password) e.password = "Password is required";
  return e;
}

function validateRegister({ username, email, password1, password2 }) {
  const e = {};
  if (!username.trim() || username.trim().length < 3) e.username = "Min 3 characters";
  if (email && !email.includes("@")) e.email = "Invalid email";
  if (!password1 || password1.length < 6) e.password1 = "Min 6 characters";
  if (password1 !== password2) e.password2 = "Passwords do not match";
  return e;
}

function validateRecoveryRequest({ email }) {
  const e = {};
  if (!email.trim() || !email.includes("@")) e.email = "Valid email is required";
  return e;
}

function validateRecoveryConfirm({ token, new_password }) {
  const e = {};
  if (!token.trim()) e.token = "Token is required";
  if (!new_password || new_password.length < 6) e.new_password = "Min 6 characters";
  return e;
}

export default function Access() {
  const { login, status } = useAuth();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const modeParam = sp.get("mode") || "login"; // login | register | recovery
  const nextPath = safeNext(sp.get("next"));
  const [mode, setMode] = useState(modeParam);

  // LOGIN state
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginTouched, setLoginTouched] = useState({ username: false, password: false });

  // REGISTER state
  const [regForm, setRegForm] = useState({ username: "", email: "", password1: "", password2: "" });
  const [regTouched, setRegTouched] = useState({ username: false, email: false, password1: false, password2: false });

  // RECOVERY state
  const [recStep, setRecStep] = useState("request"); // request | confirm
  const [recReq, setRecReq] = useState({ email: "" });
  const [recReqTouched, setRecReqTouched] = useState({ email: false });
  const [recConf, setRecConf] = useState({ token: "", new_password: "" });
  const [recConfTouched, setRecConfTouched] = useState({ token: false, new_password: false });

  // Common UX state
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null); // success info
  const [error, setError] = useState(null);

  const loginErrors = useMemo(() => validateLogin(loginForm), [loginForm]);
  const regErrors = useMemo(() => validateRegister(regForm), [regForm]);
  const recReqErrors = useMemo(() => validateRecoveryRequest(recReq), [recReq]);
  const recConfErrors = useMemo(() => validateRecoveryConfirm(recConf), [recConf]);

  // Mientras se verifica sesión al cargar
  if (status === "checking") {
    return (
      <div className="page-wrap d-flex justify-content-center align-items-center">
        <div className="glass-card shadow-sm p-4">
          <div className="d-flex align-items-center gap-2">
            <Spinner />
            <span>Checking session...</span>
          </div>
        </div>
      </div>
    );
  }

  // Si ya está autenticado, se redirige
  if (status === "authed") {
    return <Navigate to={nextPath} replace />;
  }

  function selectMode(newMode) {
    setError(null);
    setMessage(null);
    setMode(newMode);
    navigate(`/access?mode=${newMode}&next=${encodeURIComponent(nextPath)}`, { replace: true });
  }

  async function submitLogin(e) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoginTouched({ username: true, password: true });

    const eNow = validateLogin(loginForm);
    if (Object.keys(eNow).length) return;

    try {
      setLoading(true);
      await login(loginForm.username, loginForm.password);
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  async function submitRegister(e) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setRegTouched({ username: true, email: true, password1: true, password2: true });

    const eNow = validateRegister(regForm);
    if (Object.keys(eNow).length) return;

    try {
      setLoading(true);
      await registerUser(regForm);
      setMessage("Account created. Redirecting...");
      // Como el backend auto-loguea en register, basta con redirigir a dashboard
      await login(regForm.username, regForm.password1);
      navigate(nextPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.data?.errors) {
        setError("Validation error. Check fields.");
      } else {
        setError(err instanceof ApiError ? err.message : "Network error");
      }
    } finally {
      setLoading(false);
    }
  }

  async function submitRecoveryRequest(e) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setRecReqTouched({ email: true });

    const eNow = validateRecoveryRequest(recReq);
    if (Object.keys(eNow).length) return;

    try {
      setLoading(true);
      const res = await requestRecovery(recReq.email);
      setMessage(res.detail);

      // En DEBUG, el backend puede devolver token para pruebas:
      if (res.token) {
        setRecConf((p) => ({ ...p, token: res.token }));
      }

      setRecStep("confirm");
      setMessage("Recovery token generated. Confirm new password.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  async function submitRecoveryConfirm(e) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setRecConfTouched({ token: true, new_password: true });

    const eNow = validateRecoveryConfirm(recConf);
    if (Object.keys(eNow).length) return;

    try {
      setLoading(true);
      const res = await confirmRecovery(recConf.token, recConf.new_password);
      setMessage(res.detail);

      // Volver a login
      setRecStep("request");
      setRecReq({ email: "" });
      setRecConf({ token: "", new_password: "" });
      selectMode("login");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-wrap d-flex justify-content-center align-items-center">
      <div className="container" style={{ maxWidth: 640 }}>
        <div className="glass-card shadow-sm">
          <div className="card-body p-5">
            <h2 className="mb-2 apple-title fs-3">Access Portal</h2>
            <p className="text-muted mb-4 opacity-75">Login, create account, or recover access.</p>

            <div className="d-flex gap-2 mb-4 flex-wrap">
              <button className={`btn rounded-pill px-4 ${mode === "login" ? "btn-dark shadow-sm" : "btn-light border"}`} onClick={() => selectMode("login")}>
                Login
              </button>
              <button className={`btn rounded-pill px-4 ${mode === "register" ? "btn-dark shadow-sm" : "btn-light border"}`} onClick={() => selectMode("register")}>
                Register
              </button>
              <button className={`btn rounded-pill px-4 ${mode === "recovery" ? "btn-dark shadow-sm" : "btn-light border"}`} onClick={() => selectMode("recovery")}>
                Recovery
              </button>
            </div>

            {error && (
              <Alert variant="danger" title="Error">
                {error}
              </Alert>
            )}
            {message && (
              <Alert variant="success" title="Info">
                {message}
              </Alert>
            )}

            {/* LOGIN */}
            {mode === "login" && (
              <form onSubmit={submitLogin}>
                <TextField
                  id="login_username"
                  label="Username"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm((p) => ({ ...p, username: e.target.value }))}
                  onBlur={() => setLoginTouched((p) => ({ ...p, username: true }))}
                  error={loginErrors.username}
                  touched={loginTouched.username}
                  autoComplete="username"
                />

                <TextField
                  id="login_password"
                  label="Password"
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                  onBlur={() => setLoginTouched((p) => ({ ...p, password: true }))}
                  error={loginErrors.password}
                  touched={loginTouched.password}
                  autoComplete="current-password"
                />

                <button className="btn btn-dark w-100 rounded-pill mt-2 py-2 fw-semibold" disabled={loading}>
                  {loading ? (
                    <span className="d-inline-flex align-items-center gap-2">
                      <Spinner /> Signing in...
                    </span>
                  ) : (
                    "Sign in"
                  )}
                </button>

                <div className="small text-muted mt-4 text-center">
                  After login it will redirect to: <code className="bg-light px-2 py-1 rounded">{nextPath}</code>
                </div>
              </form>
            )}

            {/* REGISTER */}
            {mode === "register" && (
              <form onSubmit={submitRegister}>
                <TextField
                  id="reg_username"
                  label="Username"
                  value={regForm.username}
                  onChange={(e) => setRegForm((p) => ({ ...p, username: e.target.value }))}
                  onBlur={() => setRegTouched((p) => ({ ...p, username: true }))}
                  error={regErrors.username}
                  touched={regTouched.username}
                  autoComplete="username"
                />

                <TextField
                  id="reg_email"
                  label="Email (optional)"
                  value={regForm.email}
                  onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                  onBlur={() => setRegTouched((p) => ({ ...p, email: true }))}
                  error={regErrors.email}
                  touched={regTouched.email}
                  autoComplete="email"
                />

                <TextField
                  id="reg_password1"
                  label="Password"
                  type="password"
                  value={regForm.password1}
                  onChange={(e) => setRegForm((p) => ({ ...p, password1: e.target.value }))}
                  onBlur={() => setRegTouched((p) => ({ ...p, password1: true }))}
                  error={regErrors.password1}
                  touched={regTouched.password1}
                />

                <TextField
                  id="reg_password2"
                  label="Confirm password"
                  type="password"
                  value={regForm.password2}
                  onChange={(e) => setRegForm((p) => ({ ...p, password2: e.target.value }))}
                  onBlur={() => setRegTouched((p) => ({ ...p, password2: true }))}
                  error={regErrors.password2}
                  touched={regTouched.password2}
                />

                <button className="btn btn-dark w-100 rounded-pill mt-3 py-2 fw-semibold" disabled={loading}>
                  {loading ? (
                    <span className="d-inline-flex align-items-center gap-2">
                      <Spinner /> Creating account...
                    </span>
                  ) : (
                    "Create account"
                  )}
                </button>
              </form>
            )}

            {/* RECOVERY */}
            {mode === "recovery" && (
              <div>
                {recStep === "request" && (
                  <form onSubmit={submitRecoveryRequest}>
                    <TextField
                      id="rec_email"
                      label="Email required for recovery token"
                      value={recReq.email}
                      onChange={(e) => setRecReq({ email: e.target.value })}
                      onBlur={() => setRecReqTouched({ email: true })}
                      error={recReqErrors.email}
                      touched={recReqTouched.email}
                      autoComplete="email"
                    />

                    <button className="btn btn-dark w-100 rounded-pill mt-3 py-2 fw-semibold" disabled={loading}>
                      {loading ? (
                        <span className="d-inline-flex align-items-center gap-2">
                          <Spinner /> Requesting token...
                        </span>
                      ) : (
                        "Request recovery token"
                      )}
                    </button>
                  </form>
                )}

                {recStep === "confirm" && (
                  <form onSubmit={submitRecoveryConfirm}>
                    <TextField
                      id="rec_token"
                      label="Recovery Token"
                      value={recConf.token}
                      onChange={(e) => setRecConf((p) => ({ ...p, token: e.target.value }))}
                      onBlur={() => setRecConfTouched((p) => ({ ...p, token: true }))}
                      error={recConfErrors.token}
                      touched={recConfTouched.token}
                    />

                    <TextField
                      id="rec_newpass"
                      label="New password"
                      type="password"
                      value={recConf.new_password}
                      onChange={(e) => setRecConf((p) => ({ ...p, new_password: e.target.value }))}
                      onBlur={() => setRecConfTouched((p) => ({ ...p, new_password: true }))}
                      error={recConfErrors.new_password}
                      touched={recConfTouched.new_password}
                    />

                    <button className="btn btn-dark w-100 rounded-pill mt-3 py-2 fw-semibold" disabled={loading}>
                      {loading ? (
                        <span className="d-inline-flex align-items-center gap-2">
                          <Spinner /> Updating password...
                        </span>
                      ) : (
                        "Confirm new password"
                      )}
                    </button>

                    <div className="text-center mt-3">
                      <button
                        type="button"
                        className="btn btn-link text-muted small"
                        onClick={() => setRecStep("request")}
                      >
                        Back to request token
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
