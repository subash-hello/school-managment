import { Router } from "express";
import { protect, authorize } from "../middleware/auth.ts";
import { addIncident, getIncidents, getBehaviorSummary } from "../controllers/behavior.ts";

const router = Router();

router.use(protect);

router.post("/", authorize(["teacher", "admin"]), addIncident);
router.get("/", getIncidents);
router.get("/summary/:studentId", getBehaviorSummary);

export default router;
