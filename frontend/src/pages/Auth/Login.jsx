import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../../api";

function Login({ setAuth }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/login", { email, password });
      
      // Infer role based on seeded admin email or let it be customer
      const role = email.toLowerCase() === "admin@eventhub.com" ? "admin" : "customer";
      const authData = { loggedIn: true, role, email };
      
      localStorage.setItem("eventhub_auth", JSON.stringify(authData));
      setAuth(authData);
      
      if (role === "admin") {
        navigate("/admin");
      } else {
        navigate("/customer");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <h2 className="form-title">Customer & Admin Login</h2>
      {error && <div className="alert alert-danger">{error}</div>}
      
      <form onSubmit={handleLogin}>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="e.g., alice@example.com or admin@eventhub.com"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        
        <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
      
      <div style={{ marginTop: "1.5rem", textAlign: "center", fontSize: "0.9rem" }}>
        <p>
          Forgot Password? <Link to="/forgot-password">Reset Here</Link>
        </p>
        <p style={{ marginTop: "0.5rem" }}>
          Don't have an account? <Link to="/register">Register Here</Link>
        </p>
        <p style={{ marginTop: "1rem" }}>
          Are you a Creator? <Link to="/login-creator" style={{ fontWeight: "600" }}>Creator Login</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
