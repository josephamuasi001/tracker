import { Schema, model } from "mongoose";

export interface IGitRecord {
  member: string;
  fe: number; // frontend commits
  be: number; // backend commits
  pro: number; // pull requests opened
  prr: number; // PRs reviewed & merged
}

const count = { type: Number, default: 0, min: 0, max: 99 };
const gitSchema = new Schema<IGitRecord>(
  { member: { type: String, required: true, unique: true }, fe: count, be: count, pro: count, prr: count },
  { timestamps: true }
);

export const GitRecord = model<IGitRecord>("GitRecord", gitSchema);
