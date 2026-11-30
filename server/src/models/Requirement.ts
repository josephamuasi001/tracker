import { Schema, model } from "mongoose";

export interface IRequirement {
  key: string; // e.g. "req-crud"
  order: number;
  text: string;
  done: boolean;
  updatedBy?: string;
}

const reqSchema = new Schema<IRequirement>(
  {
    key: { type: String, required: true, unique: true },
    order: { type: Number, required: true },
    text: { type: String, required: true },
    done: { type: Boolean, default: false },
    updatedBy: String,
  },
  { timestamps: true }
);

export const Requirement = model<IRequirement>("Requirement", reqSchema);
