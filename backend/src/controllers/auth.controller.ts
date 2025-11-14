import { Request, Response, NextFunction } from 'express';
import { AuthPrismaService } from '../services/auth-prisma.service';
import { createError } from '../middleware/errorHandler';

/**
 * Authentication Controller
 * Handles user authentication endpoints
 */
export class AuthController {
  private authService = new AuthPrismaService();

  /**
   * Login with company code, phone/email and password
   * POST /api/v1/auth/login
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Validate request body
      const { companyCode, phoneOrEmail, password, username, email } = req.body;

      // Support multiple input field names for backward compatibility
      const userIdentifier = phoneOrEmail || username || email;
      const company = companyCode ? parseInt(companyCode) : undefined;

      if (!userIdentifier || !password) {
        throw createError('Phone number/Email and password are required', 400);
      }

      if (!company) {
        throw createError('Company code is required', 400);
      }

      // Authenticate user with company code
      const result = await this.authService.authenticateUser(userIdentifier, password, company);

      if (!result) {
        throw createError('Invalid company code, phone/email or password', 401);
      }

      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current user profile
   * GET /api/v1/auth/profile
   */
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      
      res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.userId,
            email: user.email,
            userName: user.userName
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Refresh API token
   * POST /api/v1/auth/refresh
   */
  async refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      
      // Generate new API token
      const apiToken = this.authService.generateApiToken({
        id: user.userId,
        email: user.email,
        userName: user.userName,
        createdAt: new Date()
      });

      res.status(200).json({
        success: true,
        data: {
          apiToken
        }
      });
    } catch (error) {
      next(error);
    }
  }
}
