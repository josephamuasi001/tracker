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
});
const loginBody = z.object({
  email: z.string().trim().toLowerCase().min(1, "is required"),
  password: z.string().min(1, "is required"),
});

r.post("/register", async (req, res) => {
  const body = validate(registerBody, req.body);
  if (!(await Member.exists({ slug: body.member }))) throw new HttpError(400, "Pick a member from the list.");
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
  const user = await User.findOne({ email: body.email });
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new HttpError(401, "Wrong email or password.");
  }
  res.json({ token: signToken(user.id), user: publicUser(user) });
});

r.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user!) });
});

export default r;
