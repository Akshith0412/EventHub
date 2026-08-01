const zod = require("zod");

const errorHandler = (err, req, res, next) => {
  // Log error details for debugging
  if (process.env.NODE_ENV !== "test") {
    console.error(err);
  }

  // Handle Zod Validation Error
  if (err instanceof zod.ZodError) {
    const issues = err.issues || err.errors || [];
    return res.status(400).json({
      error: "Validation Error",
      details: issues.map((e) => ({
        path: e.path.join("."),
        message: e.message,
      })),
    });
  }

  // Determine status code (default to 400 to match the original application's error behavior)
  const statusCode = err.statusCode || err.status || 400;
  
  // Return the error message directly to preserve the application's string-based response structure
  res.status(statusCode).send(err.message || "An unexpected error occurred");
};

module.exports = errorHandler;
