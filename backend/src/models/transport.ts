import mongoose, { Document, Schema } from "mongoose";

// --- VEHICLE MODEL ---
export interface IVehicle extends Document {
  vehicleNumber: string;
  type: "bus" | "van" | "car";
  capacity: number;
  driverName: string;
  driverPhone: string;
  driverLicense?: string;
  insuranceExpiry?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const vehicleSchema = new Schema<IVehicle>(
  {
    vehicleNumber: { type: String, required: true, unique: true },
    type: {
      type: String,
      enum: ["bus", "van", "car"],
      required: true,
      default: "bus",
    },
    capacity: { type: Number, required: true },
    driverName: { type: String, required: true },
    driverPhone: { type: String, required: true },
    driverLicense: { type: String },
    insuranceExpiry: { type: Date },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

export const Vehicle = mongoose.model<IVehicle>("Vehicle", vehicleSchema);

// --- ROUTE MODEL ---
export interface IStop {
  name: string;
  pickupTime: string;
  dropTime: string;
  order: number;
}

export interface ITransportRoute extends Document {
  name: string;
  vehicle?: mongoose.Types.ObjectId;
  stops: IStop[];
  students: mongoose.Types.ObjectId[];
  monthlyFee: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const stopSchema = new Schema<IStop>({
  name: { type: String, required: true },
  pickupTime: { type: String, required: true },
  dropTime: { type: String, required: true },
  order: { type: Number, required: true },
});

const transportRouteSchema = new Schema<ITransportRoute>(
  {
    name: { type: String, required: true },
    vehicle: { type: Schema.Types.ObjectId, ref: "Vehicle" },
    stops: [stopSchema],
    students: [{ type: Schema.Types.ObjectId, ref: "User" }],
    monthlyFee: { type: Number, required: true, default: 0 },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

export const TransportRoute = mongoose.model<ITransportRoute>("TransportRoute", transportRouteSchema);
