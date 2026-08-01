const mongoose = require("mongoose");
const Events = require("../models/eventsModel");
const UserRegistrations = require("../models/UsersRegistrationModel");
const Users = require("../models/UserModel");
const emailQueue = require("../queues/emailQueue");
const cacheService = require("../services/cacheService");

exports.browseEvents = async (req, res) => {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const cacheKey = `events:page:${page}:limit:${limit}`;

    try {
        const cachedEvents = await cacheService.getCache(cacheKey);
        if (cachedEvents) {
            return res.status(200).json(cachedEvents);
        }
    } catch (err) {
        console.error("Cache read error:", err);
    }

    const events = await Events.find({
        Date: { $gt: Date.now() }
    })
        .skip((page - 1) * limit)
        .limit(limit);

    try {
        await cacheService.setCache(cacheKey, events, 300);
    } catch (err) {
        console.error("Cache write error:", err);
    }

    return res.status(200).json(events);
};

exports.registerEvent = async (req, res) => {
    const id = req.params.id;
    const seats = Number(req.body.seats);
    if (!seats || seats <= 0) {
        return res.status(400).send("Invalid number of seats");
    }

    const event = await Events.findOne({ _id: id });
    if (event === null) {
        return res.status(400).send("Event Doesn't Exists");
    }
    if (event.Date < new Date()) {
        return res.status(400).send("Event Registration Closed");
    }
    if (event.AvailableSeats < seats) {
        return res.status(200).send("There are no that many Available Seats");
    }
    if (event.verified === false) {
        return res.status(400).send("The Event was called off");
    }

    const session = await mongoose.startSession();
    let eventRegistration;
    try {
        await session.withTransaction(async () => {
            const alreadyRegistered = await UserRegistrations.findOne({
                event_id: id,
                user_id: req.user.id,
            }).session(session);
            if (alreadyRegistered) {
                throw new Error("Already Registered");
            }

            const updatedEvent = await Events.findOneAndUpdate(
                { _id: id, AvailableSeats: { $gte: seats } },
                { $inc: { AvailableSeats: -seats } },
                { new: true, session }
            );

            if (!updatedEvent) {
                throw new Error("Not enough seats available");
            }

            eventRegistration = new UserRegistrations({
                user_id: req.user.id,
                event_id: id,
                seatsBooked: seats,
                status: "Booked",
            });

            await eventRegistration.save({ session });
        });

        await emailQueue.add("registration-email", {
            user: req.user,
            event,
            registrationId: eventRegistration ? eventRegistration._id.toString() : null
        });

        try {
            const { getIO } = require("../config/socket");
            const io = getIO();
            if (io) {
                const creatorId = event.creatorId;
                const roomName = `creator_${creatorId.toString()}`;
                io.to(roomName).emit("new-registration", {
                    eventId: event._id.toString(),
                    eventName: event.eventName,
                    seatsBooked: seats,
                    user: {
                        id: req.user.id || req.user._id,
                        name: req.user.name,
                        email: req.user.email
                    }
                });
            }
        } catch (socketErr) {
            console.error("Socket emit error in registerEvent:", socketErr);
        }

        try {
            await cacheService.deleteCache(`event:${id}`);
            await cacheService.deletePattern("events:*");
            await cacheService.deletePattern("search:*");
        } catch (err) {
            console.error("Cache invalidation error:", err);
        }

        return res.status(200).send("Registered Successfully");
    } catch (err) {
        return res.status(400).send(err.message);
    } finally {
        await session.endSession();
    }
};

