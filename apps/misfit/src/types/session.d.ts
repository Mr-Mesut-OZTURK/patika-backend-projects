import "express-session";

declare module "express-session" {
  interface SessionData {
    user?: {
      id: string;
      fullName: string;
      email: string;
      role: "admin" | "trainer" | "member";
      slug: string;
    };
  }
}