import { Schema, model, Document } from "mongoose";

export interface IProject extends Document {
  title: string;
  description: string;
  image: string;
  category?: string;
  liveUrl?: string;
  githubUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    title: { type: String, required: [true, "Title is required"], trim: true },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    image: { type: String, required: true },
    category: { type: String, trim: true },
    liveUrl: { type: String },
    githubUrl: { type: String },
  },
  { timestamps: true },
);

export default model<IProject>("Project", ProjectSchema);
