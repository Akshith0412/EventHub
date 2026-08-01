const zod = require("zod");

const objectIdSchema = zod.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier format");

const validCreatorSchema = zod.object({
  params: zod.object({
    creatorId: objectIdSchema,
  }),
  query: zod.object({
    status: zod.string({ required_error: "Status query parameter is required" })
      .refine(val => val === "true" || val === "false", "Status must be either 'true' or 'false'")
      .transform(val => val === "true"),
  }),
});

const viewEventByIdSchema = zod.object({
  params: zod.object({
    id: objectIdSchema,
  }),
});

const removeEventSchema = zod.object({
  params: zod.object({
    id: objectIdSchema,
  }),
});

const viewEventsStatusSchema = zod.object({
  query: zod.object({
    status: zod.string({ required_error: "Status query parameter is required" })
      .refine(val => val === "true" || val === "false", "Status must be either 'true' or 'false'")
      .transform(val => val === "true"),
  }),
});

module.exports = {
  validCreatorSchema,
  viewEventByIdSchema,
  removeEventSchema,
  viewEventsStatusSchema,
};
