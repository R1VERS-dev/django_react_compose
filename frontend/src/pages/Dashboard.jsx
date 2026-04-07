// Dashboard.jsx
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="page-wrap">
      <div className="container py-4" style={{ maxWidth: 700 }}>
        <div className="glass-card">
          <div className="card-body">
            <div className="apple-title">Dashboard (Protected)</div>
            <div className="apple-subtitle">Your account overview</div>

            <hr className="border border-white border-opacity-10" />

            <p className="mb-2">
              Welcome, <strong>{user?.username}</strong>
            </p>
            <p className="mb-0">This route is only available for authenticated users.</p>
          </div>
        </div>
      </div>
    </div>
  );
}