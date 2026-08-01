import React, { useState, useEffect } from "react";
import api from "../../api";

function CustomerDashboard() {
  const [events, setEvents] = useState([]);
  const [history, setHistory] = useState([]);
  const [searchName, setSearchName] = useState("");
  const [searchLocation, setSearchLocation] = useState("");
  const [searchPrice, setSearchPrice] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Selected Event details
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [seatsToBook, setSeatsToBook] = useState(1);

  // Load Browse Events & History
  useEffect(() => {
    fetchEvents();
    fetchHistory();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/BrowseEvents?page=1&limit=50");
      setEvents(res.data || []);
    } catch (err) {
      setError("Failed to fetch events: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    setError("");
    try {
      // POST request to get history as defined in eventRoutes.js
      const res = await api.post("/userHistory");
      setHistory(res.data || []);
    } catch (err) {
      setError("Failed to fetch registration history: " + err.message);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const params = {};
      if (searchName) params.event_name = searchName;
      if (searchPrice) params.price = searchPrice;
      if (searchLocation) params.location = searchLocation;

      const res = await api.get("/searchEvent", { params });
      setEvents(res.data || []);
    } catch (err) {
      setError("Search failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setSearchName("");
    setSearchLocation("");
    setSearchPrice("");
    fetchEvents();
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!selectedEvent) return;

    try {
      const res = await api.post(`/registerEvent/${selectedEvent._id}`, {
        seats: seatsToBook,
      });
      setMessage(res.data || "Registered successfully!");
      setSelectedEvent(null);
      setSeatsToBook(1);
      fetchEvents();
      fetchHistory();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancelRegistration = async (eventId) => {
    if (!window.confirm("Are you sure you want to cancel this registration?")) return;
    setError("");
    setMessage("");

    try {
      const res = await api.post(`/cancelEvent/${eventId}`);
      setMessage(res.data || "Registration cancelled successfully!");
      fetchEvents();
      fetchHistory();
    } catch (err) {
      setError(err.message);
    }
  };

  // Maps event_id to eventName for history display
  const getEventName = (eventId) => {
    const ev = events.find((e) => e._id === eventId);
    return ev ? ev.eventName : `Event (${eventId})`;
  };

  return (
    <div style={{ padding: "1rem" }}>
      <h2 style={{ marginBottom: "1.5rem" }}>Customer Panel</h2>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {/* Search & Filter Section */}
      <div className="card" style={{ marginBottom: "2rem" }}>
        <h3 className="card-title">Search & Filter Events</h3>
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: "200px" }}>
            <input
              type="text"
              className="form-control"
              placeholder="Event Name"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
            />
          </div>
          <div style={{ flex: 1, minWidth: "150px" }}>
            <input
              type="text"
              className="form-control"
              placeholder="Location"
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
            />
          </div>
          <div style={{ flex: 1, minWidth: "100px" }}>
            <input
              type="number"
              className="form-control"
              placeholder="Price"
              value={searchPrice}
              onChange={(e) => setSearchPrice(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            Search
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleClearSearch}>
            Clear
          </button>
        </form>
      </div>

      <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
        {/* Browse Events Section */}
        <div style={{ flex: 2, minWidth: "300px" }}>
          <h3>Browse Upcoming Events</h3>
          {loading ? (
            <p style={{ marginTop: "1rem" }}>Loading events...</p>
          ) : events.length === 0 ? (
            <p style={{ marginTop: "1rem", color: "#6b7280" }}>No upcoming events found.</p>
          ) : (
            <div className="grid">
              {events.map((event) => (
                <div className="card" key={event._id}>
                  <h4 className="card-title">{event.eventName}</h4>
                  <div className="card-meta">
                    <div>📅 {new Date(event.Date).toLocaleDateString()}</div>
                    <div>📍 {event.venue}</div>
                    <div>💵 Price: ${event.ticketPrice}</div>
                    <div>🎟️ Available Seats: {event.AvailableSeats} / {event.maxSeats}</div>
                  </div>
                  <p className="card-body" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {event.Description}
                  </p>
                  
                  {event.AvailableSeats > 0 && event.verified !== false ? (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setSelectedEvent(event)}
                    >
                      Book Ticket
                    </button>
                  ) : (
                    <span className="badge badge-danger">Unavailable / Sold Out</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Registrations Section */}
        <div style={{ flex: 1, minWidth: "300px" }}>
          <h3>My Registrations</h3>
          {history.length === 0 ? (
            <p style={{ marginTop: "1rem", color: "#6b7280" }}>You haven't registered for any events yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Seats</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((reg) => (
                    <tr key={reg._id}>
                      <td><strong>{getEventName(reg.event_id)}</strong></td>
                      <td>{reg.seatsBooked}</td>
                      <td>
                        <span className={`badge ${
                          reg.status === "Booked" ? "badge-success" : 
                          reg.status === "Cancelled" ? "badge-danger" : "badge-warning"
                        }`}>
                          {reg.status}
                        </span>
                      </td>
                      <td>
                          {reg.status === "Booked" && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleCancelRegistration(reg.event_id)}
                            >
                              Cancel
                            </button>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {selectedEvent && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000
        }}>
          <div className="form-container" style={{ margin: 0 }}>
            <h3 className="form-title">Book Tickets</h3>
            <p style={{ marginBottom: "1rem" }}>
              Registering for <strong>{selectedEvent.eventName}</strong> at <strong>{selectedEvent.venue}</strong>.
            </p>
            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label className="form-label">Number of Seats (Available: {selectedEvent.AvailableSeats})</label>
                <input
                  type="number"
                  className="form-control"
                  min="1"
                  max={selectedEvent.AvailableSeats}
                  value={seatsToBook}
                  onChange={(e) => setSeatsToBook(Number(e.target.value))}
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setSelectedEvent(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerDashboard;
