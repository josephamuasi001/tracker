import { Schema, model } from "mongoose";

/**
 * A member's profile picture (already cropped and shrunk in the browser, ~256×256).
 * Kept in its own collection so reseeding members never deletes photos.
 */
export interface IAvatar {
  member: string; // member slug
  type: "image/jpeg" | "image/png" | "image/webp";
  data: Buffer;
  updatedAt: Date;
}

const avatarSchema = new Schema<IAvatar>(
  {
    member: { type: String, required: true, unique: true },
    type: { type: String, enum: ["image/jpeg", "image/png", "image/webp"], required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const Avatar = model<IAvatar>("Avatar", avatarSchema);
