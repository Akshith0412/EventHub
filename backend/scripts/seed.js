const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const env = require("../config/environment");
const connectDB = require("../config/db");

const Users = require("../models/UserModel");
const Creators = require("../models/creatorModel");
const admin = require("../models/AdminModel");
const Events = require("../models/eventsModel");
const UserRegistrations = require("../models/UsersRegistrationModel");

const seedDatabase = async () => {
    try {
        // Establish DB Connection
        await connectDB();

        console.log("Clearing existing data...");
        await Users.deleteMany({});
        await Creators.deleteMany({});
        await admin.deleteMany({});
        await Events.deleteMany({});
        await UserRegistrations.deleteMany({});

        console.log("Clearing old indexes...");
        try {
            await Creators.collection.dropIndexes();
        } catch (e) {}
        try {
            await Users.collection.dropIndexes();
        } catch (e) {}
        try {
            await admin.collection.dropIndexes();
        } catch (e) {}
        try {
            await Events.collection.dropIndexes();
        } catch (e) {}
        try {
            await UserRegistrations.collection.dropIndexes();
        } catch (e) {}

        console.log("Hashing passwords...");
        const adminHash = await bcrypt.hash("adminPass123", 10);
        const userHash = await bcrypt.hash("userPass123", 10);
        const creatorHash = await bcrypt.hash("creatorPass123", 10);

        console.log("Seeding Admin...");
        const defaultAdmin = new admin({
            name: "Super Admin",
            email: "admin@eventhub.com",
            password: adminHash
        });
        await defaultAdmin.save();

        console.log("Seeding Customers...");
        const customer1 = new Users({
            name: "Alice Johnson",
            email: "alice@example.com",
            password: userHash,
            verified: true
        });
        const customer2 = new Users({
            name: "Bob Smith",
            email: "bob@example.com",
            password: userHash,
            verified: true
        });
        await customer1.save();
        await customer2.save();

        console.log("Seeding Creators...");
        const creator1 = new Creators({
            name: "Tech Conferences Inc",
            email: "tech@events.com",
            password: creatorHash,
            companyID: "COMP-TECH123",
            verified: true
        });
        const creator2 = new Creators({
            name: "Music Festivals Ltd",
            email: "music@events.com",
            password: creatorHash,
            companyID: "COMP-MUSIC456",
            verified: false // Unverified
        });
        await creator1.save();
        await creator2.save();

        console.log("Seeding Events...");
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 10); // 10 days in future

        const pastDate = new Date();
        pastDate.setDate(pastDate.getDate() - 5); // 5 days in past

        const event1 = new Events({
            creatorId: creator1._id,
            eventName: "Tech Innovators Summit 2026",
            maxSeats: 100,
            AvailableSeats: 98,
            Date: futureDate,
            venue: "Silicon Valley Convention Center",
            Description: "Join industry experts to discuss the future of AI and software architecture.",
            ticketPrice: 49,
            verified: true
        });

        const event2 = new Events({
            creatorId: creator1._id,
            eventName: "JavaScript Advanced Workshop",
            maxSeats: 50,
            AvailableSeats: 50,
            Date: futureDate,
            venue: "Developer Hub Downtown",
            Description: "Hands-on workshop on V8 engines, Event Loops, and Node performance.",
            ticketPrice: 20,
            verified: true
        });

        const event3 = new Events({
            creatorId: creator1._id,
            eventName: "Historical Networking Event",
            maxSeats: 20,
            AvailableSeats: 20,
            Date: pastDate,
            venue: "Old Town Hall",
            Description: "Past historical networking event for local developers.",
            ticketPrice: 0,
            verified: true
        });

        await event1.save();
        await event2.save();
        await event3.save();

        console.log("Seeding Registrations...");
        const registration = new UserRegistrations({
            user_id: customer1._id,
            event_id: event1._id,
            seatsBooked: 2,
            status: "Booked"
        });
        await registration.save();

        console.log("✅ Database seeded successfully!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Database seeding failed:", error);
        process.exit(1);
    }
};

seedDatabase();
