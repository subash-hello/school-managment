import express from "express";
import {
  generateInsight,
  generateStudyPlan,
  performanceAnalysis,
  getRecommendations,
} from "../controllers/ai.ts";
import { protect } from "../middleware/auth.ts";
import User from "../models/user.ts";
import Class from "../models/class.ts";
import Subject from "../models/subject.ts";

const aiRouter = express.Router();

// Generate AI Insights
aiRouter.post("/generate-insight", protect, generateInsight);

// Temporary debug route (admin) — calls generateInsight without requiring client auth
// NOTE: For local testing only. Remove before production.
aiRouter.get("/debug-generate-insight", async (req, res) => {
  try {
    const admin = await User.findOne({ role: "admin" });
    if (!admin) return res.status(404).json({ message: "No admin user found for debug" });
    (req as any).user = admin;
    await generateInsight(req as any, res);
  } catch (err) {
    console.error("Debug AI Insight Error:", err);
    res.status(500).json({ message: "Debug route failed", err });
  }
});

// Temporary debug: list classes with no subjects assigned
aiRouter.get("/debug-empty-classes", async (req, res) => {
  try {
    const classes = await Class.find({
      $or: [{ subjects: { $exists: false } }, { subjects: { $size: 0 } }],
    }).populate("academicYear", "name");

    res.status(200).json({ count: classes.length, classes });
  } catch (err) {
    console.error("Debug empty classes error:", err);
    res.status(500).json({ message: "Failed to fetch classes", err });
  }
});

// Temporary debug: list all subjects
aiRouter.get("/debug-subjects", async (req, res) => {
  try {
    const subjects = await Subject.find().select("_id name code");
    res.status(200).json({ count: subjects.length, subjects });
  } catch (err) {
    console.error("Debug subjects error:", err);
    res.status(500).json({ message: "Failed to fetch subjects", err });
  }
});

// Generate Study Plan (Students only)
aiRouter.post("/study-plan", protect, generateStudyPlan);

// Performance Analysis
aiRouter.post("/performance-analysis", protect, performanceAnalysis);

// Get Recommendations
aiRouter.post("/recommendations", protect, getRecommendations);

export default aiRouter;
