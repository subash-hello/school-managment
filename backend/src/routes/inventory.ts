import { Router } from "express";
import { protect, authorize } from "../middleware/auth.ts";
import { addItem, updateItem, getItems, deleteItem, getInventoryStats } from "../controllers/inventory.ts";

const router = Router();

router.use(protect);
router.use(authorize(["admin"]));

router.get("/stats", getInventoryStats);
router.post("/", addItem);
router.put("/:id", updateItem);
router.get("/", getItems);
router.delete("/:id", deleteItem);

export default router;
