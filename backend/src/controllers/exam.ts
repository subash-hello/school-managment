import { type Request, type Response } from "express";
import { logActivity } from "../utils/activitieslog.ts";
import Exam from "../models/exam.ts";
import Subject from "../models/subject.ts";
import Submission from "../models/submission.ts";
import { callGenerateWithFallbackGoogle } from "../inngest/functions.ts";

// @desc    Trigger AI Exam Generation (Synchronous & Direct)
// @route   POST /api/exams/generate
export const triggerExamGeneration = async (req: Request, res: Response) => {
  try {
    const {
      title,
      subject,
      class: classId,
      duration,
      dueDate,
      topic,
      difficulty,
      count,
    } = req.body;

    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc) {
      return res.status(404).json({ message: "Subject not found" });
    }

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ message: "GOOGLE_GENERATIVE_AI_API_KEY is missing on server env" });
    }

    const prompt = `
      You are a strict teacher. Create a JSON array of ${count || 10} multiple-choice questions for a high school exam.

      CONTEXT:
      - Subject: ${subjectDoc.name}
      - Topic: ${topic}
      - Difficulty: ${difficulty || "Medium"}

      STRICT JSON SCHEMA (Return ONLY an array of objects):
      [
        {
          "questionText": "Question string",
          "type": "MCQ",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": "The exact string of the correct option",
          "points": 1
        }
      ]

      RULES:
      1. Output ONLY the raw JSON array.
      2. No Markdown formatting, no code blocks (e.g. no \`\`\`json).
      3. Ensure correct answer matches one of the options exactly.
    `;

    const text = await callGenerateWithFallbackGoogle(apiKey, prompt, 0.4);

    // Sanitize JSON using regex - look for the start of an array [ and end ]
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    const cleanJson = jsonMatch ? jsonMatch[0] : text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    let aiQuestions;
    try {
      aiQuestions = JSON.parse(cleanJson);
      if (!Array.isArray(aiQuestions)) {
        throw new Error("AI response was not a question array");
      }
    } catch (err) {
      console.error("Failed to parse Exam JSON:", text);
      return res.status(500).json({ message: "AI returned invalid format for Exam questions. Please try again." });
    }

    const teacherId = (req as any).user._id;
    const exam = await Exam.create({
      title: title || `Auto-Generated: ${topic}`,
      subject,
      class: classId,
      teacher: teacherId,
      duration: duration || 60,
      dueDate: dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Default 1 week
      isActive: false, // Draft mode
      questions: aiQuestions,
    });

    const userId = (req as any).user._id;
    await logActivity({
      userId,
      action: `Generated AI exam questions for topic "${topic}" (Exam ID: ${exam._id})`,
    });

    res.status(200).json({
      message: "Exam questions generated successfully.",
      examId: exam._id,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Create/Publish Exam (Manual)
// @route   POST /api/exams
export const createExam = async (req: Request, res: Response) => {
  try {
    const exam = await Exam.create({
      ...req.body,
      teacher: (req as any).user._id, // From Auth Middleware
    });
    const userId = (req as any).user._id;
    await logActivity({ userId, action: "User created a new exam manually" });
    res.status(201).json(exam);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Exams (Student sees available, Teacher sees created)
// @route   GET /api/exams
export const getExams = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    let query = {};

    if (user.role === "student") {
      // Students see exams for their class only
      query = { class: user.studentClass, isActive: true };
    } else if (user.role === "teacher") {
      // Teachers see exams they created
      query = { teacher: user._id };
    }

    const exams = await Exam.find(query)
      .populate("subject", "name")
      .populate("class", "name section")
      .select("-questions.correctAnswer"); // Hide answers!

    res.json(exams);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get exam by id
// @route   GET /api/exams/:id
export const getExamById = async (req: Request, res: Response) => {
  try {
    const examId = req.params.id;
    const user = (req as any).user;

    // 1. Initialize the query
    let query = Exam.findById(examId)
      .populate("subject", "name code")
      .populate("class", "name section")
      .populate("teacher", "name email");

    // 2. Conditional Logic: Reveal answers for Teachers/Admins
    if (user.role === "teacher" || user.role === "admin") {
      // @ts-ignore
      query = query.select("+questions.correctAnswer");
    }

    // 3. Execute Query
    const exam = await query;

    // 4. Handle Not Found
    if (!exam) {
      return res.status(404).json({ message: "Exam not found" });
    }

    // 5. Security Check
    if (user.role === "student") {
      const examClassId = exam.class._id
        ? exam.class._id.toString()
        : exam.class.toString();
      const userClassId = user.studentClass ? user.studentClass.toString() : "";

      if (examClassId !== userClassId) {
        return res
          .status(403)
          .json({ message: "You are not authorized to view this exam." });
      }
    }

    res.json(exam);
  } catch (error: any) {
    console.error(error);
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid exam ID" });
    }
    return res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Toggle Exam Status (Active/Inactive)
// @route   PATCH /api/exams/:id/status
// @access  Private (Teacher/Admin)
export const toggleExamStatus = async (req: Request, res: Response) => {
  try {
    const examId = req.params.id;
    const user = (req as any).user;

    const exam = await Exam.findById(examId);

    if (!exam) {
      return res.status(404).json({ message: "Exam not found" });
    }

    // Security Check: Ensure the user owns the exam (if not Admin)
    if (
      user.role !== "admin" &&
      exam.teacher.toString() !== user._id.toString()
    ) {
      return res
        .status(403)
        .json({ message: "Not authorized to modify this exam" });
    }

    // Toggle the status
    exam.isActive = !exam.isActive;
    await exam.save();
    const userId = (req as any).user._id;
    await logActivity({ userId, action: `User toggled exam status to ${exam.isActive}` });
    res.json({
      message: `Exam is now ${exam.isActive ? "Active" : "Inactive"}`,
      _id: exam._id,
      isActive: exam.isActive,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Submit & Auto-Grade Exam (Synchronous & Direct)
// @route   POST /api/exams/:id/submit
export const submitExam = async (req: Request, res: Response) => {
  try {
    const { answers } = req.body;
    const studentId = (req as any).user._id;
    const examId = req.params.id;

    // 1. Check if already submitted
    const existingSubmission = await Submission.findOne({
      exam: examId,
      student: studentId,
    } as any);
    if (existingSubmission) {
      return res.status(400).json({ message: "Exam already submitted" });
    }

    // 2. Fetch full exam (with answers)
    const exam = await Exam.findById(examId).select("+questions.correctAnswer");
    if (!exam) {
      return res.status(404).json({ message: "Exam not found" });
    }

    // 3. Calculate Score
    let score = 0;
    let totalPoints = 0;

    exam.questions.forEach((question) => {
      totalPoints += question.points;
      const studentAns = answers.find(
        (a: any) => a.questionId === question._id.toString()
      );
      if (studentAns && studentAns.answer === question.correctAnswer) {
        score += question.points;
      }
    });

    // 4. Save Submission
    const submission = await Submission.create({
      exam: examId as string,
      student: studentId,
      answers,
      score,
    });

    const userId = (req as any).user._id;
    await logActivity({ userId, action: `Submitted exam ${examId} with score ${score}/${totalPoints}` });

    res.status(201).json({
      message: "Exam submitted successfully.",
      submission,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Exam Results (For Student)
// @route   GET /api/exams/:id/result
export const getExamResult = async (req: Request, res: Response) => {
  try {
    const studentId = (req as any).user._id;
    const examId = req.params.id;

    const submission = await Submission.findOne({
      exam: examId,
      student: studentId,
    }).populate({
      path: "exam",
      select: "title questions._id questions.correctAnswer",
    });
    if (!submission) {
      return res.status(404).json({ message: "No submission found" });
    }

    res.json(submission);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
