import { Schema, model } from "mongoose";

/**
 * Key/value settings. Keys used:
 *  currentWeek (number 0–12, 0 = not set), phases (PH), milestones (MILES),
 *  modelsTable (MODELS), gitTargets (GT)
 */
export interface ISetting {
  key: string;
  value: unknown;
}

const settingSchema = new Schema<ISetting>(
  { key: { type: String, required: true, unique: true }, value: { type: Schema.Types.Mixed, required: true } },
  { timestamps: true }
);

export const Setting = model<ISetting>("Setting", settingSchema);
