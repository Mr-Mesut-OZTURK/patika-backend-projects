import { Request, Response, NextFunction } from "express";
import { UserRole } from "../models/User";

function extractSafePath(value?: string | null): string | undefined {
  if (!value) {
    return undefined;
  }

  try {
    const url = new URL(value, "http://localhost");
    const path = `${url.pathname}${url.search}`;
    return path.startsWith("/") ? path : undefined;
  } catch {
    return value.startsWith("/") ? value : undefined;
  }
}

function rememberReturnTo(req: Request): void {
  const candidate =
    req.method === "GET"
      ? req.originalUrl
      : extractSafePath(req.get("referer"));

  if (candidate && !candidate.startsWith("/auth")) {
    req.session.returnTo = candidate;
  }
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.session.user) {
    next();
  } else {
    rememberReturnTo(req);
    req.session.flash = {
      type: "info",
      message: "Please log in to continue.",
    };
    res.redirect("/auth/login");
  }
}

export function requireGuest(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.session.user) {
    res.redirect("/dashboard");
    return;
  }

  next();
}

export function requireRole(roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session.user) {
      rememberReturnTo(req);
      req.session.flash = {
        type: "info",
        message: "Please log in to continue.",
      };
      res.redirect("/auth/login");
      return;
    }

    if (!roles.includes(req.session.user.role)) {
      res.status(403).render("error", {
        pageTitle: "Access Denied",
        activePage: "",
        message: "You do not have permission to access this page.",
      });
      return;
    }

    next();
  };
}
