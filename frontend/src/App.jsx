import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate } from "react-router-dom";
import api from "./api";

// Pages
import Login from "./pages/Auth/Login";
import LoginCreator from "./pages/Auth/LoginCreator";
import Register from "./pages/Auth/Register";
import ForgotPassword from "./pages/Auth/ForgotPassword";
import ResetPassword from "./pages/Auth/ResetPassword";
import CustomerDashboard from "./pages/Customer/CustomerDashboard";
import CreatorDashboard from "./pages/Creator/CreatorDashboard";
import AdminDashboard from "./pages/Admin/AdminDashboard";

function AppContent({ auth, setAuth }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post("/logout");
    } catch (err) {
      console.error("Logout request failed:", err.message);
    }
    
    // Always clear credentials locally
    localStorage.removeItem("eventhub_auth");
    setAuth({ loggedIn: false, role: "", email: "" });
    navigate("/");
  };

  return (
    <div className="app-container">
      {/* Header / Navbar */}
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          🎟️ EventHub Test Dashboard
        </Link>
        <div className="navbar-links">
          {auth.loggedIn ? (
            <>
              <span style={{ fontSize: "0.9rem", color: "#cbd5e1" }}>
                Logged in as: <strong>{auth.email}</strong> ({auth.role.toUpperCase()})
              </span>
              
              {auth.role === "customer" && (
                <Link to="/customer" className="navbar-link">My Dashboard</Link>
              )}
              {auth.role === "creator" && (
                <Link to="/creator" className="navbar-link">My Dashboard</Link>
              )}
              {auth.role === "admin" && (
                <Link to="/admin" className="navbar-link">My Dashboard</Link>
              )}

              <button
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                style={{ backgroundColor: "#ef4444", fontSize: "0.8rem", padding: "0.25rem 0.75rem" }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="navbar-link">Customer/Admin Login</Link>
              <Link to="/login-creator" className="navbar-link">Creator Login</Link>
              <Link to="/register" className="navbar-link">Register</Link>
            </>
          )}
        </div>
      </nav>

      {/* Main Pages */}
      <main style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home auth={auth} />} />
          <Route path="/login" element={!auth.loggedIn ? <Login setAuth={setAuth} /> : <Navigate to={`/${auth.role}`} />} />
          <Route path="/login-creator" element={!auth.loggedIn ? <LoginCreator setAuth={setAuth} /> : <Navigate to={`/${auth.role}`} />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Protected Dashboards */}
          <Route
            path="/customer"
            element={auth.loggedIn && auth.role === "customer" ? <CustomerDashboard /> : <Navigate to="/login" />}
          />
          <Route
            path="/creator"
            element={auth.loggedIn && auth.role === "creator" ? <CreatorDashboard /> : <Navigate to="/login-creator" />}
          />
          <Route
            path="/admin"
            element={auth.loggedIn && auth.role === "admin" ? <AdminDashboard /> : <Navigate to="/login" />}
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

// Landing/Home Component
function Home({ auth }) {
  return (
    <div style={{ padding: "4rem 2rem", textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "2.5rem", marginBottom: "1.5rem" }}>Welcome to EventHub Backend Testing Dashboard</h1>
      <p style={{ fontSize: "1.1rem", color: "#4b5563", marginBottom: "3rem" }}>
        This React client connects directly to your Express MVC APIs using HTTP-only cookies and Socket.IO.
        Switch roles below to test different features.
      </p>

      {auth.loggedIn ? (
        <div className="card" style={{ maxWidth: "400px", margin: "0 auto" }}>
          <p style={{ marginBottom: "1rem" }}>
            You are logged in as <strong>{auth.email}</strong>.
          </p>
          <Link to={`/${auth.role}`} className="btn btn-primary">
            Go to {auth.role.toUpperCase()} Panel
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", gap: "1.5rem", justifyContent: "center", flexWrap: "wrap" }}>
          <div className="card" style={{ width: "240px" }}>
            <h4>Attendee</h4>
            <p style={{ fontSize: "0.85rem", color: "#6b7280", margin: "1rem 0" }}>
              Browse events, register, cancel bookings, and view histories.
            </p>
            <Link to="/login" className="btn btn-primary btn-sm">Enter Customer Portal</Link>
          </div>

          <div className="card" style={{ width: "240px" }}>
            <h4>Event Creator</h4>
            <p style={{ fontSize: "0.85rem", color: "#6b7280", margin: "1rem 0" }}>
              Create/manage events, perform check-ins, and receive live socket notifications.
            </p>
            <Link to="/login-creator" className="btn btn-primary btn-sm" style={{ backgroundColor: "#818cf8" }}>Enter Creator Portal</Link>
          </div>

          <div className="card" style={{ width: "240px" }}>
            <h4>Platform Admin</h4>
            <p style={{ fontSize: "0.85rem", color: "#6b7280", margin: "1rem 0" }}>
              Verify pending organizers and remove inappropriate platform listings.
            </p>
            <Link to="/login" className="btn btn-primary btn-sm" style={{ backgroundColor: "#10b981" }}>Enter Admin Portal</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem("eventhub_auth");
    return saved ? JSON.parse(saved) : { loggedIn: false, role: "", email: "" };
  });

  return (
    <Router>
      <AppContent auth={auth} setAuth={setAuth} />
    </Router>
  );
}

export default App;
