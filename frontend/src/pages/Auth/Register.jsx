import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../../api";

function Register() {
  const [role, setRole] = useState("customer"); // 'customer' or 'creator'
  const [step, setStep] = useState(1); // 1 = input details & send OTP, 2 = input OTP & complete

  // Form Fields
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [otp, setOtp] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Step 1: Submit Details & Request OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (role === "creator") {
        await api.post("/registerCreator", {
          name,
          email,
          password,
          companyId
        });
      } else {
        await api.post("/register", {
          name,
          email,
          password
        });
      }
      setMessage("Verification OTP sent successfully! Please check your email/logs.");
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleRegisterComplete = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (role === "creator") {
        await api.post("/registerCreator/verify", {
          name,
          email,
          password,
          companyId,
          otp
        });
      } else {
        await api.post("/register/verify", {
          name,
          email,
          password,
          otp
        });
      }
      
      setMessage("Verification successful! Redirecting to login...");
      setTimeout(() => {
        navigate(role === "creator" ? "/login-creator" : "/login");
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <h2 className="form-title">
        Register as {role === "creator" ? "Event Creator" : "Customer"}
      </h2>
      
      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {step === 1 && (
        <form onSubmit={handleSendOtp}>
          <div className="form-group">
            <label className="form-label">Select Account Type</label>
            <select
              className="form-control"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={loading}
            >
              <option value="customer">Customer (Attendee)</option>
              <option value="creator">Creator (Organizer)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Alice Smith"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="e.g. alice@example.com"
            />
          </div>

          {role === "creator" && (
            <div className="form-group">
              <label className="form-label">Company ID</label>
              <input
                type="text"
                className="form-control"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                required
                placeholder="e.g. COMP-12345"
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Password (Min 8 chars)</label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
            {loading ? "Sending OTP..." : "Submit & Send OTP"}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleRegisterComplete}>
          <p style={{ marginBottom: "1rem", fontSize: "0.9rem", color: "#6b7280" }}>
            A One-Time Password has been sent to <strong>{email}</strong>.
          </p>
          
          <div className="form-group">
            <label className="form-label">Enter OTP Code</label>
            <input
              type="text"
              className="form-control"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              placeholder="6-digit verification code"
            />
          </div>

          <div style={{ display: "flex", gap: "1rem" }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={() => setStep(1)}
              disabled={loading}
            >
              Back
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={loading}>
              {loading ? "Verifying..." : "Verify & Complete"}
            </button>
          </div>
        </form>
      )}

      <div style={{ marginTop: "1.5rem", textAlign: "center", fontSize: "0.9rem" }}>
        <p>
          Already have an account? <Link to="/login">Login Here</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
