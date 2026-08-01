import React, { useState, useEffect } from "react";
import api from "../../api";
import socket from "../../socket";

function CreatorDashboard() {
  const [events, setEvents] = useState([]);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInEventId, setCheckInEventId] = useState("");
  const [registrationId, setRegistrationId] = useState("");

  // Form fields for Create / Edit
  const [eventName, setEventName] = useState("");
  const [maxSeats, setMaxSeats] = useState(50);
  const [availableSeats, setAvailableSeats] = useState(50);
  const [eventDate, setEventDate] = useState("");
  const [venue, setVenue] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [bannerFile, setBannerFile] = useState(null);

  // Load Dashboard Data & Connect Socket
  useEffect(() => {
    fetchCreatorEvents();

    // Start Real-time updates
    socket.connect();

    socket.on("new-registration", (data) => {
      setLiveAlerts((prev) => [
        {
          id: Date.now(),
          type: "registration",
          text: `🎉 New Registration! Event: "${data.eventName}" (${data.seatsBooked} seats booked). Attendee: ${data.user.name} (${data.user.email})`
        },
        ...prev
      ]);
      fetchCreatorEvents(); // Refresh dashboard counts
    });

    socket.on("registration-cancelled", (data) => {
      setLiveAlerts((prev) => [
        {
          id: Date.now(),
          type: "cancellation",
          text: `⚠️ Registration Cancelled! Event: "${data.eventName}" (${data.seatsBooked} seats released). Attendee: ${data.user.name} (${data.user.email})`
        },
        ...prev
      ]);
      fetchCreatorEvents();
    });

    socket.on("event-cancelled", (data) => {
      setLiveAlerts((prev) => [
        {
          id: Date.now(),
          type: "deletion",
          text: `🚨 Event Cancelled! Event: "${data.eventName}" has been successfully cancelled.`
        },
        ...prev
      ]);
      fetchCreatorEvents();
    });

    return () => {
      socket.off("new-registration");
      socket.off("registration-cancelled");
      socket.off("event-cancelled");
      socket.disconnect();
    };
  }, []);

  const fetchCreatorEvents = async () => {
    setError("");
    try {
      const res = await api.get("/history");
      if (res.data === "No History") {
        setEvents([]);
      } else {
        setEvents(res.data || []);
      }
    } catch (err) {
      setError("Failed to fetch event history: " + err.message);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const formData = new FormData();
    formData.append("eventName", eventName);
    formData.append("maxSeats", maxSeats);
    formData.append("AvailableSeats", availableSeats);
    formData.append("Date", eventDate);
    formData.append("venue", venue);
    formData.append("Description", description);
    formData.append("price", price);
    if (bannerFile) {
      formData.append("bannerImage", bannerFile);
    }

    try {
      await api.post("/createEvent", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setMessage("Event Created Successfully!");
      setShowCreateModal(false);
      resetForm();
      fetchCreatorEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEvent = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const formData = new FormData();
    formData.append("newMaxSeats", maxSeats);
    formData.append("Date", eventDate);
    formData.append("venue", venue);
    formData.append("Description", description);
    formData.append("price", price);
    if (bannerFile) {
      formData.append("bannerImage", bannerFile);
    }

    try {
      await api.put(`/updateEvent/${editingEvent._id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setMessage("Event Updated Successfully!");
      setEditingEvent(null);
      resetForm();
      fetchCreatorEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm("Are you sure you want to call off this event? This action will cancel registrations and refund users.")) return;
    setError("");
    setMessage("");

    try {
      const res = await api.delete(`/deleteEvent/${id}`);
      setMessage(res.data || "Event cancelled successfully!");
      fetchCreatorEvents();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const res = await api.post(`/checkIn/${checkInEventId}`, {
        registrationId
      });
      setMessage(res.data || "Check-In Successful!");
      setShowCheckInModal(false);
      setRegistrationId("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (event) => {
    setEditingEvent(event);
    setEventName(event.eventName);
    setMaxSeats(event.maxSeats);
    setAvailableSeats(event.AvailableSeats);
    // Format date string for input type="datetime-local" or "date"
    const d = new Date(event.Date);
    const dateString = d.toISOString().substring(0, 16);
    setEventDate(dateString);
    setVenue(event.venue);
    setDescription(event.Description);
    setPrice(event.ticketPrice);
  };

  const resetForm = () => {
    setEventName("");
    setMaxSeats(50);
    setAvailableSeats(50);
    setEventDate("");
    setVenue("");
    setDescription("");
    setPrice(0);
    setBannerFile(null);
  };

  return (
    <div style={{ padding: "1rem" }}>
      <h2 style={{ marginBottom: "1.5rem" }}>Creator Dashboard</h2>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {/* Socket Notification Center */}
      <div className="live-alerts">
        <div className="live-alerts-title">
          <div className="live-alert-dot"></div>
          <span>Live Real-Time Activity Feed (Socket.IO Active)</span>
        </div>
        {liveAlerts.length === 0 ? (
          <p style={{ fontSize: "0.9rem", color: "#a5b4fc" }}>Listening for attendee activity...</p>
        ) : (
          <ul className="live-alerts-list">
            {liveAlerts.map((alert) => (
              <li key={alert.id} className="live-alert-item" style={{
                borderLeftColor: alert.type === "registration" ? "#10b981" : 
                                 alert.type === "cancellation" ? "#fbbf24" : "#ef4444"
              }}>
                {alert.text}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem" }}>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowCreateModal(true); }}>
          ➕ Create New Event
        </button>
      </div>

      <h3>Your Events</h3>
      {events.length === 0 ? (
        <p style={{ marginTop: "1rem", color: "#6b7280" }}>No events created yet. Click above to create one.</p>
      ) : (
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Event Details</th>
                <th>Date & Venue</th>
                <th>Capacity</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event._id}>
                  <td>
                    <strong>{event.eventName}</strong>
                    <div style={{ fontSize: "0.8rem", color: "#6b7280" }}>ID: {event._id}</div>
                  </td>
                  <td>
                    <div>📅 {new Date(event.Date).toLocaleString()}</div>
                    <div>📍 {event.venue}</div>
                  </td>
                  <td>{event.AvailableSeats} Available / {event.maxSeats} Capacity</td>
                  <td>${event.ticketPrice}</td>
                  <td>
                    <span className={`badge ${event.verified ? "badge-success" : "badge-danger"}`}>
                      {event.verified ? "Active" : "Cancelled"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => startEdit(event)}>
                        Edit
                      </button>
                      <button className="btn btn-primary btn-sm" style={{ backgroundColor: "#10b981" }} onClick={() => { setCheckInEventId(event._id); setShowCheckInModal(true); }}>
                        Check-In
                      </button>
                      {event.verified !== false && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteEvent(event._id)}>
                          Cancel Event
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateModal && (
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
          zIndex: 1000,
          overflowY: "auto"
        }}>
          <div className="form-container" style={{ margin: "2rem auto", maxWidth: "600px" }}>
            <h3 className="form-title">Create New Event</h3>
            <form onSubmit={handleCreateEvent}>
              <div className="form-group">
                <label className="form-label">Event Name</label>
                <input type="text" className="form-control" value={eventName} onChange={(e) => setEventName(e.target.value)} required />
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Max Capacity</label>
                  <input type="number" className="form-control" value={maxSeats} onChange={(e) => { setMaxSeats(Number(e.target.value)); setAvailableSeats(Number(e.target.value)); }} required />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Ticket Price ($)</label>
                  <input type="number" className="form-control" value={price} onChange={(e) => setPrice(Number(e.target.value))} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Event Date & Time</label>
                <input type="datetime-local" className="form-control" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Venue / Location</label>
                <input type="text" className="form-control" value={venue} onChange={(e) => setVenue(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" rows="3" value={description} onChange={(e) => setDescription(e.target.value)} required></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Banner Image File</label>
                <input type="file" className="form-control" accept="image/*" onChange={(e) => setBannerFile(e.target.files[0])} />
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                  {loading ? "Creating..." : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Event Modal */}
      {editingEvent && (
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
          zIndex: 1000,
          overflowY: "auto"
        }}>
          <div className="form-container" style={{ margin: "2rem auto", maxWidth: "600px" }}>
            <h3 className="form-title">Edit Event: {editingEvent.eventName}</h3>
            <form onSubmit={handleUpdateEvent}>
              <div className="form-group">
                <label className="form-label">Max Capacity</label>
                <input type="number" className="form-control" value={maxSeats} onChange={(e) => setMaxSeats(Number(e.target.value))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Ticket Price ($)</label>
                <input type="number" className="form-control" value={price} onChange={(e) => setPrice(Number(e.target.value))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Event Date & Time</label>
                <input type="datetime-local" className="form-control" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Venue / Location</label>
                <input type="text" className="form-control" value={venue} onChange={(e) => setVenue(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" rows="3" value={description} onChange={(e) => setDescription(e.target.value)} required></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Banner Image File</label>
                <input type="file" className="form-control" accept="image/*" onChange={(e) => setBannerFile(e.target.files[0])} />
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setEditingEvent(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Check-In Modal */}
      {showCheckInModal && (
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
            <h3 className="form-title">Attendee Check-In</h3>
            <p style={{ marginBottom: "1rem", fontSize: "0.9rem", color: "#6b7280" }}>
              Enter the Registration ID of the ticket holder to verify and log them in.
            </p>
            <form onSubmit={handleCheckIn}>
              <div className="form-group">
                <label className="form-label">Registration ID</label>
                <input
                  type="text"
                  className="form-control"
                  value={registrationId}
                  onChange={(e) => setRegistrationId(e.target.value)}
                  required
                  placeholder="e.g. 6a6da9ede86357b091dba859"
                />
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowCheckInModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, backgroundColor: "#10b981" }} disabled={loading}>
                  {loading ? "Checking In..." : "Confirm Check-In"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CreatorDashboard;
