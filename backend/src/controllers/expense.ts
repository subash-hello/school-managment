import { type Request, type Response } from "express";
import Expense from "../models/expense.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Create Expense Record
// @route   POST /api/expenses
// @access  Private (Admin)
export const createExpense = async (req: Request, res: Response) => {
  try {
    const { title, amount, category, date, description, paidTo, paymentMethod, receipt } = req.body;
    const adminId = (req as any).user._id;

    if (!title || !amount || !category) {
      return res.status(400).json({ message: "Please provide title, amount, and category" });
    }

    const expense = await Expense.create({
      title,
      amount,
      category,
      date: date ? new Date(date) : undefined,
      description,
      paidTo,
      paymentMethod,
      receipt,
      createdBy: adminId,
      approvedBy: adminId, // auto-approved since admin entered it
    });

    await logActivity({
      userId: adminId,
      action: `Created expense record: "${title}" of amount ${amount}`,
    });

    res.status(201).json(expense);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Expenses List with filters
// @route   GET /api/expenses
// @access  Private (Admin)
export const getExpenses = async (req: Request, res: Response) => {
  try {
    const { category, from, to, page = 1, limit = 20 } = req.query;

    let query: any = {};

    if (category && category !== "all") {
      query.category = category;
    }

    if (from || to) {
      query.date = {};
      if (from) {
        query.date.$gte = new Date(from as string);
      }
      if (to) {
        query.date.$lte = new Date(to as string);
      }
    }

    const skipIndex = (Number(page) - 1) * Number(limit);
    const total = await Expense.countDocuments(query);
    const expenses = await Expense.find(query)
      .populate("createdBy", "name")
      .populate("approvedBy", "name")
      .sort({ date: -1 })
      .limit(Number(limit))
      .skip(skipIndex);

    // Calculate total amount in response for filtered range
    const totals = await Expense.aggregate([
      { $match: query },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    const totalAmount = totals[0]?.total || 0;

    res.status(200).json({
      expenses,
      totalAmount,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
        limit: Number(limit),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Expense Details by ID
// @route   GET /api/expenses/:id
// @access  Private (Admin)
export const getExpenseById = async (req: Request, res: Response) => {
  try {
    const expense = await Expense.findById(req.params.id)
      .populate("createdBy", "name")
      .populate("approvedBy", "name");

    if (!expense) {
      return res.status(404).json({ message: "Expense record not found" });
    }

    res.status(200).json(expense);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Expense Details
// @route   PUT /api/expenses/:id
// @access  Private (Admin)
export const updateExpense = async (req: Request, res: Response) => {
  try {
    const { title, amount, category, date, description, paidTo, paymentMethod, receipt } = req.body;
    const adminId = (req as any).user._id;

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: "Expense record not found" });
    }

    expense.title = title || expense.title;
    expense.amount = amount || expense.amount;
    expense.category = category || expense.category;
    expense.date = date ? new Date(date) : expense.date;
    expense.description = description || expense.description;
    expense.paidTo = paidTo || expense.paidTo;
    expense.paymentMethod = paymentMethod || expense.paymentMethod;
    expense.receipt = receipt || expense.receipt;

    await expense.save();

    await logActivity({
      userId: adminId,
      action: `Updated expense record: "${expense.title}"`,
    });

    res.status(200).json(expense);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Expense Record
// @route   DELETE /api/expenses/:id
// @access  Private (Admin)
export const deleteExpense = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: "Expense record not found" });
    }

    await expense.deleteOne();

    await logActivity({
      userId: adminId,
      action: `Deleted expense record: "${expense.title}"`,
    });

    res.status(200).json({ message: "Expense record deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Expense Statistics
// @route   GET /api/expenses/stats
// @access  Private (Admin)
export const getExpenseStats = async (req: Request, res: Response) => {
  try {
    const today = new Date();
    
    // Start and end of current month
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);

    // Sum monthly expenses
    const monthlyTotalResult = await Expense.aggregate([
      { $match: { date: { $gte: startOfMonth, $lte: endOfMonth } } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    const monthlyTotal = monthlyTotalResult[0]?.total || 0;

    // Expenses by category
    const categoryBreakdown = await Expense.aggregate([
      { $match: { date: { $gte: startOfMonth, $lte: endOfMonth } } },
      { $group: { _id: "$category", total: { $sum: "$amount" } } },
      { $sort: { total: -1 } }
    ]);

    // Monthly totals for current year
    const startOfYear = new Date(today.getFullYear(), 0, 1);
    const endOfYear = new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999);

    const yearData = await Expense.aggregate([
      { $match: { date: { $gte: startOfYear, $lte: endOfYear } } },
      {
        $group: {
          _id: { $month: "$date" },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id": 1 } }
    ]);

    // Format yearData to represent all 12 months
    const monthlyTrends = Array.from({ length: 12 }, (_, i) => {
      const monthNum = i + 1;
      const found = yearData.find((d) => d._id === monthNum);
      return {
        month: new Date(0, i).toLocaleString("en-US", { month: "short" }),
        amount: found ? found.total : 0
      };
    });

    res.status(200).json({
      monthlyTotal,
      categoryBreakdown,
      monthlyTrends
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
