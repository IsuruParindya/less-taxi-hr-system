const express = require("express");
const Attendance = require("../models/Attendance");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// Server date helper ("YYYY-MM-DD")
function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

// Helper to calculate duration in hours between checkIn and checkOut
function calcHours(checkIn, checkOut) {
  if (!checkOut) return 0;
  const diffMs = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  return Math.max(0, diffMs / (1000 * 60 * 60));
}

// --- EMPLOYEE ROUTES ---

// POST /api/attendance/check-in
router.post("/check-in", requireAuth, async (req, res) => {
  try {
    const activeSession = await Attendance.findOne({
      userId: req.user._id,
      checkOut: null,
    });

    if (activeSession) {
      return res.status(400).json({
        error: "You are already checked in. Please check out first.",
      });
    }

    const now = new Date();
    const session = await Attendance.create({
      userId: req.user._id,
      date: getTodayDateString(),
      checkIn: now,
      checkOut: null,
    });

    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/attendance/check-out
router.post("/check-out", requireAuth, async (req, res) => {
  try {
    const activeSession = await Attendance.findOne({
      userId: req.user._id,
      checkOut: null,
    }).sort({ checkIn: -1 });

    if (!activeSession) {
      return res.status(400).json({
        error: "No active check-in found. Please check in first.",
      });
    }

    activeSession.checkOut = new Date();
    await activeSession.save();

    res.json(activeSession);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/attendance/today (Employee's own today sessions)
router.get("/today", requireAuth, async (req, res) => {
  try {
    const today = getTodayDateString();
    const sessions = await Attendance.find({
      userId: req.user._id,
      date: today,
    }).sort({ checkIn: 1 });

    const totalHours = sessions.reduce(
      (sum, s) => sum + calcHours(s.checkIn, s.checkOut),
      0
    );
    const activeSession = sessions.find((s) => s.checkOut === null) || null;

    res.json({
      date: today,
      isCheckedIn: Boolean(activeSession),
      activeSession,
      sessions,
      totalHours: Number(totalHours.toFixed(2)),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/attendance/history (Employee's own history)
router.get("/history", requireAuth, async (req, res) => {
  try {
    const sessions = await Attendance.find({ userId: req.user._id })
      .sort({ checkIn: -1 })
      .limit(100);

    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ADMIN REPORT ROUTE ---

// GET /api/attendance/report?employeeId=...&month=YYYY-MM
router.get("/report", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { employeeId, month } = req.query;

    if (!employeeId || !month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        error: "employeeId and month (format YYYY-MM) are required",
      });
    }

    const employee = await User.findById(employeeId).select("-passwordHash");
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }

    const sessions = await Attendance.find({
      userId: employee._id,
      date: { $regex: `^${month}` },
    }).sort({ date: 1, checkIn: 1 });

    // Group sessions by day
    const daysMap = {};
    let monthlyTotalHours = 0;

    for (const s of sessions) {
      if (!daysMap[s.date]) {
        daysMap[s.date] = { date: s.date, sessions: [], totalHours: 0 };
      }
      const hours = calcHours(s.checkIn, s.checkOut);
      daysMap[s.date].sessions.push({
        id: s._id,
        checkIn: s.checkIn,
        checkOut: s.checkOut,
        hours: Number(hours.toFixed(2)),
      });
      daysMap[s.date].totalHours += hours;
      monthlyTotalHours += hours;
    }

    const dailyReport = Object.values(daysMap).map((day) => ({
      ...day,
      totalHours: Number(day.totalHours.toFixed(2)),
    }));

    res.json({
      employee,
      month,
      dailyReport,
      totalMonthlyHours: Number(monthlyTotalHours.toFixed(2)),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;