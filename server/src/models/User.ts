import { Schema, model, type HydratedDocument } from "mongoose";

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  member: string; // Member slug this account belongs to (one account per member)
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    member: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export type UserDoc = HydratedDocument<IUser>;
export const publicUser = (u: UserDoc) => ({ id: u.id as string, name: u.name, email: u.email, member: u.member });
export const User = model<IUser>("User", userSchema);
