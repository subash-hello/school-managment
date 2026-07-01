import express from "express";
import {
  createSalaryRecord,
  getSalaryRecords,
  updateSalaryRecord,
  markAsPaid,
  getSalaryStats,
  getEmployeeSalaryHistory,
} from "../controllers/salary.ts";
import { protect, authorize } from "../middleware/auth.ts";

const salaryRouter = express.Router();

salaryRouter.get("/stats", protect, authorize(["admin"]), getSalaryStats);
salaryRouter.get("/employee/:employeeId", protect, getEmployeeSalaryHistory);
salaryRouter.patch("/:id/pay", protect, authorize(["admin"]), markAsPaid);

salaryRouter.post("/", protect, authorize(["admin"]), createSalaryRecord);
salaryRouter.get("/", protect, authorize(["admin"]), getSalaryRecords);
salaryRouter.put("/:id", protect, authorize(["admin"]), updateSalaryRecord);

export default salaryRouter;
