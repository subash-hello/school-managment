import mongoose, { Schema, Document } from "mongoose";

export interface IInventory extends Document {
  itemName: string;
  category: "Electronics" | "Furniture" | "Lab Equipment" | "Stationery" | "Sports" | "Other";
  totalQuantity: number;
  availableQuantity: number;
  department: string;
  shelfLocation?: string;
  condition: "New" | "Good" | "Damaged" | "Lost";
  purchaseDate?: Date;
  createdAt: Date;
}

const inventorySchema = new Schema(
  {
    itemName: { type: String, required: true },
    category: {
      type: String,
      enum: ["Electronics", "Furniture", "Lab Equipment", "Stationery", "Sports", "Other"],
      required: true,
    },
    totalQuantity: { type: Number, required: true, min: 0 },
    availableQuantity: { type: Number, required: true, min: 0 },
    department: { type: String, required: true },
    shelfLocation: { type: String },
    condition: {
      type: String,
      enum: ["New", "Good", "Damaged", "Lost"],
      default: "Good",
    },
    purchaseDate: { type: Date },
  },
  { timestamps: true }
);

const Inventory = mongoose.model<IInventory>("Inventory", inventorySchema);
export default Inventory;
