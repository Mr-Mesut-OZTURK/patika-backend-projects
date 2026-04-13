import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import path from "path";
import methodOverride from "method-override";
import pageRoutes from "./routes/pageRoutes";

const app = express();
const PORT = process.env.PORT ?? 3002;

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
  console.log(`Freelancer server running on http://localhost:${PORT}`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the existing process or free the port before starting Freelancer again.`,
    );
    process.exit(1);
  }

  console.error("Freelancer server error:", err);
  process.exit(1);
});

async function shutdown(signal: string) {
  console.log(`${signal} received. Shutting down gracefully...`);

  server.close(async () => {
    try {
      await mongoose.connection.close();
      console.log("MongoDB connection closed");
      process.exit(0);
    } catch (error) {
      console.error("Error while closing MongoDB connection:", error);
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
