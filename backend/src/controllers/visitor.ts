import { type Request, type Response } from "express";
import { logActivity } from "../utils/activitieslog.ts";
import Visitor from "../models/visitor.ts";

export const addVisitor = async (req: Request, res: Response) => {
  try {
    const { name, phone, purpose, hostEmployeeId, idProof, remarks } = req.body;
    const adminId = (req as any).user._id;

    const visitor = await Visitor.create({
      name,
      phone,
      purpose,
      hostEmployee: hostEmployeeId,
      idProof,
      remarks,
      status: "checked_in",
    });

    await logActivity({
      userId: adminId,
      action: `Registered visitor ${name} visiting host ID ${hostEmployeeId}`,
    });

    res.status(201).json(visitor);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const checkoutVisitor = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const adminId = (req as any).user._id;

    const visitor = await Visitor.findById(id);
    if (!visitor) {
      return res.status(404).json({ message: "Visitor not found" });
    }

    visitor.status = "checked_out";
    visitor.checkOut = new Date();
    await visitor.save();

    await logActivity({
      userId: adminId,
      action: `Processed checkout for visitor ${visitor.name}`,
    });

    res.status(200).json(visitor);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getVisitors = async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    let query: any = {};
    if (status) {
      query.status = status;
    }

    const visitors = await Visitor.find(query)
      .populate("hostEmployee", "name email")
      .sort({ checkIn: -1 });

    res.status(200).json(visitors);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getVisitorStats = async (req: Request, res: Response) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const totalToday = await Visitor.countDocuments({ checkIn: { $gte: today } });
    const currentlyCheckedIn = await Visitor.countDocuments({ status: "checked_in" });

    res.status(200).json({
      totalToday,
      currentlyCheckedIn,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
