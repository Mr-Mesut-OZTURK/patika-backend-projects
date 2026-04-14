import { Router, Request, Response } from "express";
import Furniture from "../models/Furniture";
import { requireRole } from "../middleware/requireAuth";

const router: Router = Router();

type FurnitureFormData = {
  title: string;
  summary: string;
  description: string;
  category: string;
  material: string;
  price: string;
  image: string;
  featured: boolean;
};

function emptyFurnitureForm(): FurnitureFormData {
  return {
    title: "",
    summary: "",
    description: "",
    category: "Bedroom",
    material: "Wood",
    price: "0",
    image: "/images/img-1.png",
    featured: false,
  };
}

function normalizeFurnitureForm(body: Request["body"]): FurnitureFormData {
  return {
    title: String(body.title ?? "").trim(),
    summary: String(body.summary ?? "").trim(),
    description: String(body.description ?? "").trim(),
    category: String(body.category ?? "").trim(),
    material: String(body.material ?? "").trim(),
    price: String(body.price ?? "0").trim(),
    image:
      String(body.image ?? "/images/img-1.png").trim() || "/images/img-1.png",
    featured: body.featured === "on",
  };
}

function validateFurnitureForm(formData: FurnitureFormData): string[] {
  const errors: string[] = [];
  const price = Number(formData.price);

  if (formData.title.length < 3) {
    errors.push("Furniture title must be at least 3 characters long.");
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

  if (formData.material.length < 3) {
    errors.push("Material must be at least 3 characters long.");
  }

  if (!Number.isFinite(price) || price < 0) {
    errors.push("Price must be zero or a positive number.");
  }

  return errors;
}

async function findFurnitureOrRenderError(req: Request, res: Response) {
  const furniture = await Furniture.findOne({ slug: req.params.slug }).populate(
    "reservations",
    "fullName email",
  );

  if (!furniture) {
    res.status(404).render("error", {
      pageTitle: "Furniture Not Found",
      activePage: "furnitures",
      message: "The furniture item you requested could not be found.",
    });
    return null;
  }

  return furniture;
}

router.get("/new", requireRole(["admin"]), (_req: Request, res: Response) => {
  res.render("furnitures/new", {
    pageTitle: "Add Furniture",
    activePage: "dashboard",
    errors: [],
    formData: emptyFurnitureForm(),
  });
});

router.post(
  "/",
  requireRole(["admin"]),
  async (req: Request, res: Response) => {
    const formData = normalizeFurnitureForm(req.body);
    const errors = validateFurnitureForm(formData);

    if (errors.length > 0) {
      return res.status(400).render("furnitures/new", {
        pageTitle: "Add Furniture",
        activePage: "dashboard",
        errors,
        formData,
      });
    }

    try {
      const furniture = await Furniture.create({
        title: formData.title,
        summary: formData.summary,
        description: formData.description,
        category: formData.category,
        material: formData.material,
        price: Number(formData.price),
        image: formData.image,
        featured: formData.featured,
      });

      return res.redirect(`/furnitures/${furniture.slug}`);
    } catch (err) {
      return res.status(500).render("furnitures/new", {
        pageTitle: "Add Furniture",
        activePage: "dashboard",
        errors: [(err as Error).message],
        formData,
      });
    }
  },
);

router.get("/:slug", async (req: Request, res: Response) => {
  try {
    const furniture = await findFurnitureOrRenderError(req, res);
    if (!furniture) {
      return;
    }

    const relatedFurnitures = await Furniture.find({
      category: furniture.category,
      _id: { $ne: furniture._id },
    })
      .sort({ createdAt: -1 })
      .limit(3);

    const isReserved = furniture.reservations.some(
      (member) => String(member._id) === req.session.user?.id,
    );

    return res.render("furnitures/show", {
      pageTitle: furniture.title,
      activePage: "furnitures",
      furniture,
      relatedFurnitures,
      isReserved,
    });
  } catch (err) {
    return res.status(500).render("error", {
      pageTitle: "Furniture",
      activePage: "furnitures",
      message: (err as Error).message,
    });
  }
});

router.get(
  "/:slug/edit",
  requireRole(["admin"]),
  async (req: Request, res: Response) => {
    try {
      const furniture = await findFurnitureOrRenderError(req, res);
      if (!furniture) {
        return;
      }

      return res.render("furnitures/edit", {
        pageTitle: "Edit Furniture",
        activePage: "dashboard",
        errors: [],
        furniture,
        formData: {
          title: furniture.title,
          summary: furniture.summary,
          description: furniture.description,
          category: furniture.category,
          material: furniture.material,
          price: String(furniture.price),
          image: furniture.image,
          featured: furniture.featured,
        },
      });
    } catch (err) {
      return res.status(500).render("error", {
        pageTitle: "Edit Furniture",
        activePage: "dashboard",
        message: (err as Error).message,
      });
    }
  },
);

router.put(
  "/:slug",
  requireRole(["admin"]),
  async (req: Request, res: Response) => {
    const formData = normalizeFurnitureForm(req.body);
    const errors = validateFurnitureForm(formData);

    if (errors.length > 0) {
      const furniture = await Furniture.findOne({ slug: req.params.slug });

      return res.status(400).render("furnitures/edit", {
        pageTitle: "Edit Furniture",
        activePage: "dashboard",
        errors,
        furniture,
        formData,
      });
    }

    try {
      const furniture = await Furniture.findOne({ slug: req.params.slug });
      if (!furniture) {
        return res.status(404).render("error", {
          pageTitle: "Furniture Not Found",
          activePage: "dashboard",
          message: "The furniture item you requested could not be found.",
        });
      }

      furniture.title = formData.title;
      furniture.summary = formData.summary;
      furniture.description = formData.description;
      furniture.category = formData.category;
      furniture.material = formData.material;
      furniture.price = Number(formData.price);
      furniture.image = formData.image;
      furniture.featured = formData.featured;
      await furniture.save();

      return res.redirect(`/furnitures/${furniture.slug}`);
    } catch (err) {
      return res.status(500).render("furnitures/edit", {
        pageTitle: "Edit Furniture",
        activePage: "dashboard",
        errors: [(err as Error).message],
        furniture: await Furniture.findOne({ slug: req.params.slug }),
        formData,
      });
    }
  },
);

router.delete(
  "/:slug",
  requireRole(["admin"]),
  async (req: Request, res: Response) => {
    try {
      const furniture = await Furniture.findOne({ slug: req.params.slug });
      if (!furniture) {
        return res.status(404).render("error", {
          pageTitle: "Furniture Not Found",
          activePage: "dashboard",
          message: "The furniture item you requested could not be found.",
        });
      }

      await furniture.deleteOne();
      return res.redirect("/dashboard");
    } catch (err) {
      return res.status(500).render("error", {
        pageTitle: "Delete Furniture",
        activePage: "dashboard",
        message: (err as Error).message,
      });
    }
  },
);

router.post(
  "/:slug/reserve",
  requireRole(["member"]),
  async (req: Request, res: Response) => {
    try {
      const furniture = await Furniture.findOneAndUpdate(
        { slug: req.params.slug },
        { $addToSet: { reservations: req.session.user?.id } },
        { new: true },
      );

      if (!furniture) {
        return res.status(404).render("error", {
          pageTitle: "Furniture Not Found",
          activePage: "furnitures",
          message: "The furniture item you requested could not be found.",
        });
      }

      return res.redirect(`/furnitures/${furniture.slug}`);
    } catch (err) {
      return res.status(500).render("error", {
        pageTitle: "Reserve Furniture",
        activePage: "furnitures",
        message: (err as Error).message,
      });
    }
  },
);

router.post(
  "/:slug/cancel",
  requireRole(["member"]),
  async (req: Request, res: Response) => {
    try {
      const furniture = await Furniture.findOneAndUpdate(
        { slug: req.params.slug },
        { $pull: { reservations: req.session.user?.id } },
        { new: true },
      );

      if (!furniture) {
        return res.status(404).render("error", {
          pageTitle: "Furniture Not Found",
          activePage: "furnitures",
          message: "The furniture item you requested could not be found.",
        });
      }

      return res.redirect(`/furnitures/${furniture.slug}`);
    } catch (err) {
      return res.status(500).render("error", {
        pageTitle: "Cancel Reservation",
        activePage: "furnitures",
        message: (err as Error).message,
      });
    }
  },
);

export default router;
