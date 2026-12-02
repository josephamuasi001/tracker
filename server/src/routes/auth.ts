import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { HttpError, validate } from "../lib/http";
import { requireAuth, signToken } from "../middleware/auth";
import { Member, User, publicUser } from "../models";

const r = Router();

const registerBody = z.object({
  name: z.string().trim().min(2, "must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("must be a valid email")),
  password: z.string().min(8, "must be at least 8 characters").max(200),
  member: z.string().trim().min(1, "is required"),
  studentId: z.string().trim().regex(/^\d{8}$/, "must be your 8-digit student ID"),
});
const loginBody = z.object({
  email: z.string().trim().toLowerCase().min(1, "is required"), // email address or 8-digit student ID
  password: z.string().min(1, "is required"),
});

r.post("/register", async (req, res) => {
  const body = validate(registerBody, req.body);
  const member = await Member.findOne({ slug: body.member }).lean();
  if (!member) throw new HttpError(400, "Pick a member from the list.");
  // Accounts are ID-specific: you can only claim the member whose student ID you know.
  if (member.sid !== body.studentId) throw new HttpError(400, `That student ID doesn't match ${member.name}. Pick your own name and enter your own student ID.`);
  if (await User.exists({ member: body.member })) throw new HttpError(409, "That member already has an account. Log in instead.");
  if (await User.exists({ email: body.email })) throw new HttpError(409, "That email is already registered. Log in instead.");
  const user = await User.create({
    name: body.name, email: body.email, member: body.member,
    passwordHash: await bcrypt.hash(body.password, 10),
  });
  res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
});

r.post("/login", async (req, res) => {
  const body = validate(loginBody, req.body);
  // Log in with your email or your student ID.
  let user = null;
  if (/^\d{8}$/.test(body.email)) {
    const member = await Member.findOne({ sid: body.email }).select("slug").lean();
    user = member ? await User.findOne({ member: member.slug }) : null;
  } else {
    user = await User.findOne({ email: body.email });
  }
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new HttpError(401, "Wrong email, student ID or password.");
  }
  res.json({ token: signToken(user.id), user: publicUser(user) });
});

r.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user!) });
});

export default r;
