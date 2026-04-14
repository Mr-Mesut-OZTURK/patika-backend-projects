import { Schema, model, Document, Types } from "mongoose";
import { slugify } from "../utils/slugify";

export interface IFurniture extends Document {
  title: string;
  summary: string;
  description: string;
  category: string;
  material: string;
  price: number;
  image: string;
  featured: boolean;
  reservations: Types.ObjectId[];
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

const FurnitureSchema = new Schema<IFurniture>(
  {
    title: { type: String, required: true, trim: true, minlength: 3 },
    summary: { type: String, required: true, trim: true, minlength: 10 },
    description: { type: String, required: true, trim: true, minlength: 20 },
    category: { type: String, required: true, trim: true },
    material: { type: String, required: true, trim: true, minlength: 3 },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, trim: true, default: "/images/img-1.png" },
    featured: { type: Boolean, default: false },
    reservations: [{ type: Schema.Types.ObjectId, ref: "User" }],
    slug: { type: String, unique: true },
  },
  { timestamps: true },
);

FurnitureSchema.pre("validate", function () {
  if (this.isModified("title") || !this.slug) {
    this.slug = `${slugify(this.title)}-${Date.now().toString().slice(-6)}`;
  }
});

export default model<IFurniture>("Furniture", FurnitureSchema);
