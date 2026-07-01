import express from "express";
import {
  createFeeStructure,
  getFeeStructures,
  updateFeeStructure,
  deleteFeeStructure,
  recordPayment,
  getPayments,
  getStudentFeeStatus,
  getFeeStats,
} from "../controllers/fee.ts";
import { protect, authorize } from "../middleware/auth.ts";

const feeRouter = express.Router();

feeRouter.get("/stats", protect, authorize(["admin"]), getFeeStats);
feeRouter.post("/payment", protect, authorize(["admin"]), recordPayment);
feeRouter.get("/payments", protect, getPayments);
feeRouter.get("/status/:studentId", protect, getStudentFeeStatus);

feeRouter.post("/", protect, authorize(["admin"]), createFeeStructure);
feeRouter.get("/", protect, authorize(["admin", "teacher"]), getFeeStructures);
feeRouter.put("/:id", protect, authorize(["admin"]), updateFeeStructure);
feeRouter.delete("/:id", protect, authorize(["admin"]), deleteFeeStructure);

export default feeRouter;
