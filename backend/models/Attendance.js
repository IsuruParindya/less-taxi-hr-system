const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // Format: "YYYY-MM-DD"
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, default: null },
  },
  { timestamps: true }
);

// Speeds up querying an employee's sessions by date
attendanceSchema.index({ userId: 1, date: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);