import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export type AuthUser = {
  userId: number;
  role: string;
};

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "请先登录" });
    return;
  }

  const token = header.slice(7);

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser;
    res.locals.user = user;
    next();
  } catch {
    res.status(401).json({ error: "登录已过期,请重新登录" });
  }
}
