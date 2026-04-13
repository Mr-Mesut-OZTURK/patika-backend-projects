import { Router, Request, Response } from "express";
import ContactMessage from "../models/ContactMessage";
import Training from "../models/Training";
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

    const [
      trainerTrainings,
      memberTrainings,
      recentMessages,
      totalMembers,
      totalTrainings,
      totalTrainers,
      totalMessages,
    ] = await Promise.all([
      currentUser.role === "trainer"
        ? Training.find({ trainer: currentUser._id })
            .populate("members", "fullName email")
            .sort({ createdAt: -1 })
        : Promise.resolve([]),
      currentUser.role === "member"
        ? Training.find({ members: currentUser._id })
            .populate("trainer", "fullName specialty slug")
            .sort({ createdAt: -1 })
        : Promise.resolve([]),
      currentUser.role === "admin"
        ? ContactMessage.find().sort({ createdAt: -1 }).limit(10)
        : Promise.resolve([]),
      User.countDocuments({ role: "member" }),
      Training.countDocuments(),
      User.countDocuments({ role: "trainer" }),
      currentUser.role === "admin"
        ? ContactMessage.countDocuments()
        : Promise.resolve(0),
    ]);

    const allTrainings =
      currentUser.role === "admin"
        ? await Training.find()
            .populate("trainer", "fullName specialty slug")
            .populate("members", "fullName email")
            .sort({ createdAt: -1 })
        : [];

    res.render("dashboard", {
      pageTitle: "Dashboard",
      activePage: "dashboard",
      profile: currentUser,
      trainerTrainings,
      memberTrainings,
      recentMessages,
      allTrainings,
      stats: {
        totalMembers,
        totalTrainings,
        totalTrainers,
        totalMessages,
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
