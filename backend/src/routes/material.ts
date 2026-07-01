import express from "express";
import {
  createMaterial,
  getMaterials,
  getMaterialById,
  updateMaterial,
  deleteMaterial,
} from "../controllers/material.ts";
import { protect, authorize } from "../middleware/auth.ts";

const materialRouter = express.Router();

materialRouter.post(
  "/",
  protect,
  authorize(["teacher", "admin"]),
  createMaterial
);

materialRouter.get("/", protect, getMaterials);

materialRouter.get("/:id", protect, getMaterialById);

materialRouter.put(
  "/:id",
  protect,
  authorize(["teacher", "admin"]),
  updateMaterial
);

materialRouter.delete(
  "/:id",
  protect,
  authorize(["teacher", "admin"]),
  deleteMaterial
);

export default materialRouter;
