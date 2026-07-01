import { type Request, type Response } from "express";
import Assignment from "../models/assignment.ts";
import Subject from "../models/subject.ts";
import Class from "../models/class.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Create an Assignment
// @route   POST /api/assignments
// @access  Private (Teacher/Admin)
export const createAssignment = async (req: Request, res: Response) => {
  try {
    const { title, description, subject, class: classId, dueDate, totalMarks, attachments } = req.body;
    const teacherId = (req as any).user._id;

    if (!title || !subject || !classId || !dueDate) {
      return res.status(400).json({ message: "Please provide title, subject, classId, and dueDate" });
    }

    const assignment = await Assignment.create({
      title,
      description,
      subject,
      class: classId,
      teacher: teacherId,
      dueDate: new Date(dueDate),
      totalMarks: totalMarks || 100,
      attachments: attachments || [],
    });

    await logActivity({
      userId: teacherId,
      action: `Created assignment "${title}" for class ${classId}`,
    });

    res.status(201).json(assignment);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Assignments List (Role Based)
// @route   GET /api/assignments
// @access  Private (Everyone)
export const getAssignments = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    let query: any = { isActive: true };

    if (user.role === "student") {
      query.class = user.studentClass;
    } else if (user.role === "teacher") {
      query.teacher = user._id;
    } else if (user.role === "parent") {
      query.class = user.studentClass; // Parents view their child's assignments
    }

    // Don't fetch full submissions array for performance in list view
    const assignments = await Assignment.find(query)
      .populate("subject", "name code")
      .populate("class", "name section")
      .populate("teacher", "name")
      .select("-submissions")
      .sort({ dueDate: 1 });

    res.status(200).json(assignments);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Assignment Details with submissions (Role-based details)
// @route   GET /api/assignments/:id
// @access  Private (Everyone)
export const getAssignmentById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;

    const assignment = await Assignment.findById(id)
      .populate("subject", "name code")
      .populate("class", "name section")
      .populate("teacher", "name email");

    if (!assignment || !assignment.isActive) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    // Role check / populate submissions
    let responseData: any = assignment.toObject();

    if (user.role === "student") {
      // Students should only see their own submission
      const studentSubmission = assignment.submissions.find(
        (sub) => sub.student.toString() === user._id.toString()
      );
      responseData.submissions = studentSubmission ? [studentSubmission] : [];
    } else if (user.role === "parent") {
      // Parents see their child's submission
      const studentSubmission = assignment.submissions.find(
        (sub) => sub.student.toString() === user.studentClass.toString() // assuming studentClass field represents child's ID in parent token context
      );
      responseData.submissions = studentSubmission ? [studentSubmission] : [];
    } else if (user.role === "teacher" || user.role === "admin") {
      // Teachers/Admins see all submissions
      // Let's populate the student details in submissions
      const populated = await Assignment.findById(id)
        .populate("subject", "name code")
        .populate("class", "name section")
        .populate("teacher", "name email")
        .populate("submissions.student", "name email");

      responseData = populated ? populated.toObject() : responseData;
    }

    res.status(200).json(responseData);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Assignment Details
// @route   PUT /api/assignments/:id
// @access  Private (Teacher/Admin)
export const updateAssignment = async (req: Request, res: Response) => {
  try {
    const { title, description, subject, class: classId, dueDate, totalMarks, attachments } = req.body;
    const teacherId = (req as any).user._id;

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    // Security check: Only original teacher or admin can modify
    if ((req as any).user.role !== "admin" && assignment.teacher.toString() !== teacherId.toString()) {
      return res.status(403).json({ message: "Not authorized to modify this assignment" });
    }

    assignment.title = title || assignment.title;
    assignment.description = description || assignment.description;
    assignment.subject = subject || assignment.subject;
    assignment.class = classId || assignment.class;
    assignment.dueDate = dueDate ? new Date(dueDate) : assignment.dueDate;
    assignment.totalMarks = totalMarks || assignment.totalMarks;
    assignment.attachments = attachments || assignment.attachments;

    await assignment.save();

    await logActivity({
      userId: teacherId,
      action: `Updated assignment details: "${assignment.title}"`,
    });

    res.status(200).json(assignment);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Assignment (Soft Delete)
// @route   DELETE /api/assignments/:id
// @access  Private (Teacher/Admin)
export const deleteAssignment = async (req: Request, res: Response) => {
  try {
    const teacherId = (req as any).user._id;
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    // Security check: Only original teacher or admin can delete
    if ((req as any).user.role !== "admin" && assignment.teacher.toString() !== teacherId.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this assignment" });
    }

    assignment.isActive = false;
    await assignment.save();

    await logActivity({
      userId: teacherId,
      action: `Soft-deleted assignment: "${assignment.title}"`,
    });

    res.status(200).json({ message: "Assignment deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Student Submits Assignment
// @route   POST /api/assignments/:id/submit
// @access  Private (Student)
export const submitAssignment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { content, attachments } = req.body;
    const studentId = (req as any).user._id;

    const assignment = await Assignment.findById(id);
    if (!assignment || !assignment.isActive) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    // Check if past due date
    const now = new Date();
    if (now > new Date(assignment.dueDate)) {
      return res.status(400).json({ message: "Due date has passed. Submission is closed." });
    }

    // Check if student already submitted
    const alreadySubmitted = assignment.submissions.some(
      (sub) => sub.student.toString() === studentId.toString()
    );
    if (alreadySubmitted) {
      return res.status(400).json({ message: "You have already submitted this assignment." });
    }

    assignment.submissions.push({
      student: studentId,
      submittedAt: now,
      content,
      attachments: attachments || [],
      isGraded: false,
    });

    await assignment.save();

    await logActivity({
      userId: studentId,
      action: `Submitted assignment: "${assignment.title}"`,
    });

    res.status(201).json({ message: "Assignment submitted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Teacher Grades a Student Submission
// @route   POST /api/assignments/:id/grade/:studentId
// @access  Private (Teacher/Admin)
export const gradeSubmission = async (req: Request, res: Response) => {
  try {
    const { id, studentId } = req.params;
    const { marks, feedback } = req.body;
    const teacherId = (req as any).user._id;

    if (!studentId) {
      return res.status(400).json({ message: "Student ID is required" });
    }

    if (marks === undefined) {
      return res.status(400).json({ message: "Please provide marks" });
    }

    const assignment = await Assignment.findById(id);
    if (!assignment || !assignment.isActive) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    // Security check: Only teacher of this assignment or admin can grade
    if ((req as any).user.role !== "admin" && assignment.teacher.toString() !== teacherId.toString()) {
      return res.status(403).json({ message: "Not authorized to grade this assignment" });
    }

    // Find the student's submission in the array
    const submission = assignment.submissions.find(
      (sub) => sub.student.toString() === studentId.toString()
    );

    if (!submission) {
      return res.status(404).json({ message: "Submission not found for this student" });
    }

    // Validation check: marks <= totalMarks
    if (marks > assignment.totalMarks) {
      return res.status(400).json({ message: `Marks cannot exceed total marks of ${assignment.totalMarks}` });
    }

    submission.marks = marks;
    submission.feedback = feedback;
    submission.isGraded = true;

    await assignment.save();

    res.status(200).json({ message: "Submission graded successfully", submission });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
