const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// Protect all employee management routes: Admin only
router.use(requireAuth, requireRole("admin"));

// Helper to generate a readable temporary password (e.g. "LT-a8f39c2b")
function generateTempPassword() {
  return "LT-" + crypto.randomBytes(4).toString("hex");
}

// GET /api/employees?search=name
router.get("/", async (req, res) => {
  try {
    const search = (req.query.search || "").trim();
    const filter = { role: "employee" };

    if (search) {
      filter.fullName = { $regex: search, $options: "i" };
    }

    const employees = await User.find(filter)
      .select("-passwordHash")
      .sort({ createdAt: -1 });

    res.json(employees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/employees/:id
router.get("/:id", async (req, res) => {
  try {
    const employee = await User.findById(req.params.id).select("-passwordHash");
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }
    res.json(employee);
  } catch (err) {
    res.status(400).json({ error: "Invalid employee ID" });
  }
});

// POST /api/employees (Create employee + temp password)
router.post("/", async (req, res) => {
  try {
    const { employeeId, fullName, email, phone, department, designation, tempPassword } =
      req.body;

    if (!employeeId || !fullName || !email) {
      return res
        .status(400)
        .json({ error: "employeeId, fullName, and email are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { employeeId: employeeId.trim() }],
    });

    if (existing) {
      return res
        .status(409)
        .json({ error: "An employee with that email or employee ID already exists" });
    }

    const plainTempPassword = (tempPassword && tempPassword.trim()) || generateTempPassword();
    const passwordHash = await bcrypt.hash(plainTempPassword, 10);

    const employee = await User.create({
      employeeId: employeeId.trim(),
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone || "",
      department: department || "",
      designation: designation || "",
      role: "employee",
      passwordHash,
      mustChangePassword: true,
      isActive: true,
    });

    const safeEmployee = employee.toObject();
    delete safeEmployee.passwordHash;

    // Return the temp password ONCE so the admin can share it with the employee
    res.status(201).json({
      employee: safeEmployee,
      temporaryPassword: plainTempPassword,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/employees/:id (Edit employee details)
router.put("/:id", async (req, res) => {
  try {
    const { fullName, email, phone, department, designation, isActive } = req.body;
    const updates = {};

    if (fullName !== undefined) updates.fullName = fullName.trim();
    if (email !== undefined) updates.email = email.toLowerCase().trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (department !== undefined) updates.department = department.trim();
    if (designation !== undefined) updates.designation = designation.trim();
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const employee = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select("-passwordHash");

    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }

    res.json(employee);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/employees/:id/status (Activate or deactivate)
router.patch("/:id/status", async (req, res) => {
  try {
    const employee = await User.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }

    employee.isActive =
      req.body.isActive !== undefined ? Boolean(req.body.isActive) : !employee.isActive;
    await employee.save();

    const safeEmployee = employee.toObject();
    delete safeEmployee.passwordHash;
    res.json(safeEmployee);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;