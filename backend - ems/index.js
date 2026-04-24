// =============================================
//  Employee Management System - Backend API
//  Stack: Node.js + Express + MongoDB (Mongoose)
// =============================================

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

// ── App Setup ────────────────────────────────
const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ───────────────────────────────
app.use(cors());             // Allow requests from any origin (e.g., a React frontend)
app.use(express.json());     // Parse incoming JSON request bodies


// ── MongoDB Connection ───────────────────────
// Replace the URI below with your own MongoDB Atlas URI or keep it for local MongoDB
const MONGO_URI = process.env.MONGO_URI || "mongodb+srv://deepakasanarun630_db_user:9zShyph2WdVvQtoi@cluster0.swatzkn.mongodb.net/employeeDB?retryWrites=true&w=majority";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB connected successfully"))
  .catch((err) => {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1); // Exit the process if DB connection fails
  });


// ── Employee Schema & Model ──────────────────
/**
 * Schema defines the structure/shape of documents stored in MongoDB.
 * Think of it like a table definition in SQL.
 */
const employeeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Employee name is required"],
      trim: true,                  // Removes extra whitespace
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,                // No two employees can share the same email
      lowercase: true,             // Always stores email in lowercase
      trim: true,
      match: [/.+@.+\..+/, "Please enter a valid email address"],
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      enum: {                      // Only these roles are allowed
        values: ["Admin", "Manager", "Developer", "Designer", "Intern"],
        message: "{VALUE} is not a valid role",
      },
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  }
);

// Create the Model from the Schema
// Mongoose will create a "employees" collection in MongoDB
const Employee = mongoose.model("Employee", employeeSchema);


// ── Helper: Async Error Wrapper ──────────────
/**
 * Wraps async route handlers to avoid writing try/catch in every route.
 * Any thrown error is automatically forwarded to the global error handler.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};


// ══════════════════════════════════════════════
//  ROUTES — Full CRUD for Employees
// ══════════════════════════════════════════════

// ── POST /employees ──────────────────────────
// Create a new employee
app.post(
  "/employees",
  asyncHandler(async (req, res) => {
    const { name, email, role } = req.body;

    // Create a new document using the Employee model
    const newEmployee = new Employee({ name, email, role });

    // Save it to the database
    const saved = await newEmployee.save();

    res.status(201).json({
      message: "Employee created successfully",
      employee: saved,
    });
  })
);


// ── GET /employees ───────────────────────────
// Fetch all employees (newest first)
app.get(
  "/employees",
  asyncHandler(async (req, res) => {
    // .find({}) returns all documents; -1 sorts newest first
    const employees = await Employee.find({}).sort({ createdAt: -1 });

    res.status(200).json({
      count: employees.length,
      employees,
    });
  })
);


// ── GET /employees/:id ───────────────────────
// Fetch a single employee by their MongoDB _id
app.get(
  "/employees/:id",
  asyncHandler(async (req, res) => {
    const employee = await Employee.findById(req.params.id);

    // If no employee found with that ID, return 404
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.status(200).json({ employee });
  })
);


// ── PUT /employees/:id ───────────────────────
// Update an existing employee's details
app.put(
  "/employees/:id",
  asyncHandler(async (req, res) => {
    const { name, email, role } = req.body;

    /**
     * findByIdAndUpdate options:
     *  - { new: true }         → return the updated document (not the old one)
     *  - { runValidators: true } → run schema validations on the update data
     */
    const updated = await Employee.findByIdAndUpdate(
      req.params.id,
      { name, email, role },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.status(200).json({
      message: "Employee updated successfully",
      employee: updated,
    });
  })
);


// ── DELETE /employees/:id ────────────────────
// Delete an employee by their MongoDB _id
app.delete(
  "/employees/:id",
  asyncHandler(async (req, res) => {
    const deleted = await Employee.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.status(200).json({
      message: "Employee deleted successfully",
      employee: deleted,
    });
  })
);


// ── Health Check Route ───────────────────────
// Quick way to verify the server is running
app.get("/", (req, res) => {
  res.json({ message: "🚀 Employee Management API is running!" });
});


// ── 404 Handler ──────────────────────────────
// Catches any requests to routes that don't exist
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});


// ── Global Error Handler ─────────────────────
/**
 * Express recognizes a middleware with 4 arguments as an error handler.
 * Any error passed to next(err) lands here.
 */
app.use((err, req, res, next) => {
  console.error("❗ Error:", err.message);

  // Handle Mongoose duplicate key error (e.g. duplicate email)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      message: `Duplicate value: '${err.keyValue[field]}' is already in use for field '${field}'`,
    });
  }

  // Handle Mongoose validation errors (e.g. missing required field)
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  // Handle invalid MongoDB ObjectId (e.g. /employees/bad-id)
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }

  // Generic server error fallback
  res.status(500).json({ message: "Internal Server Error" });
});


// ── Start Server ─────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server is running at http://localhost:${PORT}`);
});