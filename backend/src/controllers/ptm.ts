import { type Request, type Response } from "express";
import { logActivity } from "../utils/activitieslog.ts";
import PTM from "../models/ptm.ts";
import User from "../models/user.ts";

export const createSlot = async (req: Request, res: Response) => {
  try {
    const { title, date, timeSlot, meetingLink, notes } = req.body;
    const teacherId = (req as any).user._id;

    const ptm = await PTM.create({
      title,
      teacher: teacherId,
      date: new Date(date),
      timeSlot,
      meetingLink,
      notes,
      status: "available",
    });

    await logActivity({
      userId: teacherId,
      action: `Created PTM availability slot: ${timeSlot} on ${date}`,
    });

    res.status(201).json(ptm);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const bookSlot = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { studentId } = req.body;
    const parentId = (req as any).user._id;

    const slot = await PTM.findById(id);
    if (!slot) {
      return res.status(404).json({ message: "PTM Slot not found" });
    }

    if (slot.status !== "available") {
      return res.status(400).json({ message: "PTM Slot is no longer available" });
    }

    slot.parent = parentId;
    slot.student = studentId;
    slot.status = "booked";
    await slot.save();

    await logActivity({
      userId: parentId,
      action: `Booked PTM slot ID ${id} for student ID ${studentId}`,
    });

    res.status(200).json(slot);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getPTMSlots = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    let query: any = {};

    if (user.role === "teacher") {
      query.teacher = user._id;
    } else if (user.role === "parent") {
      // Parents can view all available slots OR slots they booked
      query = { $or: [{ status: "available" }, { parent: user._id }] };
    } else if (user.role === "student") {
      query = { student: user._id };
    }

    const slots = await PTM.find(query)
      .populate("teacher", "name email")
      .populate("parent", "name email")
      .populate("student", "name email")
      .sort({ date: 1, timeSlot: 1 });

    res.status(200).json(slots);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const cancelSlot = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;

    const slot = await PTM.findById(id);
    if (!slot) {
      return res.status(404).json({ message: "PTM slot not found" });
    }

    slot.status = "cancelled";
    await slot.save();

    await logActivity({
      userId: user._id,
      action: `Cancelled PTM slot ID ${id}`,
    });

    res.status(200).json(slot);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
