import express from "express";
import {
  markAttendance,
  getAttendanceByClass,
  getStudentAttendance,
  getAttendanceSummary,
} from "../controllers/attendance.ts";
import { protect, authorize } from "../middleware/auth.ts";

const attendanceRouter = express.Router();

attendanceRouter.post(
  "/",
  protect,
  authorize(["teacher", "admin"]),
  markAttendance
);

attendanceRouter.get(
  "/class/:classId",
  protect,
  authorize(["teacher", "admin"]),
  getAttendanceByClass
);

attendanceRouter.get(
  "/student/:studentId",
  protect,
  authorize(["teacher", "admin", "student", "parent"]),
  getStudentAttendance
);

attendanceRouter.get(
  "/summary",
  protect,
  authorize(["admin"]),
  getAttendanceSummary
);

export default attendanceRouter;
