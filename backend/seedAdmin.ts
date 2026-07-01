import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./src/models/user.ts";

dotenv.config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL as string);
    console.log("Connected to MongoDB");

    const adminExists = await User.findOne({ role: "admin" });
    if (adminExists) {
      console.log("Admin user already exists");
      return;
    }

    const admin = new User({
      name: "Admin User",
      email: "admin@edunexus.com",
      password: "admin123", // This will be hashed by the pre-save middleware
      role: "admin",
      isActive: true,
    });

    await admin.save();
    console.log("Admin user created successfully");
    console.log("Email: admin@edunexus.com");
    console.log("Password: admin123");
  } catch (error) {
    console.error("Error seeding admin:", error);
  } finally {
    mongoose.connection.close();
  }
};

seedAdmin();