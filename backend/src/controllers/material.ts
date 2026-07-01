import { type Request, type Response } from "express";
import Material from "../models/material.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Upload/Create Study Material
// @route   POST /api/materials
// @access  Private (Teacher/Admin)
export const createMaterial = async (req: Request, res: Response) => {
  try {
    const { title, description, subject, class: classId, type, fileUrl } = req.body;
    const teacherId = (req as any).user._id;

    if (!title || !subject || !classId || !fileUrl) {
      return res.status(400).json({ message: "Please provide title, subject, classId, and fileUrl" });
    }

    const material = await Material.create({
      title,
      description,
      subject,
      class: classId,
      teacher: teacherId,
      type: type || "document",
      fileUrl,
    });

    await logActivity({
      userId: teacherId,
      action: `Created study material "${title}" for class ${classId}`,
    });

    res.status(201).json(material);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Materials List (Role Based)
// @route   GET /api/materials
// @access  Private (Everyone)
export const getMaterials = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { subject } = req.query;

    let query: any = { isActive: true };

    if (user.role === "student") {
      query.class = user.studentClass;
    } else if (user.role === "teacher") {
      query.teacher = user._id;
    } else if (user.role === "parent") {
      query.class = user.studentClass; // Parents view child's class materials
    }

    if (subject) {
      query.subject = subject;
    }

    const materials = await Material.find(query)
      .populate("subject", "name code")
      .populate("class", "name section")
      .populate("teacher", "name")
      .sort({ createdAt: -1 });

    res.status(200).json(materials);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Material Details by ID
// @route   GET /api/materials/:id
// @access  Private (Everyone)
export const getMaterialById = async (req: Request, res: Response) => {
  try {
    const material = await Material.findById(req.params.id)
      .populate("subject", "name code")
      .populate("class", "name section")
      .populate("teacher", "name");

    if (!material || !material.isActive) {
      return res.status(404).json({ message: "Material not found" });
    }

    res.status(200).json(material);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Material Details
// @route   PUT /api/materials/:id
// @access  Private (Teacher/Admin)
export const updateMaterial = async (req: Request, res: Response) => {
  try {
    const { title, description, subject, class: classId, type, fileUrl } = req.body;
    const teacherId = (req as any).user._id;

    const material = await Material.findById(req.params.id);
    if (!material) {
      return res.status(404).json({ message: "Material not found" });
    }

    // Security check: Only original teacher or admin can modify
    if ((req as any).user.role !== "admin" && material.teacher.toString() !== teacherId.toString()) {
      return res.status(403).json({ message: "Not authorized to modify this study material" });
    }

    material.title = title || material.title;
    material.description = description || material.description;
    material.subject = subject || material.subject;
    material.class = classId || material.class;
    material.type = type || material.type;
    material.fileUrl = fileUrl || material.fileUrl;

    await material.save();

    await logActivity({
      userId: teacherId,
      action: `Updated study material details: "${material.title}"`,
    });

    res.status(200).json(material);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Material (Soft Delete)
// @route   DELETE /api/materials/:id
// @access  Private (Teacher/Admin)
export const deleteMaterial = async (req: Request, res: Response) => {
  try {
    const teacherId = (req as any).user._id;
    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({ message: "Material not found" });
    }

    // Security check: Only original teacher or admin can delete
    if ((req as any).user.role !== "admin" && material.teacher.toString() !== teacherId.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this study material" });
    }

    material.isActive = false;
    await material.save();

    await logActivity({
      userId: teacherId,
      action: `Soft-deleted study material: "${material.title}"`,
    });

    res.status(200).json({ message: "Material deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
