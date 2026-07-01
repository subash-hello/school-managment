import express from "express";
import {
  addRoom,
  getRooms,
  updateRoom,
  deleteRoom,
  allocateStudent,
  deallocateStudent,
  getAllocations,
  getHostelStats,
} from "../controllers/hostel.ts";
import { protect, authorize } from "../middleware/auth.ts";

const hostelRouter = express.Router();

hostelRouter.get("/stats", protect, authorize(["admin"]), getHostelStats);

hostelRouter.post("/rooms", protect, authorize(["admin"]), addRoom);
hostelRouter.get("/rooms", protect, authorize(["admin"]), getRooms);
hostelRouter.put("/rooms/:id", protect, authorize(["admin"]), updateRoom);
hostelRouter.delete("/rooms/:id", protect, authorize(["admin"]), deleteRoom);

hostelRouter.post("/allocate", protect, authorize(["admin"]), allocateStudent);
hostelRouter.post("/deallocate", protect, authorize(["admin"]), deallocateStudent);
hostelRouter.get("/allocations", protect, authorize(["admin"]), getAllocations);

export default hostelRouter;
