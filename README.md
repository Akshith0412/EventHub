# EventHub

[![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/)
[![BullMQ](https://img.shields.io/badge/BullMQ-FF5733?style=flat-square&logo=redis&logoColor=white)](https://bulletinboard.io/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=flat-square&logo=socketdotio&logoColor=white)](https://socket.io/)
[![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![JSON Web Tokens](https://img.shields.io/badge/JWT-black?style=flat-square&logo=JSON%20web%20tokens&logoColor=white)](https://jwt.io/)

> Production-Oriented Event Management Platform built with Express MVC, Node, React, Redis, BullMQ, and Socket.IO.

EventHub is a modern, full-stack, multi-role event booking and hosting platform designed with reliability, real-time message routing, performance caching, and offline resilience in mind.

---

## 🎯 Why EventHub?

EventHub was engineered to demonstrate a production-ready, highly parallel architecture executing under local system constraints. The project showcases how modern web platforms decouple critical operations, serialize data mutation safely, and build client-server pipelines:
* **Decoupling slow side effects**: Offline worker processing for CPU/Network tasks like mail notifications.
* **Concurrent database transactions**: Safeguarding booking resources and avoiding race conditions or overbooking.
* **In-memory cache replication**: Dramatically reducing read load on persistent data layers.
* **Bi-directional event transport**: Maintaining UI synchrony without resource-intensive client polling.

---

## ✨ Features

### Customer Features
* **OTP Verification**: Multi-step registration pipeline sending OTP codes to users before profile activation.
* **Event Browsing**: Performance-cached event list supporting fast pagination and multi-field search queries.
* **Concurrent Bookings**: Safe seat-booking checkout that deducts availability transactionally.
* **Registration Control**: Ability to cancel existing event bookings and receive cancellation confirmations.

### Creator Features
* **Verified Pipeline**: Multi-state creator registration; new creators require Admin verification before publishing events.
* **Event Management**: Create new events (supporting banner image uploads via Multer middleware), modify details, and cancel/delete events.
* **Live Activity Panel**: Real-time push notification updates alerting hosts instantly when registrations are booked or cancelled.

### Admin Features
* **Platform Control**: Verification pipeline moderator to activate pending creator profiles.
* **Global Monitoring**: Access to check all users, creators, and platform event lists.
* **Administrative Enforcement**: Capability to cancel or remove events directly from the platform database.

### Platform Features
* **Redis Caching**: Caching layer reducing load on read-heavy routes with pattern-matched cache invalidation.
* **BullMQ Jobs**: Asynchronous background workers offloading email services from Express API request threads.
* **Driver Resiliency**: Custom Mongoose fallback patches to bypass replica set transaction requirements on local standalone databases.
* **Secure Cookie Handshake**: HTTP-Only cookie verification keeping JWT tokens safe from client-side XSS access.

---

## 🏛️ Design Decisions

* **Redis for Caching**: Public listings and event browse screens are heavily read-oriented. Caching prevents database operations on repeated queries, keeping latency low.
* **BullMQ Queueing**: Sending emails involves external SMTP handshake overhead. Offloading emails to a BullMQ worker prevents network latency from blocking HTTP response cycles.
* **HTTP-Only Cookies**: LocalStorage token storage is vulnerable to JavaScript-based XSS attacks. Emitting tokens via `httpOnly` secure cookies ensures browser-level transport security.
* **Socket.IO Event Subscriptions**: Instead of making clients poll `/history` every few seconds to refresh registers, a WebSocket link is established. The server pushes targeted updates to creator rooms only when data changes.
* **Mongoose Transactions**: Event registration requires multi-document safety: verifying booking records, checking availability, and decrementing seat counts must succeed or fail together to prevent database state corruption.
* **Pattern-Matched Invalidation**: Caching is only effective when clean. When a creator updates an event, the system invalidates `events:*` and `search:*` cache keys dynamically.
* **MVC Directory Structure**: Decouples Route validation (Zod) and authentication guards from core Controller logic, keeping services modular and extensible.

---

## 🏗️ Tech Stack

* **Backend**: Node.js, Express.js (MVC architectural pattern), MongoDB (via Mongoose ODM).
* **Caching & Queueing**: Redis, BullMQ (Redis-backed background message queue).
* **Real-time Messaging**: Socket.IO (with secure cookie-based JWT authentication handshake).
* **Validation**: Zod (strict schema validation of incoming payloads).
* **Security & Optimizations**: Helmet headers, Express rate limiting, HTTP-Only cookies, CORS configurations, Gzip compression.
* **Frontend**: React (SPA), React Router v6, Axios (with uniform interceptors), vanilla CSS.

---

## 📊 System Architecture

```mermaid
graph TD
    Client["Client (React SPA)"] -->|HTTP / Cookies| Express["Express App"]
    Client -->|Websockets / JWT| SocketIO["Socket.IO Server"]

    subgraph Backend [Express MVC Engine]
        Express --> Routes["Router Layer"]
        Routes --> Middlewares["Middlewares (Auth, Zod, Limits)"]
        Middlewares --> Controllers["Controllers (MVC Logic)"]
        Controllers --> Services["Services (Cache, OTP, Mail)"]
    end

    subgraph Storage [Persistence & Caching]
        Controllers -->|Read/Write| MongoDB[("MongoDB (Mongoose)")]
        Services -->|Get/Set Cache| Redis[("Redis Caching")]
        Services -->|Enqueue Job| BullMQ["BullMQ Redis Queue"]
    end

    subgraph Workers [Background Operations]
        BullMQ -->|Process Job| EmailWorker["Email Worker"]
        EmailWorker -->|Send SMTP| NodeMailer["NodeMailer Server"]
    end

    subgraph Notifications [Real-time Events]
        Controllers -->|Push Update| SocketIO
        SocketIO -->|Emit event creator_ID| Client
    end
```

---

## 🔄 Core Flow Diagrams

### 1. Authentication & OTP Verification Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Client (Customer/Creator)
    participant Server as Express API
    participant Cache as Redis (OTP Cache)
    participant DB as MongoDB
    participant Worker as BullMQ Worker
    participant Mail as SMTP Server

    User->>Server: POST /register (details & credentials)
    Server->>Server: Generate OTP Code
    Server->>Cache: Save OTP (10 min expiry)
    Server->>Worker: Enqueue "otp-email" job
    Server-->>User: 200 OTP Sent Successfully
    Worker->>Mail: Send verification email
    Mail-->>User: Delivers OTP Code
    
    User->>Server: POST /register/verify (email & OTP)
    Server->>Cache: Get & match OTP
    Server->>DB: Save User Profile (verified=true)
    Server->>Worker: Enqueue "welcome-email" job
    Server-->>User: 200 Account Verified & Activated
```

### 2. Transactional Booking Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Customer Client
    participant Server as Express API
    participant DB as MongoDB
    participant Queue as Redis Queue
    participant Socket as Socket.IO Hub
    actor Creator as Creator Dashboard

    User->>Server: POST /registerEvent/:id (seats)
    Server->>DB: Start Session & Transaction (Bypassed if standalone DB detected)
    DB->>DB: Verify seats available & user not registered
    DB->>DB: Decrement available seats & save booking
    DB-->>Server: Commit Transaction
    Server->>Queue: Push "registration-email" job
    Server->>Socket: Emit "new-registration"
    Socket->>Creator: Push real-time dashboard banner update
    Server-->>User: 200 Registered Successfully
```

### 3. Redis Cache Lookup Flow

```mermaid
graph TD
    A[Client Request: GET /BrowseEvents] --> B{Redis Cache has key?}
    B -->|YES| C[Return cached JSON data instantly]
    B -->|NO| D[Query MongoDB Database]
    D --> E[Save results into Redis Cache 300s expiry]
    E --> F[Return database results to Client]
    
    G[Mutating Action: Update/Delete Event] --> H[Execute DB Write]
    H --> I[Delete pattern events:* and search:* in Redis]
    I --> J[Return success to Client]
```

---

## 📂 Folder Structure

```
EventHub/
├── backend/                  # Monolithic Express backend
│   ├── config/               # Database, redis, and socket setups
│   ├── controllers/          # Business logic controllers (MVC)
│   ├── middlewares/          # Route guards, loaders, and limits
│   ├── models/               # MongoDB models (Schemas)
│   ├── public/               # Uploaded event banner assets
│   ├── queues/               # BullMQ Redis client instances
│   ├── routes/               # Express endpoint mappings
│   ├── scripts/              # DB seeder helper scripts
│   ├── services/             # Cache, mail, and OTP handlers
│   ├── utils/                # Helper utility generators
│   ├── validators/           # Zod payload checking schemas
│   ├── workers/              # Asynchronous job consumers
│   └── app.js                # Server initialization
├── frontend/                 # React SPA frontend
│   ├── src/
│   │   ├── pages/            # Multi-role sub-directories
│   │   │   ├── Admin/
│   │   │   ├── Auth/
│   │   │   ├── Creator/
│   │   │   └── Customer/
│   │   ├── api.js            # Axios client with credentials hook
│   │   └── socket.js         # Socket.IO connection client
│   └── index.html
├── docs/                     # Postman API Collection
└── package.json              # Workspace root runner scripts
```

---

## ⚙️ Environment Variables

Create a `.env` file inside the `backend/` directory:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/eventhub
JWT_SECRET=your_jwt_secret_key_here
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
REDIS_URL=redis://localhost:6379
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
EMAIL=your-gmail@gmail.com
PASS=your-app-password
```

---

## 🚀 Running Locally

### Prerequisites
* **Node.js** (v18+)
* **MongoDB** (Running instance)
* **Redis** (Running instance)

### 1. Installation
In the project root, run:
```bash
npm run install:all
```

### 2. Database Seeding (Optional)
Generates test accounts and mock events (resets the database):
```bash
npm run seed
```

Seeded credentials:
* **Admin**: `admin@eventhub.com` / `adminPass123`
* **Creator**: `tech@events.com` / `creatorPass123`
* **Customers**: `alice@example.com` / `userPass123` or `bob@example.com` / `userPass123`

### 3. Startup
Start the backend server (runs on `http://localhost:3000`):
```bash
npm run dev:backend
```

Start the React frontend client (runs on `http://localhost:5173`):
```bash
npm run dev:frontend
```

---

## 📡 API Endpoints Reference

### Auth
* `POST /register` - Register customer account (generates OTP)
* `POST /register/verify` - Confirm OTP and complete customer registration
* `POST /registerCreator` - Register creator account (generates OTP)
* `POST /registerCreator/verify` - Confirm OTP and complete creator registration
* `POST /login` - Login Customer / Admin (cookie-session)
* `POST /loginCreator` - Login Creator (cookie-session)
* `POST /logout` - Clear JWT authentication cookie
* `POST /forgot-password` - Request a password recovery email

### Customer
* `GET /BrowseEvents?page=1&limit=10` - Paginated event browse (Redis cached)
* `GET /searchEvent?event_name=&price=&location=` - Search and filter events (Redis cached)
* `POST /registerEvent/:id` - Book seats for an event
* `POST /cancelEvent/:id` - Cancel seat registrations
* `POST /userHistory` - Retrieve booking history

### Creator
* `POST /createEvent` - Host a new event (includes banner upload)
* `PUT /updateEvent/:id` - Modify event details (invalidates cache)
* `DELETE /deleteEvent/:id` - Cancel/delete event
* `GET /history` - List events hosted by creator
* `GET /viewEvent/:id` - View event details
* `POST /checkIn/:eventId` - Mark user as checked-in

### Admin
* `PUT /admin/validCreator/:creatorId?status=true` - Verify or reject creator
* `GET /view/events/status?status=true` - View events filtered by status
* `GET /view/events/:id` - Detailed event view
* `PUT /remove/event/:id` - Administratively remove event
* `GET /view/users` - List customer users
* `GET /view/creators` - List creators

---

## 🔮 Future Improvements
* **Seat Map selection**: Interactive grid seating for venues.
* **Payment Gateway**: Integration of Stripe or PayPal sandbox checkouts.
* **SMS Gateway Integration**: OTP delivery over text messages (e.g. Twilio).
* **Docker deployment**: Multi-stage dockerfiles for containerizing both backend and frontend environments.
* **Kubernetes Deployments**: Helm charts and ingress controllers for horizontal scaling.
* **Analytics Dashboard**: Creator analytics monitoring seat registration counts, revenue, and active traffic.
* **Event Recommendations**: Content-filtering system matching events to user history profiles.
* **CI/CD pipeline**: Automated workflow execution covering build tests, lint validations, and deploy strategies.

---

## 👨‍💻 Author

* **Name**: [Your Name]
* **GitHub**: [github.com/yourusername](https://github.com/yourusername)
* **LinkedIn**: [linkedin.com/in/yourusername](https://www.linkedin.com/in/yourusername)
* **Email**: your.email@example.com

