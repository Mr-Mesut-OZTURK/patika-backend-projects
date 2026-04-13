import "dotenv/config";
import path from "path";
import express from "express";
import mongoose from "mongoose";
import methodOverride from "method-override";

import photoRoutes from "./routes/photoRoutes";

const app = express();
const PORT = process.env.PORT ?? 3000;

mongoose
  .connect(process.env.MONGO_URI as string)
  .then(() => console.log("MongoDB connected"))
  .catch((err: Error) => console.error("MongoDB connection error:", err));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "../views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "../public")));

app.use("/", photoRoutes);

app.listen(PORT, () => {
  console.log(`PCAT server running on http://localhost:${PORT}`);
});
