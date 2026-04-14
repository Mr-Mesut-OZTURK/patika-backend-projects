import { Schema, model, Document } from "mongoose";

export interface IContactMessage extends Document {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

const ContactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: { type: String, required: true, trim: true, minlength: 6 },
    subject: { type: String, required: true, trim: true, minlength: 3 },
    message: { type: String, required: true, trim: true, minlength: 10 },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default model<IContactMessage>("ContactMessage", ContactMessageSchema);