exports.userHistory = async (req, res) => {
    const events = await UserRegistrations.find({
        user_id: req.user.id,
    })
        .sort({ Date: -1 }); // Non-existent field on registration, preserved for parity
    return res.status(200).json(events);
};
exports.cancelEvent = async (req, res) => {
    const id = req.params.id;
    const user = req.user;
    const session = await mongoose.startSession();
    let event; let history;
    try {
        await session.withTransaction(async () => {
            event = await Events.findOne({ _id: id });
            if (!event) {
                throw new Error("No such Event Exists");
            }
            history = await UserRegistrations.findOne({
                user_id: user.id,
                event_id: id,
            }).session(session);
            if (!history) {
                throw new Error("You Haven't Registered for this dude");
            }
            if (history.status === "Cancelled") {
                throw new Error("You Already Cancelled this bro");
            }
            history.status = "Cancelled";
            event.AvailableSeats += history.seatsBooked;
            await event.save({ session });
            await history.save({ session });
        });

        await emailQueue.add("cancellation-email", { user, event });

        try {
            const { getIO } = require("../config/socket");
            const io = getIO();
            if (io) {
                const creatorId = event.creatorId;
                const roomName = `creator_${creatorId.toString()}`;
                io.to(roomName).emit("registration-cancelled", {
                    eventId: event._id.toString(),
                    eventName: event.eventName,
                    seatsBooked: history.seatsBooked,
                    user: {
                        id: user.id || user._id,
                        name: user.name,
                        email: user.email
                    }
                });
            }
        } catch (socketErr) {
            console.error("Socket emit error in cancelEvent:", socketErr);
        }

        try {
            await cacheService.deleteCache(`event:${id}`);
            await cacheService.deletePattern("events:*");
            await cacheService.deletePattern("search:*");
        } catch (err) {
            console.error("Cache invalidation error:", err);
        }

        return res.status(200).send("Registration Cancelled Successfully");
    } catch (err) {
        return res.status(400).send(err.message);
    } finally {
        await session.endSession();
    }
};
exports.searchEvent = async (req, res) => {
    const { event_name, price, location } = req.query;
    const cacheKey = `search:event_name:${event_name || ""}:location:${location || ""}:price:${price || ""}`;

    try {
        const cachedResults = await cacheService.getCache(cacheKey);
        if (cachedResults) {
            return res.status(200).json(cachedResults);
        }
    } catch (err) {
        console.error("Cache read error:", err);
    }

    const query = {};
    if (event_name) {
        query.eventName = {
            $regex: event_name,
            $options: "i",
        };
    }
    if (price) {
        query.price = Number(price); // Maps to non-existent 'price' field in schema, preserved for parity
    }
    if (location) {
        query.location = { // Maps to non-existent 'location' field in schema, preserved for parity
            $regex: location,
            $options: "i",
        };
    }
    const event = await Events.find(query);
    if (event.length !== 0) {
        try {
            await cacheService.setCache(cacheKey, event, 300);
        } catch (err) {
            console.error("Cache write error:", err);
        }
        return res.status(200).json(event);
    } else {
         return res.status(400).send("Event Doesn't Exists");
    }
};

exports.createEvent = async (req, res) => {
    const customer = req.user;
    if (customer.verified === false) {
        return res.status(400).send("Unverified Company");
    }
    const { eventName, maxSeats, AvailableSeats, Date: eventDate, venue, Description, price } = req.body;
    const eventData = {
        creatorId: customer.id,
        eventName: eventName,
        maxSeats: maxSeats,
        AvailableSeats: AvailableSeats,
        Date: eventDate,
        venue: venue,
        Description: Description,
        ticketPrice: price,
    };
    if (req.file) {
        eventData.bannerImage = `/uploads/${req.file.filename}`;
    }
    const event = new Events(eventData);
    await event.save();

    try {
        await cacheService.deletePattern("events:*");
        await cacheService.deletePattern("search:*");
    } catch (err) {
        console.error("Cache invalidation error:", err);
    }

    return res.status(200).send("Event Created Successfully");
};

exports.updateEvent = async (req, res) => {
    const customer = req.user;
    const id = req.params.id;
    if (customer.verified === false) {
        return res.status(400).send("Unverified Company");
    }
    const event = await Events.findOne({ _id: id });
    if (event === null) {
        return res.status(400).send("Invalid Event");
    }
    if (event.creatorId.toString() !== customer.id.toString()) {
        return res.status(400).send("Unauthorized Access");
    }
    const { newMaxSeats, Date: reqDate, venue, Description, price } = req.body;
    if (newMaxSeats && newMaxSeats > event.maxSeats) {
        event.AvailableSeats += newMaxSeats - event.maxSeats;
        event.maxSeats = newMaxSeats;
    }
    if (reqDate && global.Date.now() < global.Date.parse(reqDate)) {
        event.Date = reqDate;
    }
    if (venue) {
        event.venue = venue;
    }
    if (Description) {
        event.Description = Description;
    }
    if (price) {
        event.ticketPrice = price;
    }
    if (req.file) {
        event.bannerImage = `/uploads/${req.file.filename}`;
    }
    await event.save();
    
    //Send Mails to All registered people
    const registrations = await UserRegistrations.find({ event_id: id, status: "Booked" });
    if (registrations.length > 0) {
        const userIds = [...new Set(registrations.map(reg => reg.user_id.toString()))];
        const users = await Users.find({ _id: { $in: userIds } });
        for (const user of users) {
            await emailQueue.add("event-update-email", { user, event });
        }
    }

    try {
        await cacheService.deleteCache(`event:${id}`);
        await cacheService.deletePattern("events:*");
        await cacheService.deletePattern("search:*");
    } catch (err) {
        console.error("Cache invalidation error:", err);
    }

    return res.status(200).send("Event Updated Successfully");
};

