import { Schema, model, Document } from "mongoose";

export interface IPhoto extends Document {
  title: string;
  description?: string;
  image: string;
  createdAt: Date;
  updatedAt: Date;
}

const PhotoSchema = new Schema<IPhoto>(
  {
    title: { type: String, required: [true, "Title is required"], trim: true },
    description: { type: String, trim: true },
    image: { type: String, required: true },
  },
  { timestamps: true },
);

export default model<IPhoto>("Photo", PhotoSchema);
