import { Schema, model, Document } from "mongoose";

export interface IPortfolio extends Document {
  title: string;
  subtitle: string;
  description: string;
  category: string;
  client?: string;
  image: string;
  createdAt: Date;
  updatedAt: Date;
}

const PortfolioSchema = new Schema<IPortfolio>(
  {
    title: { type: String, required: [true, "Title is required"], trim: true },
    subtitle: {
      type: String,
      required: [true, "Subtitle is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    client: { type: String, trim: true },
    image: { type: String, required: true },
  },
  { timestamps: true },
);

export default model<IPortfolio>("Portfolio", PortfolioSchema);
