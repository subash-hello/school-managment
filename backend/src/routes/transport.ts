import express from "express";
import {
  addVehicle,
  getVehicles,
  updateVehicle,
  deleteVehicle,
  addRoute,
  getRoutes,
  updateRoute,
  deleteRoute,
  assignStudentToRoute,
  removeStudentFromRoute,
  getTransportStats,
} from "../controllers/transport.ts";
import { protect, authorize } from "../middleware/auth.ts";

const transportRouter = express.Router();

transportRouter.get("/stats", protect, authorize(["admin"]), getTransportStats);

transportRouter.post("/vehicles", protect, authorize(["admin"]), addVehicle);
transportRouter.get("/vehicles", protect, authorize(["admin"]), getVehicles);
transportRouter.put("/vehicles/:id", protect, authorize(["admin"]), updateVehicle);
transportRouter.delete("/vehicles/:id", protect, authorize(["admin"]), deleteVehicle);

transportRouter.post("/routes", protect, authorize(["admin"]), addRoute);
transportRouter.get("/routes", protect, getRoutes);
transportRouter.put("/routes/:id", protect, authorize(["admin"]), updateRoute);
transportRouter.delete("/routes/:id", protect, authorize(["admin"]), deleteRoute);
transportRouter.post("/routes/:id/assign", protect, authorize(["admin"]), assignStudentToRoute);
transportRouter.post("/routes/:id/unassign", protect, authorize(["admin"]), removeStudentFromRoute);

export default transportRouter;
