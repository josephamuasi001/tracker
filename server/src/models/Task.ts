import { Schema, model } from "mongoose";

export interface ITask {
  key: string; // e.g. "joseph-p3" (same ids as the reference)
  member: string; // member slug
  order: number;
  week: number; // phase 1–6
  text: string;
  done: boolean;
  updatedBy?: string;
  /** Short code members write in a PR ("Done: JA-7KQ") so GitHub can tick the task. */
  code?: string;
  /** code: ticked by a merged PR with its code · auto: GitHub works it out (PRs, reviews, Git email) · other: no GitHub trace (meetings, Figma, presenting). */
  kind?: "code" | "auto" | "other";
  /** Who ticked it last: GitHub or the member by hand. */
  source?: "github" | "manual";
  /** The PR or commit on GitHub that ticked it. Once set, GitHub never ticks this task again (so a member can untick it). */
  evidence?: { repo: string; number?: number; url: string; title: string; at?: Date };
  /** Step-by-step guide: { steps: string[], doneWhen: string, tip?: string } */
  guide?: { steps: string[]; doneWhen: string; tip?: string };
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
    code: { type: String, index: true },
    kind: { type: String, enum: ["code", "auto", "other"], default: "code" },
    source: { type: String, enum: ["github", "manual"] },
    evidence: { type: { repo: String, number: Number, url: String, title: String, at: Date, _id: false }, default: undefined },
    guide: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Task = model<ITask>("Task", taskSchema);
