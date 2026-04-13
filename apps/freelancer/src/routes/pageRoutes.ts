import { unlink } from "node:fs/promises";
import path from "node:path";
import { Router, Request, Response, IRouter } from "express";
import Project from "../models/Project";
import ContactMessage from "../models/ContactMessage";
import upload from "../middleware/upload";

const router: IRouter = Router();

const uploadPath = path.join(__dirname, "../../public/uploads");

const renderError = (res: Response, status: number, message: string) => {
  return res.status(status).render("error", { message });
};

const removeImageIfExists = async (image?: string) => {
  if (!image) return;

  await unlink(path.join(uploadPath, image)).catch(() => undefined);
};

router.get("/", async (req: Request, res: Response) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    const contactStatus =
      typeof req.query.contact === "string" ? req.query.contact : null;
    res.render("index", { projects, contactStatus });
  } catch (err) {
    renderError(res, 500, (err as Error).message);
  }
});

router.get("/projects/add", (_req: Request, res: Response) => {
  res.render("add", { project: null, error: null });
});

router.post(
  "/projects",
  upload.single("image"),
  async (req: Request, res: Response) => {
    try {
      const { title, category, description, liveUrl, githubUrl } = req.body as {
        title: string;
        category?: string;
        description: string;
        liveUrl?: string;
        githubUrl?: string;
      };

      if (!req.file) {
        throw new Error("Project image is required");
      }

      await Project.create({
        title,
        category,
        description,
        liveUrl,
        githubUrl,
        image: req.file.filename,
      });

      res.redirect("/#portfolio");
    } catch (err) {
      res.status(400).render("add", {
        project: req.body,
        error: (err as Error).message,
      });
    }
  },
);

router.get("/projects/:id", async (req: Request, res: Response) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return renderError(res, 404, "Project not found");
    }

    res.render("detail", { project });
  } catch (err) {
    renderError(res, 500, (err as Error).message);
  }
});

router.get("/projects/:id/edit", async (req: Request, res: Response) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return renderError(res, 404, "Project not found");
    }

    res.render("edit", { project, error: null });
  } catch (err) {
    renderError(res, 500, (err as Error).message);
  }
});

router.put(
  "/projects/:id",
  upload.single("image"),
  async (req: Request, res: Response) => {
    try {
      const project = await Project.findById(req.params.id);

      if (!project) {
        return renderError(res, 404, "Project not found");
      }

      const { title, category, description, liveUrl, githubUrl } = req.body as {
        title: string;
        category?: string;
        description: string;
        liveUrl?: string;
        githubUrl?: string;
      };

      const updatePayload: {
        title: string;
        category?: string;
        description: string;
        liveUrl?: string;
        githubUrl?: string;
        image?: string;
      } = {
        title,
        category,
        description,
        liveUrl,
        githubUrl,
      };

      if (req.file) {
        await removeImageIfExists(project.image);
        updatePayload.image = req.file.filename;
      }

      await Project.findByIdAndUpdate(req.params.id, updatePayload, {
        runValidators: true,
      });

      res.redirect(`/projects/${req.params.id}`);
    } catch (err) {
      const project = await Project.findById(req.params.id);
      res.status(400).render("edit", {
        project: project
          ? {
              ...project.toObject(),
              ...req.body,
            }
          : req.body,
        error: (err as Error).message,
      });
    }
  },
);

router.delete("/projects/:id", async (req: Request, res: Response) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);

    if (!project) {
      return renderError(res, 404, "Project not found");
    }

    await removeImageIfExists(project.image);
    res.redirect("/#portfolio");
  } catch (err) {
    renderError(res, 500, (err as Error).message);
  }
});

router.get("/about", (_req: Request, res: Response) => res.redirect("/#about"));

router.get("/contact", (_req: Request, res: Response) =>
  res.redirect("/#contact"),
);

router.get("/portfolio", (_req: Request, res: Response) =>
  res.redirect("/#portfolio"),
);

router.post("/contact", async (req: Request, res: Response) => {
  try {
    const { name, email, phone, message } = req.body as {
      name: string;
      email: string;
      phone?: string;
      message: string;
    };
    await ContactMessage.create({ name, email, phone, message });
    res.redirect("/?contact=success#contact");
  } catch (err) {
    res.redirect("/?contact=error#contact");
  }
});

router.use((req: Request, res: Response) => {
  renderError(
    res,
    404,
    `The page \"${req.originalUrl}\" was not found in Freelancer.`,
  );
});

export default router;
