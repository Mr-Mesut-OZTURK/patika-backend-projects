import { Router, Request, Response } from "express";
import ContactMessage from "../models/ContactMessage";
import Furniture from "../models/Furniture";
import User from "../models/User";
import { requireAuth } from "../middleware/requireAuth";

const router: Router = Router();

router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const currentUser = await User.findById(req.session.user?.id);

    if (!currentUser) {
      req.session.destroy(() => {
        res.redirect("/auth/login");
      });
      return;
    }

    req.session.user = {
      id: String(currentUser._id),
      fullName: currentUser.fullName,
      email: currentUser.email,
      role: currentUser.role,
      slug: currentUser.slug,
    };

    const [
      reservedFurnitures,
      allFurnitures,
      recentMessages,
      totalMembers,
      totalCustomers,
      totalFurnitures,
      totalMessages,
      totalReservationsAgg,
      featuredFurnituresCount,
    ] = await Promise.all([
      currentUser.role === "member"
        ? Furniture.find({ reservations: currentUser._id }).sort({
            createdAt: -1,
          })
        : Promise.resolve([]),
      currentUser.role === "admin"
        ? Furniture.find()
            .populate("reservations", "fullName email")
            .sort({ createdAt: -1 })
        : Promise.resolve([]),
      currentUser.role === "admin"
        ? ContactMessage.find().sort({ createdAt: -1 }).limit(8)
        : Promise.resolve([]),
      User.countDocuments({ role: "member" }),
      User.countDocuments({ role: "customer" }),
      Furniture.countDocuments(),
      ContactMessage.countDocuments(),
      Furniture.aggregate([
        { $project: { reservationCount: { $size: "$reservations" } } },
        { $group: { _id: null, total: { $sum: "$reservationCount" } } },
      ]),
      Furniture.countDocuments({ featured: true }),
    ]);

    const dashboardSuggestions =
      currentUser.role === "admin"
        ? []
        : await Furniture.find(
            currentUser.role === "member"
              ? {
                  _id: {
                    $nin: reservedFurnitures.map((furniture) => furniture._id),
                  },
                }
              : {},
          )
            .sort({ featured: -1, createdAt: -1 })
            .limit(currentUser.role === "member" ? 4 : 6);

    const totalReservations = totalReservationsAgg[0]?.total ?? 0;
    const quickStats =
      currentUser.role === "admin"
        ? [
            {
              label: "Inventory",
              value: totalFurnitures,
              helper: "items in the showroom",
            },
            {
              label: "Featured",
              value: featuredFurnituresCount,
              helper: "curated pieces live now",
            },
            {
              label: "Reservations",
              value: totalReservations,
              helper: "active member reservations",
            },
            {
              label: "Messages",
              value: totalMessages,
              helper: "customer contact requests",
            },
          ]
        : currentUser.role === "member"
          ? [
              {
                label: "Reserved",
                value: reservedFurnitures.length,
                helper: "items saved to your account",
              },
              {
                label: "Catalog",
                value: totalFurnitures,
                helper: "pieces available to inspect",
              },
              {
                label: "Featured",
                value: featuredFurnituresCount,
                helper: "highlighted by the showroom",
              },
              {
                label: "Members",
                value: totalMembers,
                helper: "active reservation accounts",
              },
            ]
          : [
              {
                label: "Catalog",
                value: totalFurnitures,
                helper: "items ready to explore",
              },
              {
                label: "Featured",
                value: featuredFurnituresCount,
                helper: "curated furniture picks",
              },
              {
                label: "Members",
                value: totalMembers,
                helper: "accounts with reservation access",
              },
              {
                label: "Customers",
                value: totalCustomers,
                helper: "public showroom visitors",
              },
            ];

    const dashboardActions =
      currentUser.role === "admin"
        ? [
            {
              title: "Add a new furniture item",
              description:
                "Create a new catalog entry with summary, image, material, and pricing.",
              href: "/furnitures/new",
              label: "Add furniture",
            },
            {
              title: "Review the public catalog",
              description:
                "Open the public showroom pages and confirm customer-facing details.",
              href: "/furnitures",
              label: "Open catalog",
            },
            {
              title: "Check recent messages",
              description:
                "Jump to the latest contact messages and respond from your own workflow.",
              href: "/dashboard#messages",
              label: "View messages",
            },
          ]
        : currentUser.role === "member"
          ? [
              {
                title: "Browse the full catalog",
                description:
                  "Search categories, inspect details, and reserve more pieces from the showroom.",
                href: "/furnitures",
                label: "Browse furnitures",
              },
              {
                title: "Contact the showroom",
                description:
                  "Send a request if you want extra details before making a reservation decision.",
                href: "/contact",
                label: "Open contact form",
              },
            ]
          : [
              {
                title: "Explore the latest furniture",
                description:
                  "Move through the newest additions and open detail pages directly from the catalog.",
                href: "/furnitures",
                label: "View catalog",
              },
              {
                title: "Upgrade your access",
                description:
                  "Create a member account later if you want reservation access across the showroom.",
                href: "/auth/register",
                label: "Create another account",
              },
            ];

    res.render("dashboard", {
      pageTitle: "Dashboard",
      activePage: "dashboard",
      profile: currentUser,
      reservedFurnitures,
      allFurnitures,
      dashboardSuggestions,
      dashboardActions,
      quickStats,
      recentMessages,
      stats: {
        totalMembers,
        totalCustomers,
        totalFurnitures,
        totalMessages,
        totalReservations,
      },
    });
  } catch (err) {
    res.status(500).render("error", {
      pageTitle: "Dashboard",
      activePage: "dashboard",
      message: (err as Error).message,
    });
  }
});

export default router;
