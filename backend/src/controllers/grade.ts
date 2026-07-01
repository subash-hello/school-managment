import { type Request, type Response } from "express";
import Grade from "../models/grade.ts";
import User from "../models/user.ts";
import Class from "../models/class.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Add or Update Grade for Student
// @route   POST /api/grades
// @access  Private (Teacher/Admin)
export const addGrade = async (req: Request, res: Response) => {
  try {
    const { studentId, classId, subjectId, academicYearId, term, marksObtained, totalMarks, remarks } = req.body;
    const teacherId = (req as any).user._id;

    if (!studentId || !classId || !subjectId || !academicYearId || !term || marksObtained === undefined) {
      return res.status(400).json({ message: "Please provide studentId, classId, subjectId, academicYearId, term, and marksObtained" });
    }

    // Find if record already exists, update if so. Otherwise, create new
    // Finding is necessary because we need the save pre-hook to run
    let gradeObj = await Grade.findOne({
      student: studentId,
      subject: subjectId,
      term,
      academicYear: academicYearId,
    });

    if (gradeObj) {
      gradeObj.marksObtained = Number(marksObtained);
      gradeObj.totalMarks = Number(totalMarks) || gradeObj.totalMarks;
      gradeObj.remarks = remarks || gradeObj.remarks;
      gradeObj.gradedBy = teacherId;
      await gradeObj.save();
    } else {
      gradeObj = new Grade({
        student: studentId,
        class: classId,
        subject: subjectId,
        academicYear: academicYearId,
        term,
        marksObtained: Number(marksObtained),
        totalMarks: Number(totalMarks) || 100,
        remarks,
        gradedBy: teacherId,
      });
      await gradeObj.save();
    }

    const student = await User.findById(studentId);
    const studentName = student ? student.name : "Student";

    await logActivity({
      userId: teacherId,
      action: `Graded student ${studentName} for term ${term} in subject ${subjectId}`,
    });

    res.status(200).json({ message: "Grade saved successfully", grade: gradeObj });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Grades List with filters
// @route   GET /api/grades
// @access  Private (Everyone)
export const getGrades = async (req: Request, res: Response) => {
  try {
    const { classId, studentId, subjectId, term } = req.query;

    let query: any = {};
    if (classId) query.class = classId;
    if (studentId) query.student = studentId;
    if (subjectId) query.subject = subjectId;
    if (term) query.term = term;

    const grades = await Grade.find(query)
      .populate("student", "name email")
      .populate("subject", "name code")
      .populate("class", "name section")
      .populate("gradedBy", "name")
      .sort({ createdAt: -1 });

    res.status(200).json(grades);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Grade Details
// @route   PUT /api/grades/:id
// @access  Private (Teacher/Admin)
export const updateGrade = async (req: Request, res: Response) => {
  try {
    const { marksObtained, totalMarks, remarks } = req.body;
    const teacherId = (req as any).user._id;

    const grade = await Grade.findById(req.params.id);
    if (!grade) {
      return res.status(404).json({ message: "Grade record not found" });
    }

    grade.marksObtained = marksObtained !== undefined ? Number(marksObtained) : grade.marksObtained;
    grade.totalMarks = totalMarks !== undefined ? Number(totalMarks) : grade.totalMarks;
    grade.remarks = remarks || grade.remarks;
    grade.gradedBy = teacherId;

    await grade.save();

    res.status(200).json(grade);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Grade Record
// @route   DELETE /api/grades/:id
// @access  Private (Teacher/Admin)
export const deleteGrade = async (req: Request, res: Response) => {
  try {
    const teacherId = (req as any).user._id;
    const grade = await Grade.findById(req.params.id);

    if (!grade) {
      return res.status(404).json({ message: "Grade record not found" });
    }

    await grade.deleteOne();

    await logActivity({
      userId: teacherId,
      action: `Deleted grade record ID ${grade._id}`,
    });

    res.status(200).json({ message: "Grade record deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Student Report Card (grouped by term)
// @route   GET /api/grades/report/:studentId
// @access  Private (Everyone)
export const getStudentReportCard = async (req: Request, res: Response) => {
  try {
    const { studentId } = req.params;

    const grades = await Grade.find({ student: studentId })
      .populate("subject", "name code")
      .populate("class", "name")
      .populate("gradedBy", "name");

    // Group by term
    const report: Record<string, any> = {
      first: { grades: [], termGpa: 0 },
      second: { grades: [], termGpa: 0 },
      third: { grades: [], termGpa: 0 },
      final: { grades: [], termGpa: 0 },
    };

    grades.forEach((g) => {
      const termKey = g.term;
      if (report[termKey]) {
        report[termKey].grades.push({
          subject: g.subject,
          marksObtained: g.marksObtained,
          totalMarks: g.totalMarks,
          grade: g.grade,
          gpa: g.gpa,
          remarks: g.remarks,
          gradedBy: g.gradedBy,
        });
      }
    });

    // Calculate term GPAs
    Object.keys(report).forEach((term) => {
      const termGrades = report[term].grades;
      if (termGrades.length > 0) {
        const sumGpa = termGrades.reduce((sum: number, g: any) => sum + g.gpa, 0);
        report[term].termGpa = Number((sumGpa / termGrades.length).toFixed(2));
      }
    });

    res.status(200).json(report);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Class Rankings for a Term
// @route   GET /api/grades/rankings/:classId
// @access  Private (Teacher/Admin)
export const getClassRankings = async (req: Request, res: Response) => {
  try {
    const { classId } = req.params;
    const { term } = req.query;

    if (!term) {
      return res.status(400).json({ message: "Please provide term" });
    }

    const classData = await Class.findById(classId);
    if (!classData) {
      return res.status(404).json({ message: "Class not found" });
    }

    // Get all grades for this class and term
    const grades = await Grade.find({ class: classId, term: term as string } as any)
      .populate("student", "name email");

    // Aggregate total marks and GPA by student
    const studentGradesMap: Record<string, any> = {};

    grades.forEach((g) => {
      const sId = g.student._id.toString();
      if (!studentGradesMap[sId]) {
        studentGradesMap[sId] = {
          student: g.student,
          totalMarksObtained: 0,
          totalPossibleMarks: 0,
          subjectsCount: 0,
          gpaSum: 0,
        };
      }
      studentGradesMap[sId].totalMarksObtained += g.marksObtained;
      studentGradesMap[sId].totalPossibleMarks += g.totalMarks;
      studentGradesMap[sId].gpaSum += g.gpa;
      studentGradesMap[sId].subjectsCount += 1;
    });

    const rankings = Object.values(studentGradesMap).map((item: any) => {
      const avgPercentage = item.totalPossibleMarks > 0 ? (item.totalMarksObtained / item.totalPossibleMarks) * 100 : 0;
      const avgGpa = item.subjectsCount > 0 ? item.gpaSum / item.subjectsCount : 0;
      return {
        student: item.student,
        totalMarks: item.totalMarksObtained,
        percentage: Number(avgPercentage.toFixed(2)),
        gpa: Number(avgGpa.toFixed(2)),
      };
    });

    // Sort by totalMarks descending (highest first)
    rankings.sort((a, b) => b.totalMarks - a.totalMarks);

    // Assign rank number
    const finalRankings = rankings.map((r, idx) => ({
      rank: idx + 1,
      ...r,
    }));

    res.status(200).json(finalRankings);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
