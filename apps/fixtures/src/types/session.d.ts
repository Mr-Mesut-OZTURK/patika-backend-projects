import "express-session";

declare module "express-session" {
  interface SessionData {
    user?: {
      id: string;
      fullName: string;
      email: string;
      role: "admin" | "customer" | "member";
      slug: string;
    };
    flash?: {
      type: "success" | "error" | "info";
      message: string;
    };
    returnTo?: string;
  }
}
