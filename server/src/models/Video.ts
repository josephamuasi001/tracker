import { Schema, model } from "mongoose";

export type VideoStatus = 0 | 1 | 2; // 0 not started, 1 watching, 2 watched

export interface IVideo {
  key: string; // e.g. "joseph-w0"
  member: string;
  order: number;
  title: string;
  meta: string;
  url: string;
  why: string;
  search: boolean;
  status: VideoStatus;
  updatedBy?: string;
}

const videoSchema = new Schema<IVideo>(
  {
    key: { type: String, required: true, unique: true },
    member: { type: String, required: true, index: true },
    order: { type: Number, required: true },
    title: { type: String, required: true },
    meta: { type: String, required: true },
    url: { type: String, required: true },
    why: { type: String, default: "" },
    search: { type: Boolean, default: false },
    status: { type: Number, enum: [0, 1, 2], default: 0 },
    updatedBy: String,
  },
  { timestamps: true }
);

export const Video = model<IVideo>("Video", videoSchema);
