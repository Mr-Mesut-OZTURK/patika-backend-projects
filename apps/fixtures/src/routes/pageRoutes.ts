import { Router, Request, Response } from "express";
import ContactMessage from "../models/ContactMessage";
import Furniture from "../models/Furniture";
import User from "../models/User";

const router: Router = Router();

const showroomCategories = [
  "Bedroom",
  "Office",
  "Bathroom",
  "Living Room",
  "Dining",
  "Decor",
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
      featuredFurnitures,
      trendingFurnitures,
      furnitureCount,
      memberCount,
    ] = await Promise.all([
      Furniture.find({ featured: true }).sort({ createdAt: -1 }).limit(3),
      Furniture.find().sort({ createdAt: -1 }).limit(9),
      Furniture.countDocuments(),
      User.countDocuments({ role: "member" }),
    ]);

    res.render("pages/home", {
      pageTitle: "Home",
      activePage: "home",
      featuredFurnitures,
      trendingFurnitures,
      categories: showroomCategories,
      stats: {
        furnitureCount,
        categoryCount: showroomCategories.length,
        memberCount,
      },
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
    const [furnitureCount, memberCount, customerCount] = await Promise.all([
      Furniture.countDocuments(),
      User.countDocuments({ role: "member" }),
      User.countDocuments({ role: "customer" }),
    ]);

    res.render("pages/about", {
      pageTitle: "About",
      activePage: "about",
      stats: {
        furnitureCount,
        memberCount,
        customerCount,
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

router.get("/furnitures", async (req: Request, res: Response) => {
  try {
    const searchQuery = String(req.query.q ?? "").trim();
    const selectedCategory = String(req.query.category ?? "").trim();

    const filter: Record<string, unknown> = {};

    if (selectedCategory) {
      filter.category = selectedCategory;
    }

    if (searchQuery) {
      filter.$or = [
        { title: { $regex: searchQuery, $options: "i" } },
        { summary: { $regex: searchQuery, $options: "i" } },
        { description: { $regex: searchQuery, $options: "i" } },
        { material: { $regex: searchQuery, $options: "i" } },
      ];
    }

    const furnitures = await Furniture.find(filter).sort({
      category: 1,
      createdAt: -1,
    });
    const categorySource = selectedCategory
      ? [selectedCategory]
      : searchQuery
        ? Array.from(new Set(furnitures.map((furniture) => furniture.category)))
        : showroomCategories;

    const groupedFurnitures = categorySource
      .map((category) => ({
        category,
        items: furnitures.filter(
          (furniture) => furniture.category === category,
        ),
      }))
      .filter(
        (group) =>
          group.items.length > 0 || (!selectedCategory && !searchQuery),
      );

    res.render("pages/furnitures/index", {
      pageTitle: "Furnitures",
      activePage: "furnitures",
      furnitures,
      groupedFurnitures,
      categories: showroomCategories,
      selectedCategory,
      searchQuery,
    });
  } catch (err) {
    res.status(500).render("error", {
      pageTitle: "Furnitures",
      activePage: "furnitures",
      message: (err as Error).message,
    });
  }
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
