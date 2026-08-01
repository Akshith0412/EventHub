const Creators = require("../models/creatorModel");
const Events = require("../models/eventsModel");
const Users = require("../models/UserModel");
const cacheService = require("../services/cacheService");

exports.validCreator = async (req, res) => {
    const creatorId = req.params.creatorId;
    const { status } = req.query; // Validated and transformed to Boolean by Zod
    const creator = await Creators.findOne({ _id: creatorId });
    if (creator === null) {
        return res.status(400).send("No Such Creator Exists");
    }
    if (creator.verified === status) {
        return res.status(400).send("Already Registered");
    }
    creator.verified = status;
    await creator.save();
    return res.status(200).send("Done");
};

exports.viewEventById = async (req, res) => {
    const eventId = req.params.id;
    const event = await Events.findOne({ _id: eventId });
    if (event === null) {
        return res.status(400).send("No such EVent Exists");
    }
    return res.status(200).json(event);
};

exports.removeEvent = async (req, res) => {
    const eventId = req.params.id;
    const event = await Events.findOne({ _id: eventId });
    if (event === null) {
        return res.status(400).send("No such EVent Exists");
    }
    if (event.verified === false) {
        return res.status(400).send("Unverified Event");
    }
    event.verified = false;
    await event.save();

    try {
        await cacheService.deleteCache(`event:${eventId}`);
        await cacheService.deletePattern("events:*");
        await cacheService.deletePattern("search:*");
    } catch (err) {
        console.error("Cache invalidation error:", err);
    }

    return res.status(200).send("Event Cancelled!");
};

exports.viewEvents = async (req, res) => {
    const users = await Events.find();
    return res.status(200).json(users);
};

exports.viewEventsByStatus = async (req, res) => {
    const { status } = req.query; // Validated and transformed to Boolean by Zod
    const users = await Events.find({ verified: status });
    return res.status(200).json(users);
};

exports.viewUsers = async (req, res) => {
    const users = await Users.find();
    return res.status(200).json(users);
};

exports.viewCreators = async (req, res) => {
    const users = await Creators.find();
    return res.status(200).json(users);
};
