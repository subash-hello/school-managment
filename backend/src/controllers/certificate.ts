import { type Request, type Response } from "express";
import { logActivity } from "../utils/activitieslog.ts";
import Certificate from "../models/certificate.ts";
import User from "../models/user.ts";

export const generateCertificate = async (req: Request, res: Response) => {
  try {
    const { studentId, type, reason } = req.body;
    const adminId = (req as any).user._id;

    const student = await User.findById(studentId);
    if (!student || student.role !== "student") {
      return res.status(404).json({ message: "Student not found" });
    }

    // Dynamic dynamic certificate text content
    let content = "";
    const todayStr = new Date().toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' });

    if (type === "Transfer") {
      content = `This is to certify that ${student.name} was a student at Springfield High. He/She has completed the courses and is hereby granted this Transfer Certificate to pursue further education. Issued on ${todayStr} for reason: ${reason || "Higher Studies"}.`;
    } else if (type === "Character") {
      content = `This is to certify that ${student.name} has been studying at Springfield High and has exhibited an exemplary character, good moral conduct, and active participation in school activities. Issued on ${todayStr}.`;
    } else if (type === "Achievement") {
      content = `Springfield High awards this Certificate of Achievement to ${student.name} in recognition of outstanding academic performance, leadership excellence, and dedication. Issued on ${todayStr}.`;
    } else if (type === "Attendance") {
      content = `This is to certify that ${student.name} has maintained a stellar attendance record (>95%) during the current academic term. Issued on ${todayStr}.`;
    } else {
      content = `This is to certify that ${student.name} is a bonafide student of Springfield High, enrolled in class and studying under the academic year curriculum. Issued on ${todayStr}.`;
    }

    const certificate = await Certificate.create({
      student: studentId,
      type,
      reason,
      content,
      issuedBy: adminId,
    });

    await logActivity({
      userId: adminId,
      action: `Issued ${type} Certificate (ID: ${certificate._id}) to student ${student.name}`,
    });

    res.status(201).json(certificate);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getCertificates = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    let query: any = {};

    if (user.role === "student") {
      query.student = user._id;
    } else if (user.role === "parent") {
      const { studentId } = req.query;
      if (studentId) query.student = studentId;
    } else {
      const { studentId } = req.query;
      if (studentId) query.student = studentId;
    }

    const certificates = await Certificate.find(query)
      .populate("student", "name email")
      .populate("issuedBy", "name")
      .sort({ issueDate: -1 });

    res.status(200).json(certificates);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getCertificateById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const certificate = await Certificate.findById(id)
      .populate("student", "name email")
      .populate("issuedBy", "name");

    if (!certificate) {
      return res.status(404).json({ message: "Certificate not found" });
    }

    res.status(200).json(certificate);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
