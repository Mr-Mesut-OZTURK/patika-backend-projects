import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import methodOverride from "method-override";
import session from "express-session";
import path from "path";
import authRoutes from "./routes/authRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import furnitureRoutes from "./routes/furnitureRoutes";
import pageRoutes from "./routes/pageRoutes";

const app = express();
const PORT = process.env.PORT ?? 3004;
const MONGO_URI = process.env.MONGO_URI ?? "mongodb://localhost:27017/fixtures";

if (!process.env.MONGO_URI) {
  console.warn(
    `MONGO_URI is not set. Falling back to ${MONGO_URI} for local development.`,
  );
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "../views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "../public")));
app.use(
  session({
    secret: process.env.SESSION_SECRET ?? "fixtures-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24,
    },
  }),
);

app.use((req, res, next) => {
  const flash = req.session.flash;

  if (flash) {
    delete req.session.flash;
  }

  res.locals.currentUser = req.session.user ?? null;
  res.locals.currentYear = new Date().getFullYear();
  res.locals.flashSuccess = flash?.type === "success" ? flash.message : "";
  res.locals.flashError = flash?.type === "error" ? flash.message : "";
  res.locals.flashInfo = flash?.type === "info" ? flash.message : "";
  next();
});

app.use("/auth", authRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/furnitures", furnitureRoutes);
app.use("/", pageRoutes);

app.use((_req, res) => {
  res.status(404).render("error", {
    pageTitle: "Page Not Found",
    activePage: "",
    message: "The page you requested could not be found.",
  });
});

let server: ReturnType<typeof app.listen> | null = null;

function handleServerError(err: NodeJS.ErrnoException) {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the existing process or free the port before starting Fixtures again.`,
    );
    process.exit(1);
  }

  console.error("Fixtures server error:", err);
  process.exit(1);
}

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected");

    server = app.listen(PORT, () => {
      console.log(`Fixtures server running on http://localhost:${PORT}`);
    });

    server.on("error", handleServerError);
  } catch (err) {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  }
}

async function shutdown(signal: string) {
  console.log(`${signal} received. Shutting down gracefully...`);

  if (!server) {
    await mongoose.connection.close();
    process.exit(0);
    return;
  }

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

void start();
