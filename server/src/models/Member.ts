import { Schema, model } from "mongoose";

export interface IMember {
  slug: string;
  order: number;
  name: string;
  initials: string;
  sid: string;
  role: string;
  lead: boolean;
  feature: string;
  models: string[];
  branches: string[];
  tasks: string[]; // the "Your feature" bullet list
  github?: string; // GitHub username, used to credit commits and PRs
}

const memberSchema = new Schema<IMember>({
  slug: { type: String, required: true, unique: true },
  order: { type: Number, required: true },
  name: { type: String, required: true },
  initials: { type: String, required: true },
  sid: { type: String, required: true },
  role: { type: String, required: true },
  lead: { type: Boolean, default: false },
  feature: { type: String, required: true },
  models: [String],
  branches: [String],
  tasks: [String],
  github: String,
});

export const Member = model<IMember>("Member", memberSchema);
