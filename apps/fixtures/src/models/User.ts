import { Schema, model, Document } from "mongoose";
import bcrypt from "bcryptjs";
import { slugify } from "../utils/slugify";

export type UserRole = "admin" | "customer" | "member";

export interface IUser extends Document {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  bio?: string;
  avatar: string;
  slug: string;
  createdAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true, minlength: 3 },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: ["admin", "customer", "member"],
      default: "customer",
    },
    bio: { type: String, trim: true, default: "" },
    avatar: { type: String, trim: true, default: "/images/blog-img1.png" },
    slug: { type: String, unique: true },
  },
  { timestamps: true },
);

UserSchema.pre("validate", function () {
  if (this.isModified("fullName") || !this.slug) {
    this.slug = `${slugify(this.fullName)}-${Date.now().toString().slice(-6)}`;
  }

  if (!this.bio) {
    this.bio =
      this.role === "admin"
        ? "Managing the Fixtures inventory, member reservations, and customer communication."
        : this.role === "member"
          ? "Browsing curated furniture collections and reserving favorites with ease."
          : "Exploring modern furniture collections and showroom updates.";
  }
});

UserSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

UserSchema.methods.comparePassword = function (
  candidate: string,
): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

export default model<IUser>("User", UserSchema);
