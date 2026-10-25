import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { clearAuthCookies, setAuthCookies } from "../../lib/cookies";
import { issueTokenPair, revokeRefreshToken, rotateRefreshToken } from "../../lib/refreshToken";
import config from "../../config";
import { AppError } from "../../utils/AppError";
import type { LoginInput, SignupInput } from "./auth.interface";
import { AuthService } from "./auth.service";

/**
 * POST /api/v1/auth/signup — public, STUDENT ONLY.
 * Mentors are seeded directly in the database (per the task spec); there is
 * deliberately no way to register a privileged account over the API.
 */
const signup = catchAsync(async (req: Request, res: Response) => {
  const user = await AuthService.signup(req.validated?.body as SignupInput);

  setAuthCookies(res, await issueTokenPair(user));

  sendResponse(res, {
    statusCode: 201,
    message: "Account created successfully.",
    data: { user },
  });
});

const login = catchAsync(async (req: Request, res: Response) => {
  const user = await AuthService.login(req.validated?.body as LoginInput);

  setAuthCookies(res, await issueTokenPair(user));

  sendResponse(res, {
    statusCode: 200,
    message: "Logged in successfully.",
    data: { user },
  });
});

/** Exchange a valid refresh token for a new access + refresh pair (rotation). */
const refresh = catchAsync(async (req: Request, res: Response) => {
  const token = req.cookies?.[config.cookie.refreshName] as string | undefined;
  if (!token) throw new AppError(401, "Session expired. Please log in again.");

  try {
    setAuthCookies(res, await rotateRefreshToken(token));
  } catch (err) {
    clearAuthCookies(res);
    throw err;
  }

  sendResponse(res, { statusCode: 200, message: "Session refreshed.", data: null });
});

const logout = catchAsync(async (req: Request, res: Response) => {
  await revokeRefreshToken(req.cookies?.[config.cookie.refreshName] as string | undefined);
  clearAuthCookies(res);

  sendResponse(res, {
    statusCode: 200,
    message: "Logged out successfully.",
    data: null,
  });
});

/** Current user, looked up fresh from the DB (role changes apply instantly). */
const me = catchAsync(async (req: Request, res: Response) => {
  const user = await AuthService.getSafeUserById(req.user!.id);

  if (!user) {
    clearAuthCookies(res);
    throw new AppError(401, "Account no longer exists.");
  }

  sendResponse(res, {
    statusCode: 200,
    message: "Current user fetched successfully.",
    data: { user },
  });
});

export const AuthController = {
  signup,
  login,
  refresh,
  logout,
  me,
};
