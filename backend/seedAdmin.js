require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("./models/User");

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const adminEmail = "admin@lesstaxi.com";
    const existing = await User.findOne({ email: adminEmail });

    if (existing) {
      console.log("Admin user already exists:", adminEmail);
      return;
    }

    const passwordHash = await bcrypt.hash("Admin1234", 10);

    await User.create({
      employeeId: "ADM-001",
      fullName: "System Admin",
      email: adminEmail,
      phone: "0770000000",
      department: "Human Resources",
      designation: "HR Administrator",
      role: "admin",
      passwordHash,
      mustChangePassword: false,
      isActive: true,
    });

    console.log("Admin created!");
    console.log("Email:   ", adminEmail);
    console.log("Password:", "Admin1234");
  } catch (err) {
    console.error("Seed error:", err.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();