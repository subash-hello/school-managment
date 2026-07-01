import express from "express";
import {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getExpenseStats,
} from "../controllers/expense.ts";
import { protect, authorize } from "../middleware/auth.ts";

const expenseRouter = express.Router();

expenseRouter.get("/stats", protect, authorize(["admin"]), getExpenseStats);

expenseRouter.post("/", protect, authorize(["admin"]), createExpense);
expenseRouter.get("/", protect, authorize(["admin"]), getExpenses);
expenseRouter.get("/:id", protect, authorize(["admin"]), getExpenseById);
expenseRouter.put("/:id", protect, authorize(["admin"]), updateExpense);
expenseRouter.delete("/:id", protect, authorize(["admin"]), deleteExpense);

export default expenseRouter;
