import { Router } from "express";
import { protect, authorize } from "../middleware/auth.ts";
import { addVisitor, checkoutVisitor, getVisitors, getVisitorStats } from "../controllers/visitor.ts";

const router = Router();

router.use(protect);
router.use(authorize(["admin"])); // Visitors are security-only

router.get("/stats", getVisitorStats);
router.post("/", addVisitor);
router.patch("/:id/checkout", checkoutVisitor);
router.get("/", getVisitors);

export default router;