exports.deleteEvent = async (req, res) => {
    const id = req.params.id;
    const customer = req.user;
    if (customer.verified === false) {
        return res.status(400).send("Unverified Company");
    }
    const event = await Events.findOne({ _id: id });
    if (event === null) {
        return res.status(400).send("Invalid Event");
    }
    if (event.creatorId.toString() !== customer.id.toString()) {
        return res.status(400).send("Unauthorized Access");
    }
    if (event.verified === false) {
        return res.status(400).send("Event Already Cancelled");
    }
    event.verified = false;
    await event.save();

    //send mails to all the registered users
    const registrations = await UserRegistrations.find({ event_id: id, status: "Booked" });
    if (registrations.length > 0) {
        const userIds = [...new Set(registrations.map(reg => reg.user_id.toString()))];
        const users = await Users.find({ _id: { $in: userIds } });
        for (const user of users) {
            await emailQueue.add("event-cancelled-email", { user, event });
        }
    }
    //and also refund them

    try {
        const { getIO } = require("../config/socket");
        const io = getIO();
        if (io) {
            const creatorId = event.creatorId;
            const roomName = `creator_${creatorId.toString()}`;
            io.to(roomName).emit("event-cancelled", {
                eventId: event._id.toString(),
                eventName: event.eventName
            });
        }
    } catch (socketErr) {
        console.error("Socket emit error in deleteEvent:", socketErr);
    }

    try {
        await cacheService.deleteCache(`event:${id}`);
        await cacheService.deletePattern("events:*");
        await cacheService.deletePattern("search:*");
    } catch (err) {
        console.error("Cache invalidation error:", err);
    }

    return res.status(200).send("Event Cancelled!");
};

exports.creatorHistory = async (req, res) => {
    const user = req.user;
    const events = await Events.find({ creatorId: user._id });
    if (events.length === 0) {
        return res.send("No History");
    }
    return res.status(200).json(events);
};

exports.viewEvent = async (req, res) => {
    const id = req.params.id;
    const cacheKey = `event:${id}`;

    try {
        const cachedEvent = await cacheService.getCache(cacheKey);
        if (cachedEvent) {
            return res.status(200).json(cachedEvent);
        }
    } catch (err) {
        console.error("Cache read error:", err);
    }

    const event = await Events.findOne({ _id: id });
    if (event === null) {
        return res.status(400).send("Invalid Event");
    }
    if (event.creatorId.toString() !== req.user.id.toString()) {
        return res.status(400).send("Unauthorized Access");
    }

    try {
        await cacheService.setCache(cacheKey, event, 300);
    } catch (err) {
        console.error("Cache write error:", err);
    }

    return res.status(200).json(event);
};

exports.checkIn = async (req, res) => {
    const id = req.params.eventId;
    const event = await Events.findOne({ _id: id });
    if (event === null) {
        return res.status(400).send("Invalid");
    }
    if (req.user.id !== event.creatorId.toString()) {
        return res.status(400).send("Unauthorized Access");
    }
    if (event.verified === false) {
        return res.status(400).send("Invalid");
    }
    if (event.Date < new Date()) {
        return res.status(400).send("Event Already Started! Invalid");
    }

    const { registrationId } = req.body;
    const userEvent = await UserRegistrations.findOne({ _id: registrationId });
    if (userEvent === null) {
        return res.status(400).send("User is Unregistered");
    }
    if (userEvent.event_id.toString() !== event._id.toString()) {
        return res.status(400).send("Invalid ");
    }
    if (userEvent.status !== "Booked") {
        return res.status(400).send("UnVerified");
    }

    userEvent.status = "Logged In";
    await userEvent.save();
    return res.status(200).send("Valid User - Logged In");
};
