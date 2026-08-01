const express = require("express");
const router = express.Router();
const eventController = require("../controllers/eventController");
const validate = require("../middlewares/validationMiddleware");
const {
    UniversalProtectedRoute,
    CustomerProtectedRoute,
    CreatorProtectedRoute,
} = require("../middlewares/authMiddleware");
const {
    browseEventsSchema,
    registerEventSchema,
    cancelEventSchema,
    searchEventSchema,
    createEventSchema,
    updateEventSchema,
    deleteEventSchema,
    viewEventSchema,
    checkInSchema,
} = require("../validators/eventValidator");
const asyncHandler = require("../middlewares/asyncHandler");
const upload = require("../middlewares/uploadMiddleware");

router.get("/BrowseEvents", UniversalProtectedRoute, validate(browseEventsSchema), asyncHandler(eventController.browseEvents));
router.post("/registerEvent/:id", CustomerProtectedRoute, validate(registerEventSchema), asyncHandler(eventController.registerEvent));
router.post("/userHistory", CustomerProtectedRoute, asyncHandler(eventController.userHistory));
router.post("/cancelEvent/:id", CustomerProtectedRoute, validate(cancelEventSchema), asyncHandler(eventController.cancelEvent));
router.get("/searchEvent", UniversalProtectedRoute, validate(searchEventSchema), asyncHandler(eventController.searchEvent));
router.post("/createEvent", CreatorProtectedRoute, upload.single("bannerImage"), validate(createEventSchema), asyncHandler(eventController.createEvent));
router.put("/updateEvent/:id", CreatorProtectedRoute, upload.single("bannerImage"), validate(updateEventSchema), asyncHandler(eventController.updateEvent));
router.delete("/deleteEvent/:id", CreatorProtectedRoute, validate(deleteEventSchema), asyncHandler(eventController.deleteEvent));
router.get("/history", CreatorProtectedRoute, asyncHandler(eventController.creatorHistory));
router.get("/viewEvent/:id", CreatorProtectedRoute, validate(viewEventSchema), asyncHandler(eventController.viewEvent));
router.post("/checkIn/:eventId", CreatorProtectedRoute, validate(checkInSchema), asyncHandler(eventController.checkIn));

module.exports = router;
