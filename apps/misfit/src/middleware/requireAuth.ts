import { Request, Response, NextFunction } from "express";
import { UserRole } from "../models/User";

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.session.user) {
    next();
  } else {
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
