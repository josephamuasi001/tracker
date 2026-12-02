import { Schema, model } from "mongoose";

export type VideoStatus = 0 | 1 | 2; // 0 not started, 1 watching, 2 watched (earned: 90% really watched)

export interface IVideo {
  key: string; // e.g. "joseph-w0"
  member: string;
  order: number;
  title: string;
  meta: string;
  url: string; // the original link (a video, or a YouTube search for the topic)
  why: string;
  search: boolean; // true = a topic; the owner picks a specific video for it
  status: VideoStatus;
  updatedBy?: string;

  /* ---- in-hub watching ---- */
  youtubeId: string | null; // the video that plays in the hub
  pickedTitle?: string; // YouTube's title, for a video the owner picked for a search topic
  expectedSec?: number; // known length (from the course list), used to check reported lengths
  durationSec: number; // length reported by the YouTube player
  segments: [number, number][]; // parts of the video really watched, in seconds (merged)
  watchedSec: number; // total of `segments`
  lastPosition: number; // where to resume
  lastBeatAt?: Date; // server time of the last accepted progress report (rate limit)
  completedAt?: Date;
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
    youtubeId: { type: String, default: null },
    pickedTitle: String,
    expectedSec: Number,
    durationSec: { type: Number, default: 0 },
    segments: { type: [[Number]], default: [] },
    watchedSec: { type: Number, default: 0 },
    lastPosition: { type: Number, default: 0 },
    lastBeatAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

export const Video = model<IVideo>("Video", videoSchema);
