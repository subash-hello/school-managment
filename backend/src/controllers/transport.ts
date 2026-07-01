import { type Request, type Response } from "express";
import { Vehicle, TransportRoute } from "../models/transport.ts";
import User from "../models/user.ts";
import { logActivity } from "../utils/activitieslog.ts";

// --- VEHICLES CONTROLLERS ---

// @desc    Add a Vehicle
// @route   POST /api/transport/vehicles
// @access  Private (Admin)
export const addVehicle = async (req: Request, res: Response) => {
  try {
    const { vehicleNumber, type, capacity, driverName, driverPhone, driverLicense, insuranceExpiry } = req.body;
    const adminId = (req as any).user._id;

    if (!vehicleNumber || !capacity || !driverName || !driverPhone) {
      return res.status(400).json({ message: "Please provide vehicleNumber, capacity, driverName, and driverPhone" });
    }

    const vehicle = await Vehicle.create({
      vehicleNumber,
      type: type || "bus",
      capacity,
      driverName,
      driverPhone,
      driverLicense,
      insuranceExpiry: insuranceExpiry ? new Date(insuranceExpiry) : undefined,
    });

    await logActivity({
      userId: adminId,
      action: `Added transport vehicle: ${vehicleNumber}`,
    });

    res.status(201).json(vehicle);
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Vehicle with this number already exists" });
    }
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Vehicles List
// @route   GET /api/transport/vehicles
// @access  Private (Admin)
export const getVehicles = async (req: Request, res: Response) => {
  try {
    const vehicles = await Vehicle.find({ isActive: true }).sort({ createdAt: -1 });
    res.status(200).json(vehicles);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Vehicle details
// @route   PUT /api/transport/vehicles/:id
// @access  Private (Admin)
export const updateVehicle = async (req: Request, res: Response) => {
  try {
    const { vehicleNumber, type, capacity, driverName, driverPhone, driverLicense, insuranceExpiry } = req.body;
    const adminId = (req as any).user._id;

    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle || !vehicle.isActive) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    vehicle.vehicleNumber = vehicleNumber || vehicle.vehicleNumber;
    vehicle.type = type || vehicle.type;
    vehicle.capacity = capacity !== undefined ? capacity : vehicle.capacity;
    vehicle.driverName = driverName || vehicle.driverName;
    vehicle.driverPhone = driverPhone || vehicle.driverPhone;
    vehicle.driverLicense = driverLicense || vehicle.driverLicense;
    vehicle.insuranceExpiry = insuranceExpiry ? new Date(insuranceExpiry) : vehicle.insuranceExpiry;

    await vehicle.save();

    await logActivity({
      userId: adminId,
      action: `Updated vehicle details for: ${vehicle.vehicleNumber}`,
    });

    res.status(200).json(vehicle);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Vehicle (Soft Delete)
// @route   DELETE /api/transport/vehicles/:id
// @access  Private (Admin)
export const deleteVehicle = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;
    const vehicle = await Vehicle.findById(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    // Check if vehicle assigned to any active route
    const routeAssigned = await TransportRoute.findOne({ vehicle: req.params.id, isActive: true });
    if (routeAssigned) {
      return res.status(400).json({ message: `Cannot delete, vehicle is assigned to route: ${routeAssigned.name}` });
    }

    vehicle.isActive = false;
    await vehicle.save();

    await logActivity({
      userId: adminId,
      action: `Soft-deleted vehicle: ${vehicle.vehicleNumber}`,
    });

    res.status(200).json({ message: "Vehicle deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};


// --- ROUTES CONTROLLERS ---

// @desc    Add a Route
// @route   POST /api/transport/routes
// @access  Private (Admin)
export const addRoute = async (req: Request, res: Response) => {
  try {
    const { name, vehicleId, stops, monthlyFee } = req.body;
    const adminId = (req as any).user._id;

    if (!name) {
      return res.status(400).json({ message: "Please provide route name" });
    }

    const route = await TransportRoute.create({
      name,
      vehicle: vehicleId || undefined,
      stops: stops || [],
      monthlyFee: monthlyFee || 0,
    });

    await logActivity({
      userId: adminId,
      action: `Created transport route: ${name}`,
    });

    res.status(201).json(route);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Routes List
// @route   GET /api/transport/routes
// @access  Private (Everyone)
export const getRoutes = async (req: Request, res: Response) => {
  try {
    const routes = await TransportRoute.find({ isActive: true })
      .populate("vehicle")
      .populate("students", "name email role studentClass");
    res.status(200).json(routes);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Route details
// @route   PUT /api/transport/routes/:id
// @access  Private (Admin)
export const updateRoute = async (req: Request, res: Response) => {
  try {
    const { name, vehicleId, stops, monthlyFee } = req.body;
    const adminId = (req as any).user._id;

    const route = await TransportRoute.findById(req.params.id);
    if (!route || !route.isActive) {
      return res.status(404).json({ message: "Route not found" });
    }

    route.name = name || route.name;
    route.vehicle = vehicleId !== undefined ? (vehicleId || undefined) : route.vehicle;
    route.stops = stops || route.stops;
    route.monthlyFee = monthlyFee !== undefined ? monthlyFee : route.monthlyFee;

    await route.save();

    await logActivity({
      userId: adminId,
      action: `Updated route: ${route.name}`,
    });

    res.status(200).json(route);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Route (Soft Delete)
// @route   DELETE /api/transport/routes/:id
// @access  Private (Admin)
export const deleteRoute = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;
    const route = await TransportRoute.findById(req.params.id);

    if (!route) {
      return res.status(404).json({ message: "Route not found" });
    }

    route.isActive = false;
    await route.save();

    await logActivity({
      userId: adminId,
      action: `Soft-deleted route: ${route.name}`,
    });

    res.status(200).json({ message: "Route deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Assign Student to Route
// @route   POST /api/transport/routes/:id/assign
// @access  Private (Admin)
export const assignStudentToRoute = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { studentId } = req.body;
    const adminId = (req as any).user._id;

    if (!studentId) {
      return res.status(400).json({ message: "Please provide studentId" });
    }

    const route = await TransportRoute.findById(id);
    if (!route || !route.isActive) {
      return res.status(404).json({ message: "Route not found" });
    }

    // Check if student exists
    const student = await User.findById(studentId);
    if (!student || student.role !== "student") {
      return res.status(404).json({ message: "Student not found" });
    }

    // Check if student already assigned to this route
    if (route.students.includes(studentId)) {
      return res.status(400).json({ message: "Student is already assigned to this route" });
    }

    // Remove student from any other route first (a student can only have 1 active route)
    await TransportRoute.updateMany(
      { students: studentId },
      { $pull: { students: studentId } }
    );

    // Add to route
    route.students.push(studentId);
    await route.save();

    await logActivity({
      userId: adminId,
      action: `Assigned student ${student.name} to route ${route.name}`,
    });

    res.status(200).json({ message: "Student assigned to route successfully", route });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Remove Student from Route
// @route   POST /api/transport/routes/:id/unassign
// @access  Private (Admin)
export const removeStudentFromRoute = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { studentId } = req.body;
    const adminId = (req as any).user._id;

    if (!studentId) {
      return res.status(400).json({ message: "Please provide studentId" });
    }

    const route = await TransportRoute.findById(id);
    if (!route || !route.isActive) {
      return res.status(404).json({ message: "Route not found" });
    }

    const student = await User.findById(studentId);
    const studentName = student ? student.name : "Student";

    // Pull from route
    route.students = route.students.filter((s) => s.toString() !== studentId.toString());
    await route.save();

    await logActivity({
      userId: adminId,
      action: `Removed student ${studentName} from route ${route.name}`,
    });

    res.status(200).json({ message: "Student removed from route successfully", route });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Transport Stats
// @route   GET /api/transport/stats
// @access  Private (Admin)
export const getTransportStats = async (req: Request, res: Response) => {
  try {
    const totalVehicles = await Vehicle.countDocuments({ isActive: true });
    const totalRoutes = await TransportRoute.countDocuments({ isActive: true });
    
    // Sum students assigned to all active routes
    const routes = await TransportRoute.find({ isActive: true });
    let totalStudents = 0;
    routes.forEach((r) => {
      totalStudents += r.students.length;
    });

    res.status(200).json({
      totalVehicles,
      totalRoutes,
      totalStudents,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
