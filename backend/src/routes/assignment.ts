import express from "express";
import {
  createAssignment,
  getAssignments,
  getAssignmentById,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  gradeSubmission,
} from "../controllers/assignment.ts";
import { protect, authorize } from "../middleware/auth.ts";

const assignmentRouter = express.Router();

assignmentRouter.post(
  "/",
  protect,
  authorize(["teacher", "admin"]),
  createAssignment
);

assignmentRouter.get("/", protect, getAssignments);

assignmentRouter.get("/:id", protect, getAssignmentById);

assignmentRouter.put(
  "/:id",
  protect,
  authorize(["teacher", "admin"]),
  updateAssignment
);

assignmentRouter.delete(
  "/:id",
  protect,
  authorize(["teacher", "admin"]),
  deleteAssignment
);

assignmentRouter.post(
  "/:id/submit",
  protect,
  authorize(["student"]),
  submitAssignment
);

assignmentRouter.post(
  "/:id/grade/:studentId",
  protect,
  authorize(["teacher", "admin"]),
  gradeSubmission
);

export default assignmentRouter;
