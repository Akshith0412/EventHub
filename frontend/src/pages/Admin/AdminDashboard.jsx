import React, { useState, useEffect } from "react";
import api from "../../api";

function AdminDashboard() {
  const [creators, setCreators] = useState([]);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [creatorsRes, eventsRes] = await Promise.all([
        api.get("/view/creators"),
        api.get("/view/events")
      ]);
      setCreators(creatorsRes.data || []);
      setEvents(eventsRes.data || []);
    } catch (err) {
      setError("Failed to load admin dashboard data: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCreator = async (creatorId, currentStatus) => {
    setError("");
    setMessage("");
    const newStatus = !currentStatus; // Toggle verification status
    try {
      await api.put(`/admin/validCreator/${creatorId}?status=${newStatus}`);
      setMessage(`Creator verification status updated to: ${newStatus ? "VERIFIED" : "UNVERIFIED"}`);
      fetchData(); // Reload list
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveEvent = async (eventId) => {
    if (!window.confirm("Are you sure you want to cancel/remove this event?")) return;
    setError("");
    setMessage("");
    try {
      const res = await api.put(`/remove/event/${eventId}`);
      setMessage(res.data || "Event cancelled successfully!");
      fetchData(); // Reload list
    } catch (err) {
      setError(err.message);
    }
  };

  // Filter creators into verified and pending verification lists
  const pendingCreators = creators.filter((c) => !c.verified);
  const verifiedCreators = creators.filter((c) => c.verified);

  return (
    <div style={{ padding: "1rem" }}>
      <h2 style={{ marginBottom: "1.5rem" }}>Admin Dashboard Panel</h2>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <p>Loading admin panels...</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
          
          {/* Creator Verification Panel */}
          <div>
            <h3>Pending Creator Verifications</h3>
            {pendingCreators.length === 0 ? (
              <p style={{ marginTop: "1rem", color: "#6b7280", fontStyle: "italic" }}>No creators are currently pending verification.</p>
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Creator Name</th>
                      <th>Email Address</th>
                      <th>Company ID</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingCreators.map((creator) => (
                      <tr key={creator._id}>
                        <td><strong>{creator.name}</strong></td>
                        <td>{creator.email}</td>
                        <td><code>{creator.companyID}</code></td>
                        <td>
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ backgroundColor: "#10b981" }}
                            onClick={() => handleVerifyCreator(creator._id, creator.verified)}
                          >
                            Verify & Approve
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Manage All Creators */}
          <div>
            <h3>All Registered Creators</h3>
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Creator Name</th>
                    <th>Email Address</th>
                    <th>Status</th>
                    <th>Toggle Action</th>
                  </tr>
                </thead>
                <tbody>
                  {creators.map((creator) => (
                    <tr key={creator._id}>
                      <td><strong>{creator.name}</strong></td>
                      <td>{creator.email}</td>
                      <td>
                        <span className={`badge ${creator.verified ? "badge-success" : "badge-danger"}`}>
                          {creator.verified ? "Verified" : "Unverified"}
                        </span>
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${creator.verified ? "btn-danger" : "btn-primary"}`}
                          style={!creator.verified ? { backgroundColor: "#10b981" } : {}}
                          onClick={() => handleVerifyCreator(creator._id, creator.verified)}
                        >
                          {creator.verified ? "Revoke Verification" : "Grant Verification"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Event Removal Panel */}
          <div>
            <h3>All Platform Events</h3>
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Event ID</th>
                    <th>Event Name</th>
                    <th>Date & Venue</th>
                    <th>Capacity status</th>
                    <th>Approval Status</th>
                    <th>Admin Override</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr key={event._id}>
                      <td><code>{event._id}</code></td>
                      <td><strong>{event.eventName}</strong></td>
                      <td>
                        <div>📅 {new Date(event.Date).toLocaleDateString()}</div>
                        <div>📍 {event.venue}</div>
                      </td>
                      <td>{event.AvailableSeats} / {event.maxSeats} Left</td>
                      <td>
                        <span className={`badge ${event.verified ? "badge-success" : "badge-danger"}`}>
                          {event.verified ? "Verified / Active" : "Removed / Cancelled"}
                        </span>
                      </td>
                      <td>
                        {event.verified ? (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRemoveEvent(event._id)}
                          >
                            Remove Event
                          </button>
                        ) : (
                          <span style={{ fontSize: "0.85rem", color: "#6b7280" }}>Inactive</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
