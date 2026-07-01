import { type Request, type Response } from "express";
import Salary from "../models/salary.ts";
import User from "../models/user.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Process/Create Salary Record for Employee
// @route   POST /api/salaries
// @access  Private (Admin)
export const createSalaryRecord = async (req: Request, res: Response) => {
  try {
    const { employeeId, month, year, basicSalary, allowances, deductions, bonus, paymentMethod, remarks } = req.body;
    const adminId = (req as any).user._id;

    if (!employeeId || !month || !year || basicSalary === undefined) {
      return res.status(400).json({ message: "Please provide employeeId, month, year, and basicSalary" });
    }

    const employee = await User.findById(employeeId);
    if (!employee || (employee.role !== "teacher" && employee.role !== "admin")) {
      return res.status(400).json({ message: "Employee not found or invalid role" });
    }

    // Check if salary already processed for this month/year
    const salaryExists = await Salary.findOne({ employee: employeeId, month, year });
    if (salaryExists) {
      return res.status(400).json({ message: "Salary already processed for this employee for the specified month and year" });
    }

    const salary = await Salary.create({
      employee: employeeId,
      month,
      year,
      basicSalary,
      allowances: allowances || 0,
      deductions: deductions || 0,
      bonus: bonus || 0,
      paymentMethod: paymentMethod || "bank_transfer",
      remarks,
      processedBy: adminId,
    });

    await logActivity({
      userId: adminId,
      action: `Processed salary of employee ${employee.name} for ${month}/${year}`,
    });

    res.status(201).json(salary);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Salary Records with filters
// @route   GET /api/salaries
// @access  Private (Admin)
export const getSalaryRecords = async (req: Request, res: Response) => {
  try {
    const { employeeId, month, year, status } = req.query;

    let query: any = {};

    if (employeeId) query.employee = employeeId;
    if (month) query.month = Number(month);
    if (year) query.year = Number(year);
    if (status) query.status = status;

    const salaries = await Salary.find(query)
      .populate("employee", "name email role")
      .populate("processedBy", "name")
      .sort({ year: -1, month: -1 });

    res.status(200).json(salaries);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Salary Record details (only if pending)
// @route   PUT /api/salaries/:id
// @access  Private (Admin)
export const updateSalaryRecord = async (req: Request, res: Response) => {
  try {
    const { basicSalary, allowances, deductions, bonus, paymentMethod, remarks } = req.body;
    const adminId = (req as any).user._id;

    const salary = await Salary.findById(req.params.id);
    if (!salary) {
      return res.status(404).json({ message: "Salary record not found" });
    }

    if (salary.status === "paid") {
      return res.status(400).json({ message: "Cannot edit salary record that has already been paid" });
    }

    salary.basicSalary = basicSalary !== undefined ? basicSalary : salary.basicSalary;
    salary.allowances = allowances !== undefined ? allowances : salary.allowances;
    salary.deductions = deductions !== undefined ? deductions : salary.deductions;
    salary.bonus = bonus !== undefined ? bonus : salary.bonus;
    salary.paymentMethod = paymentMethod || salary.paymentMethod;
    salary.remarks = remarks || salary.remarks;

    await salary.save();

    await logActivity({
      userId: adminId,
      action: `Updated salary details for record ID ${salary._id}`,
    });

    res.status(200).json(salary);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Mark Salary Record as Paid
// @route   PATCH /api/salaries/:id/pay
// @access  Private (Admin)
export const markAsPaid = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;

    const salary = await Salary.findById(req.params.id).populate("employee", "name");
    if (!salary) {
      return res.status(404).json({ message: "Salary record not found" });
    }

    if (salary.status === "paid") {
      return res.status(400).json({ message: "Salary has already been marked as paid" });
    }

    salary.status = "paid";
    salary.paymentDate = new Date();
    await salary.save();

    await logActivity({
      userId: adminId,
      action: `Marked salary as PAID for employee ${(salary.employee as any).name} for ${salary.month}/${salary.year}`,
    });

    res.status(200).json({ message: "Salary marked as paid successfully", salary });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Salary stats
// @route   GET /api/salaries/stats
// @access  Private (Admin)
export const getSalaryStats = async (req: Request, res: Response) => {
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({ message: "Please provide month and year" });
    }

    const query = { month: Number(month), year: Number(year) };

    const salaries = await Salary.find(query);

    let totalPayroll = 0;
    let paidTotal = 0;
    let pendingTotal = 0;
    let paidCount = 0;
    let pendingCount = 0;

    salaries.forEach((sal) => {
      totalPayroll += sal.netSalary;
      if (sal.status === "paid") {
        paidTotal += sal.netSalary;
        paidCount++;
      } else if (sal.status === "pending") {
        pendingTotal += sal.netSalary;
        pendingCount++;
      }
    });

    res.status(200).json({
      totalPayroll,
      paidTotal,
      pendingTotal,
      paidCount,
      pendingCount,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Salary History for Employee
// @route   GET /api/salaries/employee/:employeeId
// @access  Private (Everyone - Employees see own history)
export const getEmployeeSalaryHistory = async (req: Request, res: Response) => {
  try {
    const { employeeId } = req.params;
    const user = (req as any).user;

    if (!employeeId) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    // Security check: staff/teachers should only see their own salary history
    if (user.role !== "admin" && user._id.toString() !== employeeId.toString()) {
      return res.status(403).json({ message: "Not authorized to view this salary history" });
    }

    const history = await Salary.find({ employee: employeeId })
      .populate("processedBy", "name")
      .sort({ year: -1, month: -1 });

    res.status(200).json(history);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
