import mongoose, { Document, Schema } from "mongoose";

// --- ROOM MODEL ---
export interface IRoom extends Document {
  roomNumber: string;
  building: string;
  floor: number;
  type: "single" | "double" | "dormitory";
  capacity: number;
  occupants: mongoose.Types.ObjectId[];
  monthlyRent: number;
  amenities: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roomSchema = new Schema<IRoom>(
  {
    roomNumber: { type: String, required: true, unique: true },
    building: { type: String, required: true },
    floor: { type: Number, required: true },
    type: {
      type: String,
      enum: ["single", "double", "dormitory"],
      required: true,
      default: "double",
    },
    capacity: { type: Number, required: true },
    occupants: [{ type: Schema.Types.ObjectId, ref: "User" }],
    monthlyRent: { type: Number, required: true, default: 0 },
    amenities: [{ type: String }],
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

export const Room = mongoose.model<IRoom>("Room", roomSchema);

// --- ALLOCATION MODEL ---
export interface IHostelAllocation extends Document {
  student: mongoose.Types.ObjectId;
  room: mongoose.Types.ObjectId;
  checkInDate: Date;
  checkOutDate?: Date | null;
  status: "active" | "checked_out" | "transferred";
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const hostelAllocationSchema = new Schema<IHostelAllocation>(
  {
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    room: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    checkInDate: { type: Date, required: true, default: Date.now },
    checkOutDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ["active", "checked_out", "transferred"],
      required: true,
      default: "active",
    },
    remarks: { type: String },
  },
  { timestamps: true }
);

export const HostelAllocation = mongoose.model<IHostelAllocation>("HostelAllocation", hostelAllocationSchema);
