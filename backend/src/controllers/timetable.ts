import { type Request, type Response } from "express";
import { logActivity } from "../utils/activitieslog.ts";
import Timetable from "../models/timetable.ts";
import Class from "../models/class.ts";
import User from "../models/user.ts";
import { callGenerateWithFallbackGoogle } from "../inngest/functions.ts";

// @desc    Generate a Timetable using AI
// @route   POST /api/timetables/generate
// @access  Private/Admin
export const generateTimetable = async (req: Request, res: Response) => {
  try {
    const { classId, academicYearId, settings } = req.body;

    // Validation: Check if class exists and has subjects
    const classData = await Class.findById(classId).populate("subjects");
    if (!classData) {
      return res.status(404).json({ message: "Class not found" });
    }

    if (!classData.subjects || classData.subjects.length === 0) {
      return res.status(400).json({ 
        message: "Class has no subjects assigned. Please assign subjects to this class first."
      });
    }

    // Validation: Check if there are qualified teachers for the class subjects
    const classSubjectsIds = classData.subjects.map((sub) => sub._id.toString());
    const qualifiedTeachers = await User.find({
      role: "teacher",
      teacherSubject: { $in: classSubjectsIds }
    });

    if (qualifiedTeachers.length === 0) {
      return res.status(400).json({
        message: "No teachers are qualified to teach this class's subjects. Please assign subjects to teachers in User Management first."
      });
    }

    // Prepare payload for AI context
    const qualifiedTeachersPayload = qualifiedTeachers.map((tea) => ({
      id: tea._id,
      name: tea.name,
      subjects: tea.teacherSubject,
    }));

    const subjectsPayload = classData.subjects.map((sub: any) => ({
      id: sub._id,
      name: sub.name,
      code: sub.code,
    }));

    const allTimetables = await Timetable.find({
      academicYear: academicYearId,
    });

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ message: "GOOGLE_GENERATIVE_AI_API_KEY is missing on server env" });
    }

    const prompt = `
      You are a school scheduler. Generate a weekly timetable (Monday to Friday).

      CONTEXT:
      - Class: ${classData.name}
      - Hours: ${settings.startTime} to ${settings.endTime} (${
      settings.periods
    } periods/day).

      RESOURCES:
      - Subjects: ${JSON.stringify(subjectsPayload)}
      - Teachers: ${JSON.stringify(qualifiedTeachersPayload)}
      - Other Timetables: ${JSON.stringify(allTimetables)}

      STRICT RULES:
      1. Assign a Teacher to every Subject period.
      2. Teacher MUST have the subject ID in their list.
      3. Break Time/Free Period after every 2 periods(10 minutes), Lunch Time after 5 periods(at 12:00)(30 minutes).
      4. Avoid clashes with other classes(teacher can't be in two classes at the same time).
      5. Output strict JSON only. Schema:
         {
           "schedule": [
             {
               "day": "Monday",
               "periods": [
                 { "subject": "SUBJECT_ID", "teacher": "TEACHER_ID", "startTime": "HH:MM", "endTime": "HH:MM" }
               ]
             }
           ]
         }
    `;

    const text = await callGenerateWithFallbackGoogle(apiKey, prompt, 0.4);

    // Extract JSON using regex to be robust
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const cleanJSON = jsonMatch ? jsonMatch[0] : text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    let aiSchedule;
    try {
      aiSchedule = JSON.parse(cleanJSON);
    } catch (err) {
      console.error("Failed to parse Timetable JSON:", text);
      return res.status(500).json({ message: "AI returned invalid JSON for Timetable. Please try again." });
    }

    // Delete existing to avoid duplicates
    await Timetable.findOneAndDelete({
      class: classId,
      academicYear: academicYearId,
    });

    const createdTimetable = await Timetable.create({
      class: classId,
      academicYear: academicYearId,
      schedule: aiSchedule.schedule,
    });

    const userId = (req as any).user._id;
    await logActivity({
      userId,
      action: `Generated weekly timetable using AI for class ${classData.name}`,
    });

    res.status(200).json({ 
      message: "Timetable generated successfully", 
      timetable: createdTimetable 
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error during generation", error: error.message });
  }
};

// @desc    Get Timetable by Class
// @route   GET /api/timetables/:classId
export const getTimetable = async (req: Request, res: Response) => {
  try {
    const timetable = await Timetable.findOne({ class: req.params.classId })
      .populate("schedule.periods.subject", "name code")
      .populate("schedule.periods.teacher", "name email");

    if (!timetable)
      return res.status(404).json({ message: "Timetable not found" });

    res.json(timetable);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
