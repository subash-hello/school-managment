import { type Request, type Response } from "express";
import Attendance from "../models/attendance.ts";
import Class from "../models/class.ts";
import User from "../models/user.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Mark or Update Attendance for a Class
// @route   POST /api/attendance
// @access  Private (Teacher/Admin)
export const markAttendance = async (req: Request, res: Response) => {
  try {
    const { classId, date, records, academicYearId } = req.body;
    const teacherId = (req as any).user._id;

    if (!classId || !date || !records || !academicYearId) {
      return res.status(400).json({ message: "Please provide classId, date, records, and academicYearId" });
    }

    const targetDate = new Date(date);
    // Set time to midnight UTC for uniform comparison
    targetDate.setUTCHours(0, 0, 0, 0);

    // Check class exists
    const classExists = await Class.findById(classId);
    if (!classExists) {
      return res.status(404).json({ message: "Class not found" });
    }

    // Records format: [{ studentId, status, remarks }] -> map to schema format
    const formattedRecords = records.map((rec: any) => ({
      student: rec.studentId,
      status: rec.status,
      remarks: rec.remarks,
    }));

    // Find and update or create
    const attendance = await Attendance.findOneAndUpdate(
      { class: classId, date: targetDate, academicYear: academicYearId },
      {
        class: classId,
        date: targetDate,
        academicYear: academicYearId,
        records: formattedRecords,
        markedBy: teacherId,
      },
      { upsert: true, new: true }
    );

    await logActivity({
      userId: teacherId,
      action: `Marked attendance for class ${classExists.name} on ${targetDate.toDateString()}`,
    });

    res.status(200).json({ message: "Attendance marked successfully", attendance });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Attendance Records for a Class
// @route   GET /api/attendance/class/:classId
// @access  Private (Teacher/Admin)
export const getAttendanceByClass = async (req: Request, res: Response) => {
  try {
    const { classId } = req.params;
    const { date, month } = req.query;

    let query: any = { class: classId };

    if (date) {
      const targetDate = new Date(date as string);
      targetDate.setUTCHours(0, 0, 0, 0);
      query.date = targetDate;
    } else if (month) {
      // month format: YYYY-MM
      const monthVal = month as string;
      const parts = monthVal.split("-");
      if (parts.length === 2) {
        const yearStr = parts[0];
        const monthStr = parts[1];
        if (yearStr && monthStr) {
          const start = new Date(Date.UTC(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 1));
          const end = new Date(Date.UTC(parseInt(yearStr, 10), parseInt(monthStr, 10), 0, 23, 59, 59, 999));
          query.date = { $gte: start, $lte: end };
        }
      }
    }

    const attendance = await Attendance.find(query)
      .populate("records.student", "name email")
      .populate("markedBy", "name")
      .sort({ date: -1 });

    res.status(200).json(attendance);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Attendance for a specific Student
// @route   GET /api/attendance/student/:studentId
// @access  Private (Everyone)
export const getStudentAttendance = async (req: Request, res: Response) => {
  try {
    const { studentId } = req.params;

    // Find all attendance sheets containing this student
    const attendanceRecords = await Attendance.find({
      "records.student": studentId,
    }).populate("class", "name");

    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;

    const history = attendanceRecords.map((sheet) => {
      const record = sheet.records.find((r) => r.student.toString() === studentId);
      const status = record ? record.status : "absent";
      if (status === "present") present++;
      else if (status === "absent") absent++;
      else if (status === "late") late++;
      else if (status === "excused") excused++;

      return {
        date: sheet.date,
        class: sheet.class,
        status,
        remarks: record?.remarks || "",
      };
    });

    const total = present + absent + late + excused;
    const percentage = total > 0 ? Math.round(((present + late * 0.5) / total) * 100) : 100; // late counts as 0.5 present

    res.status(200).json({
      summary: { total, present, absent, late, excused, percentage },
      history: history.sort((a, b) => b.date.getTime() - a.date.getTime()),
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get School-wide Attendance Summary for Dashboard
// @route   GET /api/attendance/summary
// @access  Private (Admin)
export const getAttendanceSummary = async (req: Request, res: Response) => {
  try {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const todayAttendance = await Attendance.find({ date: today });

    let totalStudentsToday = 0;
    let presentToday = 0;
    let absentToday = 0;
    let lateToday = 0;
    let excusedToday = 0;

    todayAttendance.forEach((sheet) => {
      sheet.records.forEach((rec) => {
        totalStudentsToday++;
        if (rec.status === "present") presentToday++;
        else if (rec.status === "absent") absentToday++;
        else if (rec.status === "late") lateToday++;
        else if (rec.status === "excused") excusedToday++;
      });
    });

    // Calculate historical attendance rate (past 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setUTCHours(0, 0, 0, 0);

    const pastRecords = await Attendance.find({ date: { $gte: thirtyDaysAgo } });
    let histTotal = 0;
    let histPresent = 0;

    pastRecords.forEach((sheet) => {
      sheet.records.forEach((rec) => {
        histTotal++;
        if (rec.status === "present" || rec.status === "late") histPresent++;
      });
    });

    const avgAttendanceRate = histTotal > 0 ? `${Math.round((histPresent / histTotal) * 100)}%` : "100%";

    res.status(200).json({
      today: {
        total: totalStudentsToday,
        present: presentToday,
        absent: absentToday,
        late: lateToday,
        excused: excusedToday,
      },
      avgAttendanceRate,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
