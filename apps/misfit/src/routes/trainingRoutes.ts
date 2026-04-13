import { Router, Request, Response } from "express";
import Training from "../models/Training";
import { requireRole } from "../middleware/requireAuth";

const router: Router = Router();

type TrainingFormData = {
  title: string;
  summary: string;
  description: string;
  category: string;
  durationWeeks: string;
  level: "beginner" | "intermediate" | "advanced";
  price: string;
  image: string;
};

function emptyTrainingForm(): TrainingFormData {
  return {
    title: "",
    summary: "",
    description: "",
    category: "",
    durationWeeks: "4",
    level: "beginner",
    price: "0",
    image: "/images/service1.jpg",
  };
}

function normalizeTrainingForm(body: Request["body"]): TrainingFormData {
  return {
    title: String(body.title ?? "").trim(),
    summary: String(body.summary ?? "").trim(),
    description: String(body.description ?? "").trim(),
    category: String(body.category ?? "").trim(),
    durationWeeks: String(body.durationWeeks ?? "").trim(),
    level:
      body.level === "advanced" || body.level === "intermediate"
        ? body.level
        : "beginner",
    price: String(body.price ?? "0").trim(),
    image:
      String(body.image ?? "/images/service1.jpg").trim() ||
      "/images/service1.jpg",
  };
}

function validateTrainingForm(formData: TrainingFormData): string[] {
  const errors: string[] = [];
  const durationWeeks = Number(formData.durationWeeks);
  const price = Number(formData.price);

  if (formData.title.length < 3) {
    errors.push("Training title must be at least 3 characters long.");
  }

  if (formData.summary.length < 10) {
    errors.push("Summary must be at least 10 characters long.");
  }

  if (formData.description.length < 20) {
    errors.push("Description must be at least 20 characters long.");
  }

  if (formData.category.length < 3) {
    errors.push("Category must be at least 3 characters long.");
  }

  if (!Number.isFinite(durationWeeks) || durationWeeks < 1) {
    errors.push("Duration must be a positive number of weeks.");
  }

  if (!Number.isFinite(price) || price < 0) {
    errors.push("Price must be zero or a positive number.");
  }

  return errors;
}

async function findTrainingOrRenderError(req: Request, res: Response) {
  const training = await Training.findOne({ slug: req.params.slug })
    .populate("trainer", "fullName specialty slug email")
    .populate("members", "fullName email");

  if (!training) {
    res.status(404).render("error", {
      pageTitle: "Training Not Found",
      activePage: "",
      message: "Training could not be found.",
    });
    return null;
  }

  return training;
}

router.get(
  "/new",
  requireRole(["trainer", "admin"]),
  (_req: Request, res: Response) => {
    res.render("trainings/new", {
      pageTitle: "New Training",
      activePage: "dashboard",
      errors: [],
      formData: emptyTrainingForm(),
    });
  },
);

router.post(
  "/",
  requireRole(["trainer", "admin"]),
  async (req: Request, res: Response) => {
    const formData = normalizeTrainingForm(req.body);
    const errors = validateTrainingForm(formData);

    if (errors.length > 0) {
      return res.status(400).render("trainings/new", {
        pageTitle: "New Training",
        activePage: "dashboard",
        errors,
        formData,
      });
    }

    try {
      const training = await Training.create({
        title: formData.title,
        summary: formData.summary,
        description: formData.description,
        category: formData.category,
        durationWeeks: Number(formData.durationWeeks),
        level: formData.level,
        price: Number(formData.price),
        image: formData.image,
        trainer: req.session.user?.id,
      });

      return res.redirect(`/trainings/${training.slug}`);
    } catch (err) {
      return res.status(500).render("trainings/new", {
        pageTitle: "New Training",
        activePage: "dashboard",
        errors: [(err as Error).message],
        formData,
      });
    }
  },
);

router.get("/:slug", async (req: Request, res: Response) => {
  try {
    const training = await findTrainingOrRenderError(req, res);
    if (!training) {
      return;
    }

    const currentUserId = req.session.user?.id ?? "";
    const isOwner = String(training.trainer._id) === currentUserId;
    const isEnrolled = training.members.some(
      (member) => String(member._id) === currentUserId,
    );

    return res.render("trainings/show", {
      pageTitle: training.title,
      activePage: "trainers",
      training,
      isOwner,
      isEnrolled,
    });
  } catch (err) {
    return res.status(500).render("error", {
      pageTitle: "Training",
      activePage: "",
      message: (err as Error).message,
    });
  }
});

