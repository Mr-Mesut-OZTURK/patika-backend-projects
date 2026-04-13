import { Schema, model, Document, Types } from "mongoose";
import { slugify } from "../utils/slugify";

export interface ITraining extends Document {
  title: string;
  summary: string;
  description: string;
  category: string;
  durationWeeks: number;
  level: "beginner" | "intermediate" | "advanced";
  price: number;
  image: string;
  trainer: Types.ObjectId;
  members: Types.ObjectId[];
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

const TrainingSchema = new Schema<ITraining>(
  {
    title: { type: String, required: true, trim: true, minlength: 3 },
    summary: { type: String, required: true, trim: true, minlength: 10 },
    description: { type: String, required: true, trim: true, minlength: 20 },
    category: { type: String, required: true, trim: true },
    durationWeeks: { type: Number, required: true, min: 1 },
    level: {
      type: String,
      required: true,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    price: { type: Number, required: true, min: 0, default: 0 },
    image: { type: String, trim: true, default: "/images/service1.jpg" },
    trainer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: [{ type: Schema.Types.ObjectId, ref: "User" }],
    slug: { type: String, unique: true },
  },
  { timestamps: true },
);

TrainingSchema.pre("validate", function () {
  if (this.isModified("title") || !this.slug) {
    this.slug = `${slugify(this.title)}-${Date.now().toString().slice(-6)}`;
  }
});

export default model<ITraining>("Training", TrainingSchema);