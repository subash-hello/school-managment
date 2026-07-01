import express from "express";
import {
  addGrade,
  getGrades,
  updateGrade,
  deleteGrade,
  getStudentReportCard,
  getClassRankings,
} from "../controllers/grade.ts";
import { protect, authorize } from "../middleware/auth.ts";

const gradeRouter = express.Router();

gradeRouter.get("/report/:studentId", protect, getStudentReportCard);
gradeRouter.get("/rankings/:classId", protect, authorize(["teacher", "admin"]), getClassRankings);

gradeRouter.post("/", protect, authorize(["teacher", "admin"]), addGrade);
gradeRouter.get("/", protect, getGrades);
gradeRouter.put("/:id", protect, authorize(["teacher", "admin"]), updateGrade);
gradeRouter.delete("/:id", protect, authorize(["teacher", "admin"]), deleteGrade);

export default gradeRouter;
