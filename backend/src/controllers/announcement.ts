import { type Request, type Response } from "express";
import Announcement from "../models/announcement.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Create Announcement
// @route   POST /api/announcements
// @access  Private (Admin/Teacher)
export const createAnnouncement = async (req: Request, res: Response) => {
  try {
    const { title, content, audience, priority, isPinned, class: classId, expiresAt, attachments } = req.body;
    const authorId = (req as any).user._id;

    if (!title || !content) {
      return res.status(400).json({ message: "Please provide title and content" });
    }

    const announcement = await Announcement.create({
      title,
      content,
      author: authorId,
      audience: audience || "all",
      priority: priority || "normal",
      isPinned: isPinned || false,
      class: classId,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      attachments: attachments || [],
    });

    await logActivity({
      userId: authorId,
      action: `Created announcement "${title}" for audience "${audience || "all"}"`,
    });

    res.status(201).json(announcement);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Announcements List (Audience filtered)
// @route   GET /api/announcements
// @access  Private (Everyone)
export const getAnnouncements = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const now = new Date();

    let query: any = {
      isActive: true,
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gt: now } }
      ]
    };

    // Filter by audience based on user role
    // Admin sees all. Others see matching role OR 'all'
    if (user.role !== "admin") {
      const rolesMap: Record<string, string> = {
        student: "students",
        teacher: "teachers",
        parent: "parents"
      };

      const userAudience = rolesMap[user.role] || "all";

      query.$and = [
        {
          $or: [
            { audience: "all" },
            { audience: userAudience }
          ]
        }
      ];

      // If student/parent, also support class-specific announcements
      if (user.role === "student" && user.studentClass) {
        query.$and[0].$or.push({ class: user.studentClass });
      } else if (user.role === "parent" && user.studentClass) {
        query.$and[0].$or.push({ class: user.studentClass });
      }
    }

    // Sort: pinned first, then by date descending
    const announcements = await Announcement.find(query)
      .populate("author", "name email role")
      .populate("class", "name")
      .sort({ isPinned: -1, createdAt: -1 });

    res.status(200).json(announcements);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Announcement Details by ID
// @route   GET /api/announcements/:id
// @access  Private (Everyone)
export const getAnnouncementById = async (req: Request, res: Response) => {
  try {
    const announcement = await Announcement.findById(req.params.id)
      .populate("author", "name email")
      .populate("class", "name");

    if (!announcement || !announcement.isActive) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    res.status(200).json(announcement);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Announcement
// @route   PUT /api/announcements/:id
// @access  Private (Admin/Teacher)
export const updateAnnouncement = async (req: Request, res: Response) => {
  try {
    const { title, content, audience, priority, isPinned, class: classId, expiresAt, attachments } = req.body;
    const userId = (req as any).user._id;
    const userRole = (req as any).user.role;

    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    // Security check: Only author or Admin can edit
    if (userRole !== "admin" && announcement.author.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not authorized to edit this announcement" });
    }

    announcement.title = title || announcement.title;
    announcement.content = content || announcement.content;
    announcement.audience = audience || announcement.audience;
    announcement.priority = priority || announcement.priority;
    announcement.isPinned = isPinned !== undefined ? isPinned : announcement.isPinned;
    announcement.class = classId || announcement.class;
    announcement.expiresAt = expiresAt ? new Date(expiresAt) : announcement.expiresAt;
    announcement.attachments = attachments || announcement.attachments;

    await announcement.save();

    await logActivity({
      userId,
      action: `Updated announcement: "${announcement.title}"`,
    });

    res.status(200).json(announcement);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Announcement (Soft Delete)
// @route   DELETE /api/announcements/:id
// @access  Private (Admin/Teacher)
export const deleteAnnouncement = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user._id;
    const userRole = (req as any).user.role;

    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    // Security check: Only author or Admin can delete
    if (userRole !== "admin" && announcement.author.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this announcement" });
    }

    announcement.isActive = false;
    await announcement.save();

    await logActivity({
      userId,
      action: `Deleted announcement: "${announcement.title}"`,
    });

    res.status(200).json({ message: "Announcement deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Toggle Pin status of Announcement
// @route   PATCH /api/announcements/:id/pin
// @access  Private (Admin)
export const togglePin = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;

    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    announcement.isPinned = !announcement.isPinned;
    await announcement.save();

    await logActivity({
      userId: adminId,
      action: `Toggled pin status to ${announcement.isPinned} for announcement: "${announcement.title}"`,
    });

    res.status(200).json(announcement);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
