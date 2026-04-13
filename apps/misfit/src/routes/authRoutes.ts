import { Router, Request, Response } from "express";
import User from "../models/User";
import { requireGuest } from "../middleware/requireAuth";

const router: Router = Router();

type AuthFormData = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: "trainer" | "member";
  specialty: string;
  bio: string;
};

function normalizeFormData(body: Request["body"]): AuthFormData {
  return {
    fullName: String(body.fullName ?? "").trim(),
    email: String(body.email ?? "")
      .trim()
      .toLowerCase(),
    password: String(body.password ?? ""),
    confirmPassword: String(body.confirmPassword ?? ""),
    role: body.role === "trainer" ? "trainer" : "member",
    specialty: String(body.specialty ?? "").trim(),
    bio: String(body.bio ?? "").trim(),
  };
}

function validateRegistration(formData: AuthFormData): string[] {
  const errors: string[] = [];

  if (formData.fullName.length < 3) {
    errors.push("Full name must be at least 3 characters long.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    errors.push("Please enter a valid email address.");
  }

  if (formData.password.length < 6) {
    errors.push("Password must be at least 6 characters long.");
  }

  if (formData.password !== formData.confirmPassword) {
    errors.push("Password confirmation does not match.");
  }

  if (formData.role === "trainer" && formData.specialty.length < 3) {
    errors.push("Trainer registrations must include a specialty.");
  }

  if (formData.bio && formData.bio.length < 10) {
    errors.push("Bio must be at least 10 characters long when provided.");
  }

  return errors;
}

router.get("/register", requireGuest, (_req: Request, res: Response) => {
  res.render("auth/register", {
    pageTitle: "Create Account",
    activePage: "register",
    errors: [],
    formData: normalizeFormData({}),
  });
});

router.post("/register", requireGuest, async (req: Request, res: Response) => {
  try {
    const formData = normalizeFormData(req.body);
    const errors = validateRegistration(formData);

    if (errors.length > 0) {
      return res.status(400).render("auth/register", {
        pageTitle: "Create Account",
        activePage: "register",
        errors,
        formData,
      });
    }

    const existingUser = await User.findOne({ email: formData.email });
    if (existingUser) {
      return res.status(400).render("auth/register", {
        pageTitle: "Create Account",
        activePage: "register",
        errors: ["An account with this email already exists."],
        formData,
      });
    }

    const user = await User.create({
      fullName: formData.fullName,
      email: formData.email,
      password: formData.password,
      role: formData.role,
      specialty: formData.specialty,
      bio: formData.bio,
    });

    req.session.user = {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      slug: user.slug,
    };

    return res.redirect("/dashboard");
  } catch (err) {
    return res.status(500).render("auth/register", {
      pageTitle: "Create Account",
      activePage: "register",
      errors: [(err as Error).message],
      formData: normalizeFormData(req.body),
    });
  }
});

router.get("/login", requireGuest, (_req: Request, res: Response) => {
  res.render("auth/login", {
    pageTitle: "Login",
    activePage: "login",
    errors: [],
    formData: {
      email: "",
      password: "",
    },
  });
});

router.post("/login", requireGuest, async (req: Request, res: Response) => {
  try {
    const email = String(req.body.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(req.body.password ?? "");

    const errors: string[] = [];
    if (!email) {
      errors.push("Email is required.");
    }
    if (!password) {
      errors.push("Password is required.");
    }

    if (errors.length > 0) {
      return res.status(400).render("auth/login", {
        pageTitle: "Login",
        activePage: "login",
        errors,
        formData: { email, password: "" },
      });
    }

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).render("auth/login", {
        pageTitle: "Login",
        activePage: "login",
        errors: ["Invalid email or password."],
        formData: { email, password: "" },
      });
    }

    req.session.user = {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      slug: user.slug,
    };

    return res.redirect("/dashboard");
  } catch (err) {
    return res.status(500).render("auth/login", {
      pageTitle: "Login",
      activePage: "login",
      errors: [(err as Error).message],
      formData: {
        email: String(req.body.email ?? "")
          .trim()
          .toLowerCase(),
        password: "",
      },
    });
  }
});

router.post("/logout", (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

export default router;
