import { unlink } from "node:fs/promises";
import path from "node:path";
import { Router, Request, Response, IRouter } from "express";
import Contact from "../models/Contact";
import Portfolio from "../models/Portfolio";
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
    const portfolioItems = await Portfolio.find().sort({ createdAt: -1 });
    const contactStatus =
      typeof req.query.contact === "string" ? req.query.contact : null;

    res.render("index", { portfolioItems, contactStatus });
  } catch (err) {
    renderError(res, 500, (err as Error).message);
  }
});

router.get("/portfolio/add", (_req: Request, res: Response) => {
  res.render("add", { item: null, error: null });
});

router.post(
  "/portfolio",
  upload.single("image"),
  async (req: Request, res: Response) => {
    try {
      const { title, subtitle, description, category, client } = req.body as {
        title: string;
        subtitle: string;
        description: string;
        category: string;
        client?: string;
      };

      if (!req.file) {
        throw new Error("Portfolio image is required");
      }

      await Portfolio.create({
        title,
        subtitle,
        description,
        category,
        client,
        image: req.file.filename,
      });

      res.redirect("/#portfolio");
    } catch (err) {
      res.status(400).render("add", {
        item: req.body,
        error: (err as Error).message,
      });
    }
  },
);

router.get("/portfolio/:id", async (req: Request, res: Response) => {
  try {
    const item = await Portfolio.findById(req.params.id);

    if (!item) {
      return renderError(res, 404, "Portfolio item not found");
    }

    res.render("detail", { item });
  } catch (err) {
    renderError(res, 500, (err as Error).message);
  }
});

router.get("/portfolio/:id/edit", async (req: Request, res: Response) => {
  try {
    const item = await Portfolio.findById(req.params.id);

    if (!item) {
      return renderError(res, 404, "Portfolio item not found");
    }

    res.render("edit", { item, error: null });
  } catch (err) {
    renderError(res, 500, (err as Error).message);
  }
});

router.put(
  "/portfolio/:id",
  upload.single("image"),
  async (req: Request, res: Response) => {
    try {
      const item = await Portfolio.findById(req.params.id);

      if (!item) {
        return renderError(res, 404, "Portfolio item not found");
      }

      const { title, subtitle, description, category, client } = req.body as {
        title: string;
        subtitle: string;
        description: string;
        category: string;
        client?: string;
      };

      const updatePayload: {
        title: string;
        subtitle: string;
        description: string;
        category: string;
        client?: string;
        image?: string;
      } = {
        title,
        subtitle,
        description,
        category,
        client,
      };

      if (req.file) {
        await removeImageIfExists(item.image);
        updatePayload.image = req.file.filename;
      }

      await Portfolio.findByIdAndUpdate(req.params.id, updatePayload, {
        runValidators: true,
      });

      res.redirect(`/portfolio/${req.params.id}`);
    } catch (err) {
      const item = await Portfolio.findById(req.params.id);
      res.status(400).render("edit", {
        item: item
          ? {
              ...item.toObject(),
              ...req.body,
            }
          : req.body,
        error: (err as Error).message,
      });
    }
  },
);

router.delete("/portfolio/:id", async (req: Request, res: Response) => {
  try {
    const item = await Portfolio.findByIdAndDelete(req.params.id);

    if (!item) {
      return renderError(res, 404, "Portfolio item not found");
    }

    await removeImageIfExists(item.image);
    res.redirect("/#portfolio");
  } catch (err) {
    renderError(res, 500, (err as Error).message);
  }
});

router.get("/about", (_req: Request, res: Response) => res.redirect("/#about"));
router.get("/services", (_req: Request, res: Response) =>
  res.redirect("/#services"),
);
router.get("/team", (_req: Request, res: Response) => res.redirect("/#team"));
router.get("/contact", (_req: Request, res: Response) =>
  res.redirect("/#contact"),
);

router.post("/contact", async (req: Request, res: Response) => {
  try {
    const { name, email, phone, message } = req.body as {
      name: string;
      email: string;
      phone?: string;
      message: string;
    };
    await Contact.create({ name, email, phone, message });
    res.redirect("/?contact=success#contact");
  } catch (err) {
    res.redirect("/?contact=error#contact");
  }
});

router.use((req: Request, res: Response) => {
  renderError(
    res,
    404,
    `The page \"${req.originalUrl}\" was not found in Agency.`,
  );
});

export default router;
