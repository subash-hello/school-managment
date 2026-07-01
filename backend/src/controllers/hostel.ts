import { type Request, type Response } from "express";
import { Room, HostelAllocation } from "../models/hostel.ts";
import User from "../models/user.ts";
import { logActivity } from "../utils/activitieslog.ts";

// --- ROOMS CONTROLLERS ---

// @desc    Add a Room
// @route   POST /api/hostel/rooms
// @access  Private (Admin)
export const addRoom = async (req: Request, res: Response) => {
  try {
    const { roomNumber, building, floor, type, capacity, monthlyRent, amenities } = req.body;
    const adminId = (req as any).user._id;

    if (!roomNumber || !building || floor === undefined || !type || !capacity) {
      return res.status(400).json({ message: "Please provide roomNumber, building, floor, type, and capacity" });
    }

    const room = await Room.create({
      roomNumber,
      building,
      floor,
      type,
      capacity,
      monthlyRent: monthlyRent || 0,
      amenities: amenities || [],
    });

    await logActivity({
      userId: adminId,
      action: `Created hostel room: ${roomNumber} in building ${building}`,
    });

    res.status(201).json(room);
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Room with this number already exists" });
    }
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Rooms list with filters
// @route   GET /api/hostel/rooms
// @access  Private (Admin)
export const getRooms = async (req: Request, res: Response) => {
  try {
    const { building, type, available } = req.query;

    let query: any = { isActive: true };

    if (building) query.building = building;
    if (type) query.type = type;

    let rooms = await Room.find(query).sort({ roomNumber: 1 });

    if (available === "true") {
      // Filter out rooms that are full
      rooms = rooms.filter((r) => r.occupants.length < r.capacity);
    }

    res.status(200).json(rooms);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Room details
// @route   PUT /api/hostel/rooms/:id
// @access  Private (Admin)
export const updateRoom = async (req: Request, res: Response) => {
  try {
    const { roomNumber, building, floor, type, capacity, monthlyRent, amenities } = req.body;
    const adminId = (req as any).user._id;

    const room = await Room.findById(req.params.id);
    if (!room || !room.isActive) {
      return res.status(404).json({ message: "Room not found" });
    }

    // Check if new capacity is less than currently allocated occupants
    if (capacity !== undefined && capacity < room.occupants.length) {
      return res.status(400).json({ message: `New capacity cannot be less than currently allocated occupants (${room.occupants.length})` });
    }

    room.roomNumber = roomNumber || room.roomNumber;
    room.building = building || room.building;
    room.floor = floor !== undefined ? floor : room.floor;
    room.type = type || room.type;
    room.capacity = capacity !== undefined ? capacity : room.capacity;
    room.monthlyRent = monthlyRent !== undefined ? monthlyRent : room.monthlyRent;
    room.amenities = amenities || room.amenities;

    await room.save();

    await logActivity({
      userId: adminId,
      action: `Updated details for room: ${room.roomNumber}`,
    });

    res.status(200).json(room);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Room (Soft Delete)
// @route   DELETE /api/hostel/rooms/:id
// @access  Private (Admin)
export const deleteRoom = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;
    const room = await Room.findById(req.params.id);

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    // Check if room has active occupants
    if (room.occupants.length > 0) {
      return res.status(400).json({ message: "Cannot delete room, it currently has occupants" });
    }

    room.isActive = false;
    await room.save();

    await logActivity({
      userId: adminId,
      action: `Soft-deleted room: ${room.roomNumber}`,
    });

    res.status(200).json({ message: "Room deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};


// --- ALLOCATIONS CONTROLLERS ---

// @desc    Allocate Student to Room
// @route   POST /api/hostel/allocate
// @access  Private (Admin)
export const allocateStudent = async (req: Request, res: Response) => {
  try {
    const { studentId, roomId, remarks } = req.body;
    const adminId = (req as any).user._id;

    if (!studentId || !roomId) {
      return res.status(400).json({ message: "Please provide studentId and roomId" });
    }

    const room = await Room.findById(roomId);
    if (!room || !room.isActive) {
      return res.status(404).json({ message: "Room not found" });
    }

    if (room.occupants.length >= room.capacity) {
      return res.status(400).json({ message: "Room is already at full capacity" });
    }

    const student = await User.findById(studentId);
    if (!student || student.role !== "student") {
      return res.status(404).json({ message: "Student not found" });
    }

    // Check if student already allocated to an active room
    const alreadyAllocated = await HostelAllocation.findOne({ student: studentId, status: "active" });
    if (alreadyAllocated) {
      return res.status(400).json({ message: "Student is already allocated to an active room" });
    }

    // Allocate student
    room.occupants.push(studentId);
    await room.save();

    const allocation = await HostelAllocation.create({
      student: studentId,
      room: roomId,
      remarks,
    });

    await logActivity({
      userId: adminId,
      action: `Allocated student ${student.name} to room ${room.roomNumber}`,
    });

    res.status(201).json(allocation);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Deallocate Student from Room
// @route   POST /api/hostel/deallocate
// @access  Private (Admin)
export const deallocateStudent = async (req: Request, res: Response) => {
  try {
    const { studentId, roomId, remarks } = req.body;
    const adminId = (req as any).user._id;

    if (!studentId || !roomId) {
      return res.status(400).json({ message: "Please provide studentId and roomId" });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    const allocation = await HostelAllocation.findOne({ student: studentId, room: roomId, status: "active" });
    if (!allocation) {
      return res.status(404).json({ message: "Active allocation record not found" });
    }

    // Pull from room occupants
    room.occupants = room.occupants.filter((o) => o.toString() !== studentId.toString());
    await room.save();

    // Update allocation status
    allocation.status = "checked_out";
    allocation.checkOutDate = new Date();
    allocation.remarks = remarks || allocation.remarks;
    await allocation.save();

    const student = await User.findById(studentId);
    const studentName = student ? student.name : "Student";

    await logActivity({
      userId: adminId,
      action: `Deallocated student ${studentName} from room ${room.roomNumber}`,
    });

    res.status(200).json({ message: "Student deallocated successfully", allocation });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Allocations list
// @route   GET /api/hostel/allocations
// @access  Private (Admin)
export const getAllocations = async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    
    let query: any = {};
    if (status && status !== "all") {
      query.status = status;
    }

    const allocations = await HostelAllocation.find(query)
      .populate("student", "name email role studentClass")
      .populate("room", "roomNumber building floor monthlyRent")
      .sort({ checkInDate: -1 });

    res.status(200).json(allocations);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Hostel Statistics
// @route   GET /api/hostel/stats
// @access  Private (Admin)
export const getHostelStats = async (req: Request, res: Response) => {
  try {
    const rooms = await Room.find({ isActive: true });
    
    const totalRooms = rooms.length;
    let occupiedRooms = 0;
    let totalBeds = 0;
    let occupiedBeds = 0;

    rooms.forEach((r) => {
      totalBeds += r.capacity;
      occupiedBeds += r.occupants.length;
      if (r.occupants.length > 0) {
        occupiedRooms++;
      }
    });

    const vacantBeds = Math.max(totalBeds - occupiedBeds, 0);

    res.status(200).json({
      totalRooms,
      occupiedRooms,
      totalBeds,
      occupiedBeds, // equal to total residents
      vacantBeds,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
