import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import path from "path";
import methodOverride from "method-override";
import pageRoutes from "./routes/pageRoutes";

const app = express();
const PORT = process.env.PORT ?? 3001;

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

app.use("/", pageRoutes);

const server = app.listen(PORT, () => {
  console.log(`Agency server running on http://localhost:${PORT}`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the existing process or free the port before starting Agency again.`,
    );
    process.exit(1);
  }

  console.error("Agency server error:", err);
  process.exit(1);
});
