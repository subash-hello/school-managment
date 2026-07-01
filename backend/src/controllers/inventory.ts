import { type Request, type Response } from "express";
import { logActivity } from "../utils/activitieslog.ts";
import Inventory from "../models/inventory.ts";

export const addItem = async (req: Request, res: Response) => {
  try {
    const { itemName, category, totalQuantity, department, shelfLocation, condition, purchaseDate } = req.body;
    const adminId = (req as any).user._id;

    const item = await Inventory.create({
      itemName,
      category,
      totalQuantity: Number(totalQuantity),
      availableQuantity: Number(totalQuantity),
      department,
      shelfLocation,
      condition,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : undefined,
    });

    await logActivity({
      userId: adminId,
      action: `Added asset ${itemName} to inventory`,
    });

    res.status(201).json(item);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const updateItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { itemName, category, totalQuantity, availableQuantity, department, shelfLocation, condition } = req.body;
    const adminId = (req as any).user._id;

    const item = await Inventory.findById(id);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    if (itemName !== undefined) item.itemName = itemName;
    if (category !== undefined) item.category = category;
    if (totalQuantity !== undefined) item.totalQuantity = Number(totalQuantity);
    if (availableQuantity !== undefined) item.availableQuantity = Number(availableQuantity);
    if (department !== undefined) item.department = department;
    if (shelfLocation !== undefined) item.shelfLocation = shelfLocation;
    if (condition !== undefined) item.condition = condition;

    await item.save();

    await logActivity({
      userId: adminId,
      action: `Updated inventory asset ${item.itemName}`,
    });

    res.status(200).json(item);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getItems = async (req: Request, res: Response) => {
  try {
    const { category, condition } = req.query;
    let query: any = {};

    if (category) query.category = category;
    if (condition) query.condition = condition;

    const items = await Inventory.find(query).sort({ itemName: 1 });
    res.status(200).json(items);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const deleteItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const adminId = (req as any).user._id;

    const item = await Inventory.findByIdAndDelete(id);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    await logActivity({
      userId: adminId,
      action: `Deleted asset ${item.itemName} from inventory`,
    });

    res.status(200).json({ message: "Asset deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getInventoryStats = async (req: Request, res: Response) => {
  try {
    const totalItems = await Inventory.countDocuments();
    const damagedItems = await Inventory.countDocuments({ condition: "Damaged" });
    const lostItems = await Inventory.countDocuments({ condition: "Lost" });

    // Aggregate by category
    const categoriesCount = await Inventory.aggregate([
      { $group: { _id: "$category", count: { $sum: "$totalQuantity" } } }
    ]);

    res.status(200).json({
      totalItems,
      damagedItems,
      lostItems,
      categoriesCount,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
