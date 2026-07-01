import { type Request, type Response } from "express";
import { logActivity } from "../utils/activitieslog.ts";
import Behavior from "../models/behavior.ts";
import User from "../models/user.ts";

export const addIncident = async (req: Request, res: Response) => {
  try {
    const { studentId, type, points, incident, actionTaken } = req.body;
    const recordedBy = (req as any).user._id;

    const student = await User.findById(studentId);
    if (!student || student.role !== "student") {
      return res.status(404).json({ message: "Student not found" });
    }

    const behaviorLog = await Behavior.create({
      student: studentId,
      type,
      points: Number(points) || 0,
      incident,
      actionTaken,
      recordedBy,
    });

    await logActivity({
      userId: recordedBy,
      action: `Recorded behavior incident (${type}) for student ${student.name}`,
    });

    res.status(201).json(behaviorLog);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getIncidents = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    let query: any = {};

    if (user.role === "student") {
      query.student = user._id;
    } else if (user.role === "parent") {
      // Find students linked to this parent (if links exist, e.g. studentParent array/field)
      // For simple execution, let's assume query.student can be fetched if studentId query param exists
      const { studentId } = req.query;
      if (studentId) {
        query.student = studentId;
      }
    } else {
      // Teachers/Admins: filter by studentId if supplied
      const { studentId } = req.query;
      if (studentId) {
        query.student = studentId;
      }
    }

    const incidents = await Behavior.find(query)
      .populate("student", "name email")
      .populate("recordedBy", "name")
      .sort({ date: -1 });

    res.status(200).json(incidents);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getBehaviorSummary = async (req: Request, res: Response) => {
  try {
    const { studentId } = req.params;

    const incidents = await Behavior.find({ student: studentId });
    const totalMerits = incidents.filter(i => i.type === "merit").reduce((sum, i) => sum + i.points, 0);
    const totalDemerits = incidents.filter(i => i.type === "demerit").reduce((sum, i) => sum + i.points, 0);
    const disciplinaryActionsCount = incidents.filter(i => i.type === "disciplinary_action").length;

    res.status(200).json({
      totalMerits,
      totalDemerits,
      disciplinaryActionsCount,
      netPoints: totalMerits - totalDemerits,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
