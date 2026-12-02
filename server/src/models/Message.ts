import { Schema, model } from "mongoose";

/** An announcement (shown in notifications and on the Team page) or a team chat message. */
export interface IMessage {
  kind: "announcement" | "chat";
  text: string;
  author: string; // member slug
  authorName: string;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    kind: { type: String, enum: ["announcement", "chat"], required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    author: { type: String, required: true },
    authorName: { type: String, required: true },
  },
  { timestamps: true }
);
messageSchema.index({ kind: 1, createdAt: -1 });

export const Message = model<IMessage>("Message", messageSchema);
