import { io } from "socket.io-client";

// Initialize socket connection (do not autoConnect until logged in as creator)
const socket = io("http://localhost:3000", {
  withCredentials: true,
  autoConnect: false
});

export default socket;
