import { Router } from "express";
import { protect, authorize } from "../middleware/auth.ts";
import { createSlot, bookSlot, getPTMSlots, cancelSlot } from "../controllers/ptm.ts";

const router = Router();

router.use(protect);

router.post("/", authorize(["teacher"]), createSlot);
router.patch("/:id/book", authorize(["parent"]), bookSlot);
router.get("/", getPTMSlots);
router.patch("/:id/cancel", cancelSlot);

export default router;
