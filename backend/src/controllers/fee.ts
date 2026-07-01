import { type Request, type Response } from "express";
import Fee from "../models/fee.ts";
import FeePayment from "../models/feePayment.ts";
import User from "../models/user.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Create a Fee Structure (Fee type for a class)
// @route   POST /api/fees
// @access  Private (Admin)
export const createFeeStructure = async (req: Request, res: Response) => {
  try {
    const { name, amount, class: classId, academicYear, dueDate, description } = req.body;
    const adminId = (req as any).user._id;

    if (!name || !amount || !classId || !academicYear) {
      return res.status(400).json({ message: "Please provide name, amount, classId, and academicYear" });
    }

    const fee = await Fee.create({
      name,
      amount,
      class: classId,
      academicYear,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      description,
    });

    await logActivity({
      userId: adminId,
      action: `Created fee structure "${name}" of amount ${amount} for class ${classId}`,
    });

    res.status(201).json(fee);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Fee Structures
// @route   GET /api/fees
// @access  Private (Admin/Teacher)
export const getFeeStructures = async (req: Request, res: Response) => {
  try {
    const { classId } = req.query;
    let query: any = { isActive: true };

    if (classId) {
      query.class = classId;
    }

    const fees = await Fee.find(query)
      .populate("class", "name section")
      .populate("academicYear", "name");

    res.status(200).json(fees);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Fee Structure
// @route   PUT /api/fees/:id
// @access  Private (Admin)
export const updateFeeStructure = async (req: Request, res: Response) => {
  try {
    const { name, amount, class: classId, academicYear, dueDate, description } = req.body;
    const adminId = (req as any).user._id;

    const fee = await Fee.findById(req.params.id);
    if (!fee) {
      return res.status(404).json({ message: "Fee structure not found" });
    }

    fee.name = name || fee.name;
    fee.amount = amount || fee.amount;
    fee.class = classId || fee.class;
    fee.academicYear = academicYear || fee.academicYear;
    fee.dueDate = dueDate ? new Date(dueDate) : fee.dueDate;
    fee.description = description || fee.description;

    await fee.save();

    await logActivity({
      userId: adminId,
      action: `Updated fee structure: "${fee.name}"`,
    });

    res.status(200).json(fee);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Fee Structure (Soft Delete)
// @route   DELETE /api/fees/:id
// @access  Private (Admin)
export const deleteFeeStructure = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;
    const fee = await Fee.findById(req.params.id);

    if (!fee) {
      return res.status(404).json({ message: "Fee structure not found" });
    }

    fee.isActive = false;
    await fee.save();

    await logActivity({
      userId: adminId,
      action: `Deleted fee structure: "${fee.name}"`,
    });

    res.status(200).json({ message: "Fee structure deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Record Student Fee Payment
// @route   POST /api/fees/payment
// @access  Private (Admin)
export const recordPayment = async (req: Request, res: Response) => {
  try {
    const { studentId, feeId, amountPaid, paymentMethod, remarks } = req.body;
    const adminId = (req as any).user._id;

    if (!studentId || !feeId || !amountPaid || !paymentMethod) {
      return res.status(400).json({ message: "Please provide studentId, feeId, amountPaid, and paymentMethod" });
    }

    const fee = await Fee.findById(feeId);
    if (!fee || !fee.isActive) {
      return res.status(404).json({ message: "Fee structure not found" });
    }

    const student = await User.findById(studentId);
    if (!student || student.role !== "student") {
      return res.status(404).json({ message: "Student not found" });
    }

    // Determine status (check if fully paid or partial)
    // Find all previous payments for this student and this fee
    const pastPayments = await FeePayment.find({ student: studentId, fee: feeId });
    const totalPaidBefore = pastPayments.reduce((sum, pay) => sum + pay.amountPaid, 0);
    const totalPaidNow = totalPaidBefore + Number(amountPaid);

    let status: "paid" | "partial" | "pending" = "partial";
    if (totalPaidNow >= fee.amount) {
      status = "paid";
    }

    const payment = await FeePayment.create({
      student: studentId,
      fee: feeId,
      amountPaid: Number(amountPaid),
      paymentMethod,
      status,
      remarks,
      receivedBy: adminId,
    });

    await logActivity({
      userId: adminId,
      action: `Recorded fee payment of ${amountPaid} for student ${student.name} towards "${fee.name}"`,
    });

    res.status(201).json(payment);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Fee Payments List
// @route   GET /api/fees/payments
// @access  Private (Everyone)
export const getPayments = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { studentId } = req.query;

    let query: any = {};

    if (user.role === "student") {
      query.student = user._id;
    } else if (user.role === "parent") {
      query.student = user.studentClass; // assuming child's id
    } else if (studentId) {
      query.student = studentId;
    }

    const payments = await FeePayment.find(query)
      .populate("student", "name email")
      .populate("fee", "name amount dueDate")
      .populate("receivedBy", "name")
      .sort({ paymentDate: -1 });

    res.status(200).json(payments);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Student Fee Status & Outstanding
// @route   GET /api/fees/status/:studentId
// @access  Private (Everyone)
export const getStudentFeeStatus = async (req: Request, res: Response) => {
  try {
    const { studentId } = req.params;

    const student = await User.findById(studentId).populate("studentClass");
    if (!student || student.role !== "student") {
      return res.status(404).json({ message: "Student not found" });
    }

    // Find all active fees applicable for this student's class
    const classFees = await Fee.find({ class: student.studentClass, isActive: true });
    
    // Find all payments made by this student
    const studentPayments = await FeePayment.find({ student: studentId });

    // Map fee details with outstanding calculations
    const feeStatus = classFees.map((fee) => {
      const paymentsForFee = studentPayments.filter((p) => p.fee.toString() === fee._id.toString());
      const totalPaid = paymentsForFee.reduce((sum, p) => sum + p.amountPaid, 0);
      const balance = fee.amount - totalPaid;
      const status = totalPaid === 0 ? "pending" : balance <= 0 ? "paid" : "partial";

      return {
        _id: fee._id,
        name: fee.name,
        amount: fee.amount,
        dueDate: fee.dueDate,
        totalPaid,
        balance,
        status,
      };
    });

    const totalFees = feeStatus.reduce((sum, f) => sum + f.amount, 0);
    const totalPaid = feeStatus.reduce((sum, f) => sum + f.totalPaid, 0);
    const totalBalance = totalFees - totalPaid;

    res.status(200).json({
      summary: { totalFees, totalPaid, totalBalance },
      fees: feeStatus,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Fee Stats for Dashboard
// @route   GET /api/fees/stats
// @access  Private (Admin)
export const getFeeStats = async (req: Request, res: Response) => {
  try {
    // Total fees expected from all currently active fee structures * estimated student enrollments
    // For simpler calculation, let's aggregate all fee structures and total collected payments
    const activeFees = await Fee.find({ isActive: true });
    
    let totalExpected = 0;
    for (const fee of activeFees) {
      // Find number of students in the class
      const studentCount = await User.countDocuments({ role: "student", studentClass: fee.class } as any);
      totalExpected += fee.amount * studentCount;
    }

    const allPayments = await FeePayment.find();
    const totalCollected = allPayments.reduce((sum, p) => sum + p.amountPaid, 0);

    const totalPending = Math.max(totalExpected - totalCollected, 0);
    const collectionPercentage = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

    res.status(200).json({
      totalExpected,
      totalCollected,
      totalPending,
      collectionPercentage,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
