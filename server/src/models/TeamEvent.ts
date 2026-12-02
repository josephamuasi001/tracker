import { Schema, model } from "mongoose";

/** An upcoming team event (meeting, deadline…) shown in the hub's notifications. */
export interface ITeamEvent {
  title: string;
  details: string;
  startsAt: Date;
  durationMinutes: number;
  kind: "meeting" | "deadline" | "other";
  online: boolean; // true = held in the hub's meeting room
  room: string; // meeting room id, used when online
  createdBy: string; // member slug, or "seed"
}

const eventSchema = new Schema<ITeamEvent>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    details: { type: String, default: "", trim: true, maxlength: 1000 },
    startsAt: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, default: 60, min: 0, max: 24 * 60 },
    kind: { type: String, enum: ["meeting", "deadline", "other"], default: "meeting" },
    online: { type: Boolean, default: true },
    room: { type: String, default: "team" },
    createdBy: { type: String, required: true },
  },
  { timestamps: true, collection: "events" }
);

export const TeamEvent = model<ITeamEvent>("TeamEvent", eventSchema);
