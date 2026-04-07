import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Spinner from "./ui/Spinner";

export default function ProtectedRoute({ children }) {
  const { status } = useAuth();
  const location = useLocation();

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

  if (status === "unauthed") {
    return <Navigate to={`/access?mode=login&next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return children;
}