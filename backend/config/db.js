const mongoose = require("mongoose");
const env = require("./environment");

let isStandaloneMongoDB = false;

// ─── Mock session ─────────────────────────────────────────────────────────────
// withTransaction calls fn() with no session argument so controller queries
// never receive an invalid session object.
function createMockSession() {
  return {
    startTransaction: () => {},
    commitTransaction: async () => {},
    abortTransaction: async () => {},
    endSession: async () => {},
    withTransaction: async (fn) => await fn(),
    // MongoDB driver utils.js:427 — session?.inTransaction()
    inTransaction: () => false,
    // MongoDB driver execute_operation.js:54 — session.hasEnded
    hasEnded: false,
    // MongoDB driver read_preference.js:85 — session?.transaction.options.readPreference
    // isCommitted used by execute_operation.js:73
    transaction: {
      options: {},
      isActive: false,
      isCommitted: false,
    },
    // MongoDB driver execute_operation.js:61 — session.client !== client
    // Setting client to null tricks the null-check: null !== client → still true.
    // BUT execute_operation.js line 50 checks session == null first, and line 54
    // checks hasEnded. Since our mock has hasEnded=false and client=undefined,
    // line 61 would fire. We set client to a sentinel so driver doesn't crash.
    // The key insight: because inTransaction()=false, the driver won't try to
    // pin the session to a connection. It will create an implicit session instead
    // if our session doesn't pass validation. Let's not set client so the driver
    // skips to implicit session creation (line 50 only triggers if session==null).
    // The real fix: don't let the mock session reach the driver at all.
    // We strip it in exec() and save(). For insertOne the chain is:
    //   doc.$session(mock) → model.js:434 passes session to native insertOne options
    // So we must also patch $session() on Document.
    explicit: false,
  };
}

// ─── Standalone patch ─────────────────────────────────────────────────────────
// Applied once when standalone MongoDB is detected at startup:
//   1. mongoose.startSession() → always returns the mock session above.
//   2. Query.prototype.session() → no-op (returns `this` so chains still work).
//   3. Document.prototype.save() → strips the `session` option before calling save.
// This means controller code like:
//     Query.findOne({ ... }).session(session)
//     doc.save({ session })
//     { new: true, session }   ← ignored by findOneAndUpdate internally
// …all pass through silently without touching the MongoDB driver's session internals.
function applyStandalonePatch() {
  if (isStandaloneMongoDB) return; // only apply once
  isStandaloneMongoDB = true;

  // 1. All future startSession calls return a mock
  mongoose.startSession = async () => createMockSession();

  // 2. Query.prototype.session() is a no-op (returns `this` for chaining)
  if (mongoose.Query && mongoose.Query.prototype) {
    mongoose.Query.prototype.session = function () { return this; };
  }

  // 3. Strip session from ALL Mongoose Query options before exec reaches the driver.
  //    Covers: find, findOne, findOneAndUpdate, findOneAndReplace, etc.
  if (mongoose.Query && mongoose.Query.prototype) {
    const origExec = mongoose.Query.prototype.exec;
    mongoose.Query.prototype.exec = function (op, cb) {
      // Strip from query-level options
      if (this.options && this.options.session) delete this.options.session;
      // Strip from _userProvidedFields if present
      if (this._userProvidedFields && this._userProvidedFields.session) delete this._userProvidedFields.session;
      return origExec.call(this, op, cb);
    };
  }

  // 4. Patch Document.prototype.$session to not store mock sessions on documents.
  //    When Mongoose calls this.$session(mockSession) during save(), the session
  //    gets stored in this.$__ and later passed to native insertOne/updateOne.
  //    Making $session() a getter-only no-op prevents this entirely.
  if (mongoose.Document && mongoose.Document.prototype) {
    // $session(v) setter — just return this (no-op, don't store mock)
    // $session()  getter — return null (no active session)
    mongoose.Document.prototype.$session = function (v) {
      if (arguments.length === 0) return null; // getter: no session
      return this;                              // setter: ignore mock, return this
    };
    // Also patch the underlying save to strip session from options
    const origSave = mongoose.Document.prototype.save;
    mongoose.Document.prototype.save = function (options, fn) {
      if (options && typeof options === "object" && options.session) delete options.session;
      return origSave.call(this, options, fn);
    };
  }


  // 5. Patch the MongoDB Collection methods directly to strip session before it hits the driver.
  //    This is the deepest-level intercept and catches everything the above misses.
  mongoose.connection.on("connected", () => {
    const db = mongoose.connection.db;
    if (!db) return;
    const origCollection = db.collection.bind(db);
    db.collection = function (name, options) {
      const col = origCollection(name, options);
      ["findOne", "find", "findOneAndUpdate", "findOneAndReplace", "findOneAndDelete",
       "insertOne", "insertMany", "updateOne", "updateMany", "deleteOne", "deleteMany",
       "aggregate", "bulkWrite"].forEach(method => {
        if (typeof col[method] === "function") {
          const orig = col[method].bind(col);
          col[method] = function (...args) {
            // Strip session from the options argument (usually last or second-to-last)
            for (const arg of args) {
              if (arg && typeof arg === "object" && !Array.isArray(arg) && arg.session) {
                delete arg.session;
              }
            }
            return orig(...args);
          };
        }
      });
      return col;
    };
  });

  console.warn("⚠️  [Mongoose] Standalone MongoDB detected. Sessions & transactions disabled.");
}

// ─── Override mongoose.startSession globally ──────────────────────────────────
// Covers the case where a controller calls startSession() BEFORE the probe
// finishes (shouldn't normally happen, but guards edge cases).
const _origStartSession = mongoose.startSession;
mongoose.startSession = async function (options) {
  if (isStandaloneMongoDB) return createMockSession();
  try {
    return await _origStartSession.call(mongoose, options);
  } catch (err) {
    if (
      err.message.includes("replica set member or mongos") ||
      err.message.includes("Transaction numbers are only allowed")
    ) {
      applyStandalonePatch();
      return createMockSession();
    }
    throw err;
  }
};

// ─── Connect & auto-detect ────────────────────────────────────────────────────
const connectDB = async () => {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log("MongoDB Connected Successfully");

    // Probe: try a real transaction to detect standalone vs replica-set
    try {
      const checkSchema = new mongoose.Schema({}, { strict: false });
      const CheckModel =
        mongoose.models._TxCheck ||
        mongoose.model("_TxCheck", checkSchema);

      const probe = await _origStartSession.call(mongoose);
      await probe.withTransaction(async () => {
        await CheckModel.findOne().session(probe);
      });
      await probe.endSession();
      console.log("✅  MongoDB Replica Set Transactions Active.");
    } catch (err) {
      if (
        err.message.includes("replica set member or mongos") ||
        err.message.includes("Transaction numbers are only allowed")
      ) {
        applyStandalonePatch();
      } else {
        // Not a replica-set error — log but don't crash
        console.warn("⚠️  Mongoose transaction probe:", err.message);
      }
    }
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
