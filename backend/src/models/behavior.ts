import mongoose, { Schema, Document } from "mongoose";

export interface IBehavior extends Document {
  student: mongoose.Types.ObjectId;
  type: "merit" | "demerit" | "disciplinary_action";
  points: number;
  incident: string;
  actionTaken?: string;
  date: Date;
  recordedBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const behaviorSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["merit", "demerit", "disciplinary_action"],
      required: true,
    },
    points: { type: Number, default: 0 },
    incident: { type: String, required: true },
    actionTaken: { type: String },
    date: { type: Date, default: Date.now },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const Behavior = mongoose.model<IBehavior>("Behavior", behaviorSchema);
export default Behavior;