router.get(
  "/:slug/edit",
  requireRole(["trainer", "admin"]),
  async (req: Request, res: Response) => {
    try {
      const training = await findTrainingOrRenderError(req, res);
      if (!training) {
        return;
      }

      const isOwner =
        req.session.user?.role === "admin" ||
        String(training.trainer._id) === req.session.user?.id;

      if (!isOwner) {
        return res.status(403).render("error", {
          pageTitle: "Access Denied",
          activePage: "dashboard",
          message: "You can only edit trainings that belong to you.",
        });
      }

      return res.render("trainings/edit", {
        pageTitle: "Edit Training",
        activePage: "dashboard",
        errors: [],
        training,
        formData: {
          title: training.title,
          summary: training.summary,
          description: training.description,
          category: training.category,
          durationWeeks: String(training.durationWeeks),
          level: training.level,
          price: String(training.price),
          image: training.image,
        },
      });
    } catch (err) {
      return res.status(500).render("error", {
        pageTitle: "Edit Training",
        activePage: "dashboard",
        message: (err as Error).message,
      });
    }
  },
);

router.put(
  "/:slug",
  requireRole(["trainer", "admin"]),
  async (req: Request, res: Response) => {
    const formData = normalizeTrainingForm(req.body);
    const errors = validateTrainingForm(formData);

    if (errors.length > 0) {
      const training = await Training.findOne({ slug: req.params.slug });

      return res.status(400).render("trainings/edit", {
        pageTitle: "Edit Training",
        activePage: "dashboard",
        errors,
        training,
        formData,
      });
    }

    try {
      const training = await Training.findOne({ slug: req.params.slug });
      if (!training) {
        return res.status(404).render("error", {
          pageTitle: "Training Not Found",
          activePage: "dashboard",
          message: "Training could not be found.",
        });
      }

      const isOwner =
        req.session.user?.role === "admin" ||
        String(training.trainer) === req.session.user?.id;

      if (!isOwner) {
        return res.status(403).render("error", {
          pageTitle: "Access Denied",
          activePage: "dashboard",
          message: "You can only update trainings that belong to you.",
        });
      }

      training.title = formData.title;
      training.summary = formData.summary;
      training.description = formData.description;
      training.category = formData.category;
      training.durationWeeks = Number(formData.durationWeeks);
      training.level = formData.level;
      training.price = Number(formData.price);
      training.image = formData.image;
      await training.save();

      return res.redirect(`/trainings/${training.slug}`);
    } catch (err) {
      return res.status(500).render("trainings/edit", {
        pageTitle: "Edit Training",
        activePage: "dashboard",
        errors: [(err as Error).message],
        training: await Training.findOne({ slug: req.params.slug }),
        formData,
      });
    }
  },
);

router.delete(
  "/:slug",
  requireRole(["trainer", "admin"]),
  async (req: Request, res: Response) => {
    try {
      const training = await Training.findOne({ slug: req.params.slug });
      if (!training) {
        return res.status(404).render("error", {
          pageTitle: "Training Not Found",
          activePage: "dashboard",
          message: "Training could not be found.",
        });
      }

      const isOwner =
        req.session.user?.role === "admin" ||
        String(training.trainer) === req.session.user?.id;

      if (!isOwner) {
        return res.status(403).render("error", {
          pageTitle: "Access Denied",
          activePage: "dashboard",
          message: "You can only delete trainings that belong to you.",
        });
      }

      await training.deleteOne();
      return res.redirect("/dashboard");
    } catch (err) {
      return res.status(500).render("error", {
        pageTitle: "Delete Training",
        activePage: "dashboard",
        message: (err as Error).message,
      });
    }
  },
);

router.post(
  "/:slug/enroll",
  requireRole(["member"]),
  async (req: Request, res: Response) => {
    try {
      const training = await Training.findOne({ slug: req.params.slug });
      if (!training) {
        return res.status(404).render("error", {
          pageTitle: "Training Not Found",
          activePage: "",
          message: "Training could not be found.",
        });
      }

      const currentUserId = req.session.user?.id;
      const isEnrolled = training.members.some(
        (member) => String(member) === currentUserId,
      );

      if (!isEnrolled && currentUserId) {
        await Training.updateOne(
          { _id: training._id },
          { $addToSet: { members: currentUserId } },
        );
      }

      return res.redirect(`/trainings/${training.slug}`);
    } catch (err) {
      return res.status(500).render("error", {
        pageTitle: "Enroll",
        activePage: "",
        message: (err as Error).message,
      });
    }
  },
);

router.post(
  "/:slug/leave",
  requireRole(["member"]),
  async (req: Request, res: Response) => {
    try {
      const training = await Training.findOne({ slug: req.params.slug });
      if (!training) {
        return res.status(404).render("error", {
          pageTitle: "Training Not Found",
          activePage: "",
          message: "Training could not be found.",
        });
      }

      await Training.updateOne(
        { _id: training._id },
        { $pull: { members: req.session.user?.id } },
      );

      return res.redirect(`/trainings/${training.slug}`);
    } catch (err) {
      return res.status(500).render("error", {
        pageTitle: "Leave Training",
        activePage: "",
        message: (err as Error).message,
      });
    }
  },
);

export default router;
