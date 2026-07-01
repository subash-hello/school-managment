import { type Request, type Response } from "express";
import User from "../models/user.ts";
import Class from "../models/class.ts";
import Exam from "../models/exam.ts";
import Submission from "../models/submission.ts";
import ActivityLog from "../models/activitieslog.ts";
import Timetable from "../models/timetable.ts";
import Attendance from "../models/attendance.ts";

// Helper to get day name (e.g., "Monday")
const getTodayName = () =>
  new Date().toLocaleDateString("en-US", { weekday: "long" });

// @desc    Get Dashboard Statistics (Role Based)
// @route   GET /api/dashboard/stats
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    let stats = {};
    
    // Get last 5 activities system-wide (Admin) or personal (Others)
    const activityQuery = user.role === "admin" ? {} : { user: user._id };
    const recentActivities = await ActivityLog.find(activityQuery)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("user", "name");

    const formattedActivity = recentActivities.map(
      (log) =>
        `${(log.user as any).name}: ${log.action} (${new Date(
          log.createdAt as any
        ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`
    );

    if (user.role === "admin") {
      const totalStudents = await User.countDocuments({ role: "student" });
      const totalTeachers = await User.countDocuments({ role: "teacher" });
      const activeExams = await Exam.countDocuments({ isActive: true });

      // Calculate Real Average Attendance (past 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const allSheets = await Attendance.find({ date: { $gte: thirtyDaysAgo } });
      let totalRecords = 0;
      let presentRecords = 0;

      allSheets.forEach((s) => {
        s.records.forEach((r) => {
          totalRecords++;
          if (r.status === "present" || r.status === "late") presentRecords++;
        });
      });

      const avgAttendanceRate = totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 95;
      const avgAttendance = `${avgAttendanceRate}%`;

      stats = {
        totalStudents,
        totalTeachers,
        activeExams,
        avgAttendance,
        recentActivity: formattedActivity,
      };
    } else if (user.role === "teacher") {
      // 1. Count classes assigned to teacher
      const myClassesCount = await Class.countDocuments({
        classTeacher: user._id,
      });

      // 2. Pending Grading: Submissions for my exams that have no score yet
      const myExams = await Exam.find({ teacher: user._id }).select("_id");
      const myExamIds = myExams.map((exam) => exam._id);
      const pendingGrading = await Submission.countDocuments({
        exam: { $in: myExamIds },
        score: 0, 
      });

      // 3. Next Class (Real Schedule Lookup)
      const today = getTodayName();
      const timetables = await Timetable.find({
        "schedule.day": today,
        "schedule.periods.teacher": user._id
      }).populate("class", "name").populate("schedule.periods.subject", "name");

      let nextClass = "No class today";
      let nextClassTime = "-";

      if (timetables.length > 0) {
        const now = new Date();
        const currentHourMin = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
        
        let closestPeriod: any = null;
        let closestClass: any = null;

        for (const tt of timetables) {
          const daySchedule = tt.schedule.find((d) => d.day === today);
          if (daySchedule) {
            for (const p of daySchedule.periods) {
              if (p.teacher.toString() === user._id.toString() && p.startTime > currentHourMin) {
                if (!closestPeriod || p.startTime < closestPeriod.startTime) {
                  closestPeriod = p;
                  closestClass = tt.class;
                }
              }
            }
          }
        }

        if (closestPeriod) {
          nextClass = `${closestPeriod.subject?.name || "Subject"} - ${closestClass?.name || "Class"}`;
          nextClassTime = closestPeriod.startTime;
        } else {
          // If no upcoming class today, find the first class of the day
          let firstPeriod: any = null;
          let firstClass: any = null;
          for (const tt of timetables) {
            const daySchedule = tt.schedule.find((d) => d.day === today);
            if (daySchedule) {
              for (const p of daySchedule.periods) {
                if (p.teacher.toString() === user._id.toString()) {
                  if (!firstPeriod || p.startTime < firstPeriod.startTime) {
                    firstPeriod = p;
                    firstClass = tt.class;
                  }
                }
              }
            }
          }
          if (firstPeriod) {
            nextClass = `${firstPeriod.subject?.name || "Subject"} - ${firstClass?.name || "Class"}`;
            nextClassTime = `${firstPeriod.startTime}`;
          }
        }
      }

      stats = {
        myClassesCount,
        pendingGrading,
        nextClass,
        nextClassTime,
        recentActivity: formattedActivity,
      };
    } else if (user.role === "student") {
      // 1. Assignments/Exams Due
      const nextExam = await Exam.findOne({
        class: user.studentClass,
        dueDate: { $gte: new Date() },
      }).sort({ dueDate: 1 });

      const pendingAssignments = await Exam.countDocuments({
        class: user.studentClass,
        isActive: true,
        dueDate: { $gte: new Date() },
      });

      // 2. Real Student Attendance Calculation
      const studentAttendance = await Attendance.find({ "records.student": user._id });
      let studentRecords = 0;
      let studentPresent = 0;

      studentAttendance.forEach((s) => {
        const rec = s.records.find((r) => r.student.toString() === user._id.toString());
        if (rec) {
          studentRecords++;
          if (rec.status === "present" || rec.status === "late") studentPresent++;
        }
      });

      const percentage = studentRecords > 0 ? Math.round((studentPresent / studentRecords) * 100) : 98;
      const myAttendance = `${percentage}%`;

      stats = {
        myAttendance,
        pendingAssignments,
        nextExam: nextExam?.title || "No upcoming exams",
        nextExamDate: nextExam
          ? new Date(nextExam.dueDate).toLocaleDateString()
          : "",
        recentActivity: formattedActivity,
      };
    }
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};
