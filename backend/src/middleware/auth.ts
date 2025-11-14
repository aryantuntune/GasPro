import { Request, Response, NextFunction } from 'express';
import { AuthPrismaService } from '../services/auth-prisma.service';
import { createError } from './errorHandler';

/**
 * Authentication middleware
 * Verifies JWT tokens and sets user context
 */
export async function authenticateToken(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    console.log('🔐 Auth middleware - Token present:', !!token);

    if (!token) {
      throw createError('Access token required', 401);
    }

    const authService = new AuthPrismaService();

    // Verify the JWT token
    console.log('🔐 Verifying token...');
    const user = await authService.verifyIdTokenAndGetUser(token);
    console.log('✅ Token verified, user:', user);

    // Attach user to request object (skip createOrUpdateUser for now)
    (req as any).user = user;

    next();
  } catch (error: any) {
    console.error('❌ Authentication failed:', error.message);
    next(createError('Invalid or expired token', 401));
  }
}

/**
 * API token authentication middleware
 * Verifies JWT tokens for API requests
 */
export function authenticateApiToken(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      throw createError('API token required', 401);
    }

    const authService = new AuthPrismaService();
    
    // Verify the API token
    const decoded = authService.verifyApiToken(token);
    
    // Attach user info to request object
    (req as any).user = decoded;
    
    next();
  } catch (error) {
    console.error('API authentication failed:', error);
    next(createError('Invalid or expired API token', 401));
  }
}

/**
 * Company context middleware
 * Ensures the user has access to the requested company
 * TODO: Implement Prisma-based company access check
 */
export async function requireCompanyAccess(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const companyId = req.params['companyId'];
    const user = (req as any).user;

    if (!companyId) {
      throw createError('Company ID is required', 400);
    }

    if (!user) {
      throw createError('User authentication required', 401);
    }

    // Attach company info to request (simplified for now)
    (req as any).company = {
      id: companyId
    };
    
    next();
  } catch (error) {
    console.error('Company access check failed:', error);
    next(error);
  }
}

/**
 * Role-based authorization middleware
 * Checks if user has required permissions for the company
 * TODO: Implement Prisma-based permission check
 */
export function requirePermission(permission: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as any).user;
      const company = (req as any).company;

      if (!user || !company) {
        throw createError('Authentication and company context required', 401);
      }

      // Simplified for now - allow all authenticated users
      next();
    } catch (error) {
      console.error('Permission check failed:', error);
      next(error);
    }
  };
}

/**
 * Allows if the user is the company owner OR has the specified permission
 * TODO: Implement Prisma-based owner/permission check
 */
export function requireOwnerOrPermission(permission: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as any).user;
      const company = (req as any).company;

      if (!user || !company) {
        throw createError('Authentication and company context required', 401);
      }

      // Simplified for now - allow all authenticated users
      next();
    } catch (error) {
      console.error('Owner/permission check failed:', error);
      next(error);
    }
  };
}
