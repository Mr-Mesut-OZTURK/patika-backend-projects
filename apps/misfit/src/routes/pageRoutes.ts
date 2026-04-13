import { Router, Request, Response } from "express";
import ContactMessage from "../models/ContactMessage";
import Training from "../models/Training";
import User from "../models/User";

const router: Router = Router();

const galleryImages = [
  "/images/gallery1.jpg",
  "/images/gallery2.jpg",
  "/images/gallery3.jpg",
  "/images/gallery4.jpg",
  "/images/gallery5.jpg",
  "/images/gallery6.jpg",
];

function emptyContactForm() {
  return {
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  };
}

function normalizeContactForm(body: Request["body"]) {
  return {
    name: String(body.name ?? "").trim(),
    email: String(body.email ?? "")
      .trim()
      .toLowerCase(),
    phone: String(body.phone ?? "").trim(),
    subject: String(body.subject ?? "").trim(),
    message: String(body.message ?? "").trim(),
  };
}

function validateContactForm(
  formData: ReturnType<typeof normalizeContactForm>,
) {
  const errors: string[] = [];

  if (formData.name.length < 2) {
    errors.push("Name must be at least 2 characters long.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    errors.push("Please enter a valid email address.");
  }

  if (formData.phone.length < 6) {
    errors.push("Phone number must be at least 6 characters long.");
  }

  if (formData.subject.length < 3) {
    errors.push("Subject must be at least 3 characters long.");
  }

  if (formData.message.length < 10) {
    errors.push("Message must be at least 10 characters long.");
  }

  return errors;
}

router.get("/", async (_req: Request, res: Response) => {
  try {
    const [
      featuredTrainings,
      trainers,
      trainingCount,
      trainerCount,
      memberCount,
    ] = await Promise.all([
      Training.find()
        .populate("trainer", "fullName specialty slug avatar")
        .sort({ createdAt: -1 })
        .limit(3),
      User.find({ role: "trainer" }).sort({ createdAt: -1 }).limit(3),
      Training.countDocuments(),
      User.countDocuments({ role: "trainer" }),
      User.countDocuments({ role: "member" }),
    ]);

    res.render("pages/home", {
      pageTitle: "Home",
      activePage: "home",
      featuredTrainings,
      trainers,
      stats: {
        trainingCount,
        trainerCount,
        memberCount,
      },
      galleryImages,
    });
  } catch (err) {
    res.status(500).render("error", {
      pageTitle: "Home",
      activePage: "home",
      message: (err as Error).message,
    });
  }
});

router.get("/about", async (_req: Request, res: Response) => {
  try {
    const [trainingCount, trainerCount, memberCount] = await Promise.all([
      Training.countDocuments(),
      User.countDocuments({ role: "trainer" }),
      User.countDocuments({ role: "member" }),
    ]);

    res.render("pages/about", {
      pageTitle: "About",
      activePage: "about",
      stats: {
        trainingCount,
        trainerCount,
        memberCount,
      },
    });
  } catch (err) {
    res.status(500).render("error", {
      pageTitle: "About",
      activePage: "about",
      message: (err as Error).message,
    });
  }
});

router.get("/trainers", async (_req: Request, res: Response) => {
  try {
    const [trainers, trainings] = await Promise.all([
      User.find({ role: "trainer" }).sort({ createdAt: -1 }),
      Training.find().select("trainer members"),
    ]);

    const trainingCounts: Record<string, number> = {};
    const memberCounts: Record<string, number> = {};

    trainings.forEach((training) => {
      const trainerId = String(training.trainer);
      trainingCounts[trainerId] = (trainingCounts[trainerId] ?? 0) + 1;
      memberCounts[trainerId] =
        (memberCounts[trainerId] ?? 0) + training.members.length;
    });

    res.render("pages/trainers/index", {
      pageTitle: "Trainers",
      activePage: "trainers",
      trainers,
      trainingCounts,
      memberCounts,
    });
  } catch (err) {
    res.status(500).render("error", {
      pageTitle: "Trainers",
      activePage: "trainers",
      message: (err as Error).message,
    });
  }
});

router.get("/trainers/:slug", async (req: Request, res: Response) => {
  try {
    const trainer = await User.findOne({
      slug: req.params.slug,
      role: "trainer",
    });
    if (!trainer) {
      return res.status(404).render("error", {
        pageTitle: "Trainer Not Found",
        activePage: "trainers",
        message: "Trainer profile could not be found.",
      });
    }

    const trainings = await Training.find({ trainer: trainer._id })
      .populate("members", "fullName email")
      .sort({ createdAt: -1 });

    return res.render("pages/trainers/show", {
      pageTitle: trainer.fullName,
      activePage: "trainers",
      trainer,
      trainings,
    });
  } catch (err) {
    return res.status(500).render("error", {
      pageTitle: "Trainer",
      activePage: "trainers",
      message: (err as Error).message,
    });
  }
});

router.get("/gallery", (_req: Request, res: Response) => {
  res.render("pages/gallery", {
    pageTitle: "Gallery",
    activePage: "gallery",
    galleryImages,
  });
});

router.get("/contact", (_req: Request, res: Response) => {
  res.render("pages/contact", {
    pageTitle: "Contact",
    activePage: "contact",
    errors: [],
    success: "",
    formData: emptyContactForm(),
  });
});

router.post("/contact", async (req: Request, res: Response) => {
  const formData = normalizeContactForm(req.body);
  const errors = validateContactForm(formData);

  if (errors.length > 0) {
    return res.status(400).render("pages/contact", {
      pageTitle: "Contact",
      activePage: "contact",
      errors,
      success: "",
      formData,
    });
  }

  try {
    await ContactMessage.create(formData);

    return res.render("pages/contact", {
      pageTitle: "Contact",
      activePage: "contact",
      errors: [],
      success: "Your message has been sent successfully.",
      formData: emptyContactForm(),
    });
  } catch (err) {
    return res.status(500).render("pages/contact", {
      pageTitle: "Contact",
      activePage: "contact",
      errors: [(err as Error).message],
      success: "",
      formData,
    });
  }
});

export default router;
