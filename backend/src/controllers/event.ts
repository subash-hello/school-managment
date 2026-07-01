import { type Request, type Response } from "express";
import Event from "../models/event.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Create Calendar Event
// @route   POST /api/events
// @access  Private (Admin)
export const createEvent = async (req: Request, res: Response) => {
  try {
    const { title, description, startDate, endDate, type, location, audience, color, isAllDay } = req.body;
    const adminId = (req as any).user._id;

    if (!title || !startDate || !endDate) {
      return res.status(400).json({ message: "Please provide title, startDate, and endDate" });
    }

    const event = await Event.create({
      title,
      description,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      type: type || "academic",
      location,
      audience: audience || "all",
      color: color || "#3ecf8e",
      isAllDay: isAllDay || false,
      organizer: adminId,
    });

    await logActivity({
      userId: adminId,
      action: `Created calendar event: "${title}"`,
    });

    res.status(201).json(event);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Events List (Role Audience Filtered)
// @route   GET /api/events
// @access  Private (Everyone)
export const getEvents = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { month, year, type } = req.query;

    let query: any = { isActive: true };

    if (type) {
      query.type = type;
    }

    // Role-based audience filtering
    if (user.role !== "admin") {
      const rolesMap: Record<string, string> = {
        student: "students",
        teacher: "teachers",
        parent: "parents"
      };
      const userAudience = rolesMap[user.role] || "all";
      query.audience = { $in: ["all", userAudience] };
    }

    // Filter by month/year if provided
    if (month && year) {
      const y = Number(year);
      const m = Number(month) - 1; // JS months are 0-11
      const start = new Date(Date.UTC(y, m, 1));
      const end = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));
      
      // Events overlapping with this month
      query.$or = [
        { startDate: { $gte: start, $lte: end } },
        { endDate: { $gte: start, $lte: end } },
        { startDate: { $lte: start }, endDate: { $gte: end } }
      ];
    }

    const events = await Event.find(query)
      .populate("organizer", "name email")
      .sort({ startDate: 1 });

    res.status(200).json(events);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Event Details by ID
// @route   GET /api/events/:id
// @access  Private (Everyone)
export const getEventById = async (req: Request, res: Response) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name email");

    if (!event || !event.isActive) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.status(200).json(event);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Event details
// @route   PUT /api/events/:id
// @access  Private (Admin)
export const updateEvent = async (req: Request, res: Response) => {
  try {
    const { title, description, startDate, endDate, type, location, audience, color, isAllDay } = req.body;
    const adminId = (req as any).user._id;

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    event.title = title || event.title;
    event.description = description || event.description;
    event.startDate = startDate ? new Date(startDate) : event.startDate;
    event.endDate = endDate ? new Date(endDate) : event.endDate;
    event.type = type || event.type;
    event.location = location || event.location;
    event.audience = audience || event.audience;
    event.color = color || event.color;
    event.isAllDay = isAllDay !== undefined ? isAllDay : event.isAllDay;

    await event.save();

    await logActivity({
      userId: adminId,
      action: `Updated event: "${event.title}"`,
    });

    res.status(200).json(event);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Event (Soft Delete)
// @route   DELETE /api/events/:id
// @access  Private (Admin)
export const deleteEvent = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    event.isActive = false;
    await event.save();

    await logActivity({
      userId: adminId,
      action: `Deleted event: "${event.title}"`,
    });

    res.status(200).json({ message: "Event deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Next 5 Upcoming Events
// @route   GET /api/events/upcoming
// @access  Private (Everyone)
export const getUpcomingEvents = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);

    let query: any = {
      isActive: true,
      endDate: { $gte: now }
    };

    // Role-based audience filtering
    if (user.role !== "admin") {
      const rolesMap: Record<string, string> = {
        student: "students",
        teacher: "teachers",
        parent: "parents"
      };
      const userAudience = rolesMap[user.role] || "all";
      query.audience = { $in: ["all", userAudience] };
    }

    const events = await Event.find(query)
      .sort({ startDate: 1 })
      .limit(5);

    res.status(200).json(events);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
