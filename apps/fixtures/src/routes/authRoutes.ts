import { Router, Request, Response } from "express";
import User from "../models/User";
import { requireGuest } from "../middleware/requireAuth";

const router: Router = Router();

type AuthFormData = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: "customer" | "member";
  bio: string;
};

type LoginFormData = {
  email: string;
  password: string;
};

function emptyLoginForm(): LoginFormData {
  return {
    email: "",
    password: "",
  };
}

function normalizeLoginForm(body: Request["body"]): LoginFormData {
  return {
    email: String(body.email ?? "")
      .trim()
      .toLowerCase(),
    password: String(body.password ?? ""),
  };
}

function consumeReturnTo(req: Request): string {
  const returnTo = req.session.returnTo;
  delete req.session.returnTo;

  return returnTo && returnTo.startsWith("/") ? returnTo : "/dashboard";
}

function persistSessionUser(
  req: Request,
  user: InstanceType<typeof User>,
): void {
  req.session.user = {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    slug: user.slug,
  };
}

function normalizeFormData(body: Request["body"]): AuthFormData {
  return {
    fullName: String(body.fullName ?? "").trim(),
    email: String(body.email ?? "")
      .trim()
      .toLowerCase(),
    password: String(body.password ?? ""),
    confirmPassword: String(body.confirmPassword ?? ""),
    role: body.role === "member" ? "member" : "customer",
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

  if (formData.bio && formData.bio.length < 10) {
    errors.push("Bio must be at least 10 characters long when provided.");
  }

  return errors;
}

router.get("/register", requireGuest, async (req: Request, res: Response) => {
  const adminExists = Boolean(await User.exists({ role: "admin" }));

  res.render("auth/register", {
    pageTitle: "Create Account",
    activePage: "register",
    errors: [],
    formData: normalizeFormData({}),
    adminBootstrapEnabled: !adminExists,
    redirectHint: req.session.returnTo ?? "",
  });
});

router.post("/register", requireGuest, async (req: Request, res: Response) => {
  try {
    const formData = normalizeFormData(req.body);
    const errors = validateRegistration(formData);
    const adminExists = Boolean(await User.exists({ role: "admin" }));

    if (errors.length > 0) {
      return res.status(400).render("auth/register", {
        pageTitle: "Create Account",
        activePage: "register",
        errors,
        formData,
        adminBootstrapEnabled: !adminExists,
        redirectHint: req.session.returnTo ?? "",
      });
    }

    const existingUser = await User.findOne({ email: formData.email });
    if (existingUser) {
      return res.status(400).render("auth/register", {
        pageTitle: "Create Account",
        activePage: "register",
        errors: ["An account with this email already exists."],
        formData,
        adminBootstrapEnabled: !adminExists,
        redirectHint: req.session.returnTo ?? "",
      });
    }

    const assignedRole = adminExists ? formData.role : "admin";

    const user = await User.create({
      fullName: formData.fullName,
      email: formData.email,
      password: formData.password,
      role: assignedRole,
      bio: formData.bio,
    });

    persistSessionUser(req, user);
    req.session.flash = {
      type: "success",
      message:
        assignedRole === "admin"
          ? "First account created successfully. You are now signed in as the admin."
          : "Account created successfully. Welcome to Fixtures.",
    };

    return res.redirect(consumeReturnTo(req));
  } catch (err) {
    const adminExists = Boolean(await User.exists({ role: "admin" }));

    return res.status(500).render("auth/register", {
      pageTitle: "Create Account",
      activePage: "register",
      errors: [(err as Error).message],
      formData: normalizeFormData(req.body),
      adminBootstrapEnabled: !adminExists,
      redirectHint: req.session.returnTo ?? "",
    });
  }
});

router.get("/login", requireGuest, (req: Request, res: Response) => {
  res.render("auth/login", {
    pageTitle: "Login",
    activePage: "login",
    errors: [],
    formData: emptyLoginForm(),
    redirectHint: req.session.returnTo ?? "",
  });
});

router.post("/login", requireGuest, async (req: Request, res: Response) => {
  try {
    const formData = normalizeLoginForm(req.body);

    const errors: string[] = [];
    if (!formData.email) {
      errors.push("Email is required.");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.push("Please enter a valid email address.");
    }
    if (!formData.password) {
      errors.push("Password is required.");
    }

    if (errors.length > 0) {
      return res.status(400).render("auth/login", {
        pageTitle: "Login",
        activePage: "login",
        errors,
        formData: { ...formData, password: "" },
        redirectHint: req.session.returnTo ?? "",
      });
    }

    const user = await User.findOne({ email: formData.email });
    if (!user || !(await user.comparePassword(formData.password))) {
      return res.status(400).render("auth/login", {
        pageTitle: "Login",
        activePage: "login",
        errors: ["Invalid email or password."],
        formData: { ...formData, password: "" },
        redirectHint: req.session.returnTo ?? "",
      });
    }

    persistSessionUser(req, user);
    req.session.flash = {
      type: "success",
      message: `Welcome back, ${user.fullName}.`,
    };

    return res.redirect(consumeReturnTo(req));
  } catch (err) {
    return res.status(500).render("auth/login", {
      pageTitle: "Login",
      activePage: "login",
      errors: [(err as Error).message],
      formData: {
        ...normalizeLoginForm(req.body),
        password: "",
      },
      redirectHint: req.session.returnTo ?? "",
    });
  }
});

router.post("/logout", (req: Request, res: Response) => {
  delete req.session.user;
  delete req.session.returnTo;
  req.session.flash = {
    type: "success",
    message: "You have been logged out.",
  };

  res.redirect("/auth/login");
});

export default router;
