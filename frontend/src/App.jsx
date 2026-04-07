import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Access from "./pages/Access";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Analysis from "./pages/Analysis";

export default function App() {
  return (
    <div>
      <Navbar />

      <Routes>
        {/* ruta inicial */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* pública */}
        <Route path="/access" element={<Access />} />
        <Route path="/login" element={<Navigate to="/access?mode=login" replace />} />

        {/* protegidas */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analysis"
          element={
            <ProtectedRoute>
              <Analysis />
            </ProtectedRoute>
          }
        />

        {/* 404 */}
        <Route path="*" element={<p style={{ padding: "2rem" }}>404 Not Found</p>} />
      </Routes>
    </div>
  );
}