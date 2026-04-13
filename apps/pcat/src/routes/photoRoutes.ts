import { Router, Request, Response, IRouter } from "express";
import Photo from "../models/Photo";
import upload from "../middleware/upload";

const router: IRouter = Router();

// GET / - List all photos
router.get("/", async (_req: Request, res: Response) => {
  try {
    const photos = await Photo.find().sort({ createdAt: -1 });
    res.render("index", { photos });
  } catch (err) {
    res.status(500).render("error", { message: (err as Error).message });
  }
});

// GET /photos/add
router.get("/photos/add", (_req: Request, res: Response) => {
  res.render("add");
});

// POST /photos - Upload new photo
router.post(
  "/photos",
  upload.single("image"),
  async (req: Request, res: Response) => {
    try {
      const { title, description } = req.body as {
        title: string;
        description?: string;
      };
      await Photo.create({ title, description, image: req.file!.filename });
      res.redirect("/");
    } catch (err) {
      res.status(400).render("error", { message: (err as Error).message });
    }
  },
);

// GET /photos/:id
router.get("/photos/:id", async (req: Request, res: Response) => {
  try {
    const photo = await Photo.findById(req.params.id);
    if (!photo)
      return res.status(404).render("error", { message: "Photo not found" });
    res.render("detail", { photo });
  } catch (err) {
    res.status(500).render("error", { message: (err as Error).message });
  }
});

// GET /photos/:id/edit
router.get("/photos/:id/edit", async (req: Request, res: Response) => {
  try {
    const photo = await Photo.findById(req.params.id);
    if (!photo)
      return res.status(404).render("error", { message: "Photo not found" });
    res.render("edit", { photo });
  } catch (err) {
    res.status(500).render("error", { message: (err as Error).message });
  }
});

// PUT /photos/:id
router.put("/photos/:id", async (req: Request, res: Response) => {
  try {
    const { title, description } = req.body as {
      title: string;
      description?: string;
    };
    await Photo.findByIdAndUpdate(req.params.id, { title, description });
    res.redirect(`/photos/${req.params.id}`);
  } catch (err) {
    res.status(400).render("error", { message: (err as Error).message });
  }
});

// DELETE /photos/:id
router.delete("/photos/:id", async (req: Request, res: Response) => {
  try {
    await Photo.findByIdAndDelete(req.params.id);
    res.redirect("/");
  } catch (err) {
    res.status(500).render("error", { message: (err as Error).message });
  }
});

// GET /about
router.get("/about", (_req: Request, res: Response) => {
  res.render("about");
});

// GET /contact
router.get("/contact", (_req: Request, res: Response) => {
  res.render("contact", { success: false, error: null });
});

// POST /contact
router.post("/contact", (_req: Request, res: Response) => {
  // Contact form submissions are not persisted — just acknowledge
  res.render("contact", { success: true, error: null });
});

export default router;
