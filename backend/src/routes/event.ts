import express from "express";
import {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getUpcomingEvents,
} from "../controllers/event.ts";
import { protect, authorize } from "../middleware/auth.ts";

const eventRouter = express.Router();

eventRouter.get("/upcoming", protect, getUpcomingEvents);

eventRouter.post("/", protect, authorize(["admin"]), createEvent);
eventRouter.get("/", protect, getEvents);
eventRouter.get("/:id", protect, getEventById);
eventRouter.put("/:id", protect, authorize(["admin"]), updateEvent);
eventRouter.delete("/:id", protect, authorize(["admin"]), deleteEvent);

export default eventRouter;
