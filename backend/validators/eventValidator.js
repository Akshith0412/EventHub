const zod = require("zod");

// Validator for MongoDB 24-character hexadecimal ObjectId
const objectIdSchema = zod.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier format");

const browseEventsSchema = zod.object({
  query: zod.object({
    page: zod.string().optional().transform((val) => (val ? parseInt(val, 10) : undefined)),
    limit: zod.string().optional().transform((val) => (val ? parseInt(val, 10) : undefined)),
  }),
});

const registerEventSchema = zod.object({
  params: zod.object({
    id: objectIdSchema,
  }),
  body: zod.object({
    seats: zod.preprocess((val) => Number(val), zod.number({ required_error: "Seats is required" }).int().positive("Seats must be a positive integer")),
  }),
});

const cancelEventSchema = zod.object({
  params: zod.object({
    id: objectIdSchema,
  }),
});

const searchEventSchema = zod.object({
  query: zod.object({
    event_name: zod.string().optional(),
    price: zod.string().optional().transform((val) => (val ? Number(val) : undefined)),
    location: zod.string().optional(),
  }),
});

const createEventSchema = zod.object({
  body: zod.object({
    eventName: zod.string({ required_error: "Event name is required" }).min(1, "Event name cannot be empty"),
    maxSeats: zod.preprocess((val) => Number(val), zod.number({ required_error: "Max seats is required" }).int().positive("Max seats must be positive")),
    AvailableSeats: zod.preprocess((val) => Number(val), zod.number({ required_error: "Available seats is required" }).int().nonnegative("Available seats cannot be negative")),
    Date: zod.string({ required_error: "Event date is required" }).refine((val) => !isNaN(Date.parse(val)), "Invalid date format"),
    venue: zod.string({ required_error: "Venue is required" }).min(1, "Venue cannot be empty"),
    Description: zod.string({ required_error: "Description is required" }).min(1, "Description cannot be empty"),
    price: zod.preprocess((val) => Number(val), zod.number({ required_error: "Price is required" }).nonnegative("Price cannot be negative")),
  }),
});

const updateEventSchema = zod.object({
  params: zod.object({
    id: objectIdSchema,
  }),
  body: zod.object({
    newMaxSeats: zod.preprocess((val) => (val ? Number(val) : undefined), zod.number().int().positive().optional()),
    Date: zod.string().optional().refine((val) => !val || !isNaN(Date.parse(val)), "Invalid date format"),
    venue: zod.string().optional(),
    Description: zod.string().optional(),
    price: zod.preprocess((val) => (val ? Number(val) : undefined), zod.number().nonnegative().optional()),
  }),
});

const deleteEventSchema = zod.object({
  params: zod.object({
    id: objectIdSchema,
  }),
});

const viewEventSchema = zod.object({
  params: zod.object({
    id: objectIdSchema,
  }),
});

const checkInSchema = zod.object({
  params: zod.object({
    eventId: objectIdSchema,
  }),
  body: zod.object({
    registrationId: objectIdSchema,
  }),
});

module.exports = {
  browseEventsSchema,
  registerEventSchema,
  cancelEventSchema,
  searchEventSchema,
  createEventSchema,
  updateEventSchema,
  deleteEventSchema,
  viewEventSchema,
  checkInSchema,
};
