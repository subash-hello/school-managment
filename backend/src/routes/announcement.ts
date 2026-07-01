import express from "express";
import {
  createAnnouncement,
  getAnnouncements,
  getAnnouncementById,
  updateAnnouncement,
  deleteAnnouncement,
  togglePin,
} from "../controllers/announcement.ts";
import { protect, authorize } from "../middleware/auth.ts";

const announcementRouter = express.Router();

announcementRouter.post(
  "/",
  protect,
  authorize(["admin", "teacher"]),
  createAnnouncement
);

announcementRouter.get("/", protect, getAnnouncements);

announcementRouter.get("/:id", protect, getAnnouncementById);

announcementRouter.put(
  "/:id",
  protect,
  authorize(["admin", "teacher"]),
  updateAnnouncement
);

announcementRouter.delete(
  "/:id",
  protect,
  authorize(["admin", "teacher"]),
  deleteAnnouncement
);

announcementRouter.patch(
  "/:id/pin",
  protect,
  authorize(["admin"]),
  togglePin
);

export default announcementRouter;
