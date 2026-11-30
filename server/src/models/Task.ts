import { Schema, model } from "mongoose";

export interface ITask {
  key: string; // e.g. "joseph-p3" (same ids as the reference)
  member: string; // member slug
  order: number;
  week: number; // phase 1–6
  text: string;
  done: boolean;
  updatedBy?: string;
}

const taskSchema = new Schema<ITask>(
  {
    key: { type: String, required: true, unique: true },
    member: { type: String, required: true, index: true },
    order: { type: Number, required: true },
    week: { type: Number, required: true, min: 1, max: 6 },
    text: { type: String, required: true },
    done: { type: Boolean, default: false },
    updatedBy: String,
  },
  { timestamps: true }
);

export const Task = model<ITask>("Task", taskSchema);
