import { type Request, type Response } from "express";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import User from "../models/user.ts";
import Exam from "../models/exam.ts";
import Class from "../models/class.ts";
import Submission from "../models/submission.ts";

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

const DEFAULT_MODEL_CANDIDATES = (() => {
  const envModel = process.env.GOOGLE_AI_MODEL;
  const base = ["gemini-1.5-flash", "gemini-1.5", "gemini-pro", "text-bison-001"];
  return envModel ? [envModel, ...base] : base;
})();

async function callGenerateWithFallback(prompt: string, temperature = 0.7) {
  let lastErr: any = null;
  for (const name of DEFAULT_MODEL_CANDIDATES) {
    try {
      const model = google(name);
      const { text } = await generateText({ model, prompt, temperature });
      return text;
    } catch (err: any) {
      lastErr = err;
      const msg = err?.message || String(err);
      if (msg.includes("not found") || msg.includes("404")) {
        console.warn(`Model ${name} not available, trying next candidate.`);
        continue;
      }
      throw err;
    }
  }
  const hint =
    "No AI model available. Ensure your Google Generative AI API key has access to a supported model and set GOOGLE_AI_MODEL to a valid model id if needed. Call ListModels on the Generative API to see available models.";
  throw lastErr || new Error(hint);
}

// @desc    Generate AI Insights for Dashboard
// @route   POST /api/ai/generate-insight
// @access  Private
export const generateInsight = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const model = google("gemini-1.5-flash");

    let contextData = "";
    let prompt = "";

    // Generate context based on user role
    if (user.role === "admin") {
      // Get overall statistics
      const totalStudents = await User.countDocuments({ role: "student" });
      const totalTeachers = await User.countDocuments({ role: "teacher" });
      const totalClasses = await Class.countDocuments();
      const recentExams = await Exam.find().limit(5).sort({ createdAt: -1 });

      contextData = `
        Total Students: ${totalStudents}
        Total Teachers: ${totalTeachers}
        Total Classes: ${totalClasses}
        Recent Exams: ${recentExams.map((e) => e.title).join(", ")}
      `;

      prompt = `As an AI Education Administrator, provide 2-3 key insights and recommendations for the school based on this data: ${contextData}. Focus on attendance, performance trends, and resource allocation. Keep it concise and actionable.`;
    } else if (user.role === "teacher") {
      // Get teacher's class and student performance
      const teacherClasses = await Class.find({ classTeacher: user._id }).populate("students");
      const teacherSubjects = user.teacherSubject || [];

      const classInfo = teacherClasses
        .map((c) => `${c.name} (${c.students?.length || 0} students)`)
        .join(", ");

      contextData = `
        Teaching: ${classInfo}
        Subjects: ${teacherSubjects.length}
      `;

      prompt = `As an AI Teaching Assistant, provide 2-3 insights and tips for improving classroom engagement and student performance. Context: ${contextData}. Be practical and supportive.`;
    } else if (user.role === "student") {
      // Get student's academic performance
      const studentExams = await Exam.find({ enrolledStudents: user._id }).limit(5);
      const submissions = await Submission.find({ student: user._id }).limit(5);

      const avgScore = submissions.length > 0
        ? Math.round(submissions.reduce((sum, sub) => sum + (sub.score || 0), 0) / submissions.length)
        : 0;

      contextData = `
        Average Score: ${avgScore}%
        Exams Taken: ${studentExams.length}
        Recent Submissions: ${submissions.length}
      `;

      prompt = `As an AI Study Advisor, give 2-3 personalized study recommendations for this student. Context: ${contextData}. Focus on improvement areas and study strategies.`;
    } else {
      prompt = `As an AI Education Advisor, provide general insights about effective learning and student success strategies.`;
    }

    const text = await callGenerateWithFallback(prompt, 0.7);

    res.status(200).json({
      insight: text,
      role: user.role,
    });
  } catch (error) {
    console.error("AI Insight Error:", error);
    res.status(500).json({ message: "Failed to generate insight", error });
  }
};

// @desc    Generate Personalized Study Plan
// @route   POST /api/ai/study-plan
// @access  Private (Student)
export const generateStudyPlan = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user || user.role !== "student") {
      res.status(403).json({ message: "Only students can request study plans" });
      return;
    }

    const { subject, examDate } = req.body;

    const model = google("gemini-1.5-flash");

    const prompt = `
      Create a personalized 2-week study plan for a student preparing for a ${subject} exam on ${examDate}.
      
      Format your response as:
      1. Key Topics to Cover (list 3-5 topics)
      2. Daily Study Schedule (1-2 hours breakdown)
      3. Practice Resources (what to review)
      4. Tips for Success
      
      Make it practical and achievable for a high school student.
    `;

    const text = await callGenerateWithFallback(prompt, 0.8);

    res.status(200).json({
      studyPlan: text,
      subject,
      examDate,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to generate study plan", error });
  }
};

// @desc    Generate Performance Analysis
// @route   POST /api/ai/performance-analysis
// @access  Private
export const performanceAnalysis = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const model = google("gemini-1.5-flash");

    let prompt = "";

    if (user.role === "student") {
      const submissions = await Submission.find({ student: user._id })
        .limit(10)
        .sort({ createdAt: -1 });

      const scores = submissions.map((s) => s.score || 0);
      const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
      const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
      const minScore = scores.length > 0 ? Math.min(...scores) : 0;

      prompt = `Analyze this student's recent exam performance:
        - Average Score: ${avgScore}%
        - Highest Score: ${maxScore}%
        - Lowest Score: ${minScore}%
        - Recent Submissions: ${submissions.length}
        
        Provide 2-3 observations about trends and recommendations for improvement.`;
    } else if (user.role === "teacher") {
      // Analyze class performance
      const teacherClasses = await Class.find({ classTeacher: user._id });
      const totalStudents = teacherClasses.reduce((sum, c) => sum + (c.students?.length || 0), 0);

      prompt = `As an education AI, analyze this teacher's class performance context:
        - Classes: ${teacherClasses.length}
        - Total Students: ${totalStudents}
        
        Provide insights on class management and student engagement strategies.`;
    } else {
      prompt = `Provide an analysis of key performance indicators in educational institutions.`;
    }

    const text = await callGenerateWithFallback(prompt, 0.7);

    res.status(200).json({
      analysis: text,
      timestamp: new Date(),
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to generate analysis", error });
  }
};

// @desc    Get AI Recommendations for Content
// @route   POST /api/ai/recommendations
// @access  Private
export const getRecommendations = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { type } = req.body; // "study_materials", "practice_exams", "peer_support"

    const model = google("gemini-1.5-flash");

    let prompt = "";

    if (type === "study_materials") {
      prompt = `Recommend 5 free online resources for high school students to improve their academic performance. Include websites, YouTube channels, and apps. Format as a numbered list with brief descriptions.`;
    } else if (type === "practice_exams") {
      prompt = `Suggest 3 effective strategies for preparing for important exams. Include timing, practice techniques, and mental preparation tips.`;
    } else if (type === "peer_support") {
      prompt = `Provide 4 ways students can effectively help each other with studies. Include study group tips, peer tutoring strategies, and collaborative learning methods.`;
    } else {
      prompt = `Provide general educational recommendations for student success.`;
    }

    const text = await callGenerateWithFallback(prompt, 0.75);

    res.status(200).json({
      recommendations: text,
      type,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to get recommendations", error });
  }
};
