import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/access?mode=login", { replace: true });
  }

  const linkClass = ({ isActive }) =>
    `nav-link ${isActive ? "text-white fw-bold" : "text-white-50"}`;

  return (
    <nav className="navbar navbar-expand-lg navbar-dark border-bottom" style={{ backgroundColor: '#000000', opacity: 1 }}>
      <div className="container">
        <span className="navbar-brand fw-bold text-white">Portal IA</span>

        <div className="navbar-nav me-auto ms-3 gap-2">
          <NavLink to="/dashboard" className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/profile" className={linkClass}>
            Profile
          </NavLink>
          <NavLink to="/analysis" className={linkClass}>
            Analysis
          </NavLink>
        </div>

        <div className="d-flex align-items-center gap-3">
          {status === "authed" ? (
            <>
              <span className="small text-white">
                User: <strong>{user?.username}</strong>
              </span>
              <button className="btn btn-outline-light btn-sm rounded-pill px-3 fw-semibold" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <NavLink className="btn btn-light btn-sm rounded-pill px-3 fw-semibold text-dark" to="/access?mode=login">
              Login
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  );
}
