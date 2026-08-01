const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const validate = require("../middlewares/validationMiddleware");
const { AdminProtectedRoute } = require("../middlewares/authMiddleware");
const {
    validCreatorSchema,
    viewEventByIdSchema,
    removeEventSchema,
    viewEventsStatusSchema,
} = require("../validators/adminValidator");
const asyncHandler = require("../middlewares/asyncHandler");

router.put("/admin/validCreator/:creatorId", AdminProtectedRoute, validate(validCreatorSchema), asyncHandler(adminController.validCreator));
router.get("/view/events/status", AdminProtectedRoute, validate(viewEventsStatusSchema), asyncHandler(adminController.viewEventsByStatus));
router.get("/view/events/:id", AdminProtectedRoute, validate(viewEventByIdSchema), asyncHandler(adminController.viewEventById));
router.put("/remove/event/:id", AdminProtectedRoute, validate(removeEventSchema), asyncHandler(adminController.removeEvent));
router.get("/view/events", AdminProtectedRoute, asyncHandler(adminController.viewEvents));
router.get("/view/users", AdminProtectedRoute, asyncHandler(adminController.viewUsers));
router.get("/view/creators", AdminProtectedRoute, asyncHandler(adminController.viewCreators));

module.exports = router;
