import jwt, { Secret, SignOptions } from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { User } from '../types'
import prisma from '../config/prisma'
import { createError } from '../middleware/errorHandler'

/**
 * Authentication Prisma Service
 * Handles user authentication with Prisma and PostgreSQL (Legacy Schema)
 */
export class AuthPrismaService {
  private readonly jwtSecret: Secret
  private readonly jwtExpiresIn: Exclude<SignOptions['expiresIn'], undefined>

  constructor() {
    this.jwtSecret = (process.env['JWT_SECRET'] || 'fallback-secret-key') as Secret
    this.jwtExpiresIn = ((process.env['JWT_EXPIRES_IN'] || '7d') as Exclude<SignOptions['expiresIn'], undefined>)

    if (this.jwtSecret === 'fallback-secret-key') {
      console.warn('⚠️  Using fallback JWT secret. Set JWT_SECRET environment variable for production.')
    }
  }

  /**
   * Verify ID token and get user (compatibility method for Firebase migration)
   */
  async verifyIdTokenAndGetUser(idToken: string): Promise<User> {
    try {
      const decoded = jwt.verify(idToken, this.jwtSecret) as any

      const user = await prisma.sCTK_MAST_Users.findFirst({
        where: {
          UserID: decoded.userId,
          ActiveFlag: 'Y'
        }
      })

      if (!user) {
        throw createError('User not found', 404)
      }

      return {
        id: user.UserID.toString(),
        email: decoded.email || `${user.UserID}@system.local`,
        userName: user.UserName,
        companyCode: user.CompanyCode,
        branchCode: user.BranchCode,
        userId: user.UserID,
        createdAt: user.createddatetime || new Date()
      } as any
    } catch (error) {
      console.error('Token verification failed:', error)
      throw createError('Invalid token', 401)
    }
  }

  /**
   * Authenticate user with companyCode, phone/email and password
   * More efficient authentication with company code included
   * Supports phone number, email, or UserID as identifier
   */
  async authenticateUser(phoneOrEmail: string, password: string, companyCode: number, branchCode?: number): Promise<{ user: any, apiToken: string } | null> {
    try {
      console.log('🔐 Attempting login - Company:', companyCode, 'Identifier:', phoneOrEmail);

      // Clean and prepare search pattern
      let searchPattern = phoneOrEmail.toUpperCase().trim();

      // Detect email format
      if (phoneOrEmail.includes('@')) {
        // Extract username from email (e.g., "admin@gaspro.com" -> "ADMIN")
        searchPattern = phoneOrEmail.split('@')[0].toUpperCase();
        console.log('📧 Email detected, searching for UserID starting with:', searchPattern);
      } else if (/^\d+$/.test(phoneOrEmail)) {
        // Phone number detected (all digits)
        console.log('📱 Phone number detected:', phoneOrEmail);
      } else {
        // Regular username/UserID
        console.log('👤 Username/UserID detected:', searchPattern);
      }

      // Try to find user by UserID with company code (more efficient query)
      const dbUser = await prisma.sCTK_MAST_Users.findFirst({
        where: {
          CompanyCode: companyCode,
          OR: [
            { UserID: phoneOrEmail.toUpperCase() }, // Direct UserID match (exact)
            { UserID: { startsWith: searchPattern, mode: 'insensitive' } }, // UserID starts with pattern
            { UserName: { contains: searchPattern, mode: 'insensitive' } }, // Username contains pattern
            // Note: Phone/Email fields don't exist in SCTK_MAST_Users table
            // Users must login with their UserID or UserName
          ],
          AND: [
            { ActiveFlag: 'Y' },
            { LoginFlag: 'Y' },
            ...(branchCode ? [{ BranchCode: branchCode }] : [])
          ]
        }
      });

      console.log('👤 User found:', dbUser ? `${dbUser.UserID} (${dbUser.UserName})` : 'Not found');

      if (!dbUser) {
        console.log('❌ User not found or inactive');
        return null;
      }

      // Compare password with hashed password
      const isPasswordValid = await bcrypt.compare(password, dbUser.Password);

      console.log('🔑 Password valid:', isPasswordValid);

      if (!isPasswordValid) {
        console.log('❌ Invalid password');
        return null;
      }

      // Create user object for token
      const userEmail = `${dbUser.UserID}@gaspro.com`.toLowerCase();
      const userForToken = {
        id: dbUser.UserID,
        email: userEmail,
        userName: dbUser.UserName,
        companyCode: dbUser.CompanyCode,
        branchCode: dbUser.BranchCode,
        createdAt: dbUser.createddatetime || new Date()
      };

      // Generate API token
      const apiToken = this.generateApiToken(userForToken);

      console.log('✅ Authentication successful');

      return {
        user: {
          userId: dbUser.UserID,
          userName: dbUser.UserName,
          groupId: dbUser.GroupID,
          companyCode: dbUser.CompanyCode,
          branchCode: dbUser.BranchCode,
          accessLevel: dbUser.ParamAccessLevel,
          email: userEmail
        },
        apiToken
      };
    } catch (error) {
      console.error('❌ Authentication error:', error)
      return null;
    }
  }

  /**
   * Create or update user in database
   */
  async createOrUpdateUser(userData: {
    userId: string
    userName: string
    companyCode: number
    branchCode: number
    groupId?: string
    password?: string
  }): Promise<User> {
    try {
      const hashedPassword = userData.password
        ? await bcrypt.hash(userData.password, 10)
        : await bcrypt.hash('default123', 10);

      const user = await prisma.sCTK_MAST_Users.upsert({
        where: {
          CompanyCode_BranchCode_UserID: {
            CompanyCode: userData.companyCode,
            BranchCode: userData.branchCode,
            UserID: userData.userId
          }
        },
        update: {
          UserName: userData.userName,
          ActiveFlag: 'Y',
          updateddatetime: new Date()
        },
        create: {
          CompanyCode: userData.companyCode,
          BranchCode: userData.branchCode,
          UserID: userData.userId,
          GroupID: userData.groupId || 'USER',
          UserName: userData.userName,
          Password: hashedPassword,
          ParamAccessLevel: 'LIMITED',
          LoginFlag: 'Y',
          ActiveFlag: 'Y',
          KeyboardType: 1,
          createdid: 'SYSTEM',
          createddatetime: new Date()
        }
      });

      return {
        id: user.UserID,
        email: `${user.UserID}@gaspro.com`.toLowerCase(),
        userName: user.UserName,
        createdAt: user.createddatetime || new Date()
      };
    } catch (error) {
      console.error('User creation/update failed:', error)
      throw createError('Failed to create/update user', 500)
    }
  }

  /**
   * Get user by ID from database
   */
  async getUserById(userId: string, companyCode: number, branchCode: number): Promise<User> {
    try {
      const user = await prisma.sCTK_MAST_Users.findUnique({
        where: {
          CompanyCode_BranchCode_UserID: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            UserID: userId
          }
        }
      });

      if (!user || user.ActiveFlag !== 'Y') {
        throw createError('User not found', 404)
      }

      return {
        id: user.UserID,
        email: `${user.UserID}@gaspro.com`.toLowerCase(),
        userName: user.UserName,
        createdAt: user.createddatetime || new Date()
      };
    } catch (error) {
      console.error('Get user failed:', error)
      throw createError('Failed to get user', 500)
    }
  }

  /**
   * Generate a JWT token for API authentication
   */
  generateApiToken(user: any): string {
    const payload = {
      userId: user.id || user.userId,
      email: user.email,
      userName: user.userName,
      companyCode: user.companyCode,
      branchCode: user.branchCode
    }

    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn,
      issuer: 'tally-clone-api',
      audience: 'tally-clone-client'
    })
  }

  /**
   * Verify JWT token
   */
  verifyApiToken(token: string): { userId: string; email: string; userName: string; companyCode: number; branchCode: number } {
    try {
      const decoded = jwt.verify(token, this.jwtSecret, {
        issuer: 'tally-clone-api',
        audience: 'tally-clone-client'
      }) as any

      return {
        userId: decoded.userId,
        email: decoded.email,
        userName: decoded.userName,
        companyCode: decoded.companyCode,
        branchCode: decoded.branchCode
      }
    } catch (error) {
      console.error('Token verification failed:', error)
      throw createError('Invalid or expired token', 401)
    }
  }

  /**
   * Get user by email/userId
   */
  async getUserByEmail(emailOrUserId: string): Promise<User | null> {
    try {
      const user = await prisma.sCTK_MAST_Users.findFirst({
        where: {
          OR: [
            { UserID: emailOrUserId },
            { UserName: { contains: emailOrUserId, mode: 'insensitive' } }
          ],
          ActiveFlag: 'Y'
        }
      });

      if (!user) {
        return null
      }

      return {
        id: user.UserID,
        email: `${user.UserID}@gaspro.com`.toLowerCase(),
        userName: user.UserName,
        createdAt: user.createddatetime || new Date()
      };
    } catch (error) {
      console.error('Get user by email failed:', error)
      throw createError('Failed to get user', 500)
    }
  }

  /**
   * Update user password
   */
  async updateUserPassword(userId: string, newPassword: string, companyCode: number, branchCode: number): Promise<void> {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await prisma.sCTK_MAST_Users.update({
        where: {
          CompanyCode_BranchCode_UserID: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            UserID: userId
          }
        },
        data: {
          Password: hashedPassword,
          updateddatetime: new Date()
        }
      });
    } catch (error) {
      console.error('Password update failed:', error)
      throw createError('Failed to update password', 500)
    }
  }

  /**
   * Deactivate user account
   */
  async deactivateUser(userId: string, companyCode: number, branchCode: number): Promise<void> {
    try {
      await prisma.sCTK_MAST_Users.update({
        where: {
          CompanyCode_BranchCode_UserID: {
            CompanyCode: companyCode,
            BranchCode: branchCode,
            UserID: userId
          }
        },
        data: {
          ActiveFlag: 'N',
          LoginFlag: 'N',
          updateddatetime: new Date()
        }
      });
    } catch (error) {
      console.error('User deactivation failed:', error)
      throw createError('Failed to deactivate user', 500)
    }
  }

  /**
   * Get user permissions/roles
   */
  async getUserPermissions(userId: string, companyCode: number): Promise<string[]> {
    try {
      const userMenus = await prisma.sCTK_MAST_Menu_User.findMany({
        where: {
          CompanyCode: companyCode,
          UserID: userId
        }
      });

      return userMenus.map(menu => menu.MenuID);
    } catch (error) {
      console.error('Get user permissions failed:', error)
      return []
    }
  }

  /**
   * Check if user has permission for a specific action
   */
  async hasPermission(userId: string, companyCode: number, permission: string): Promise<boolean> {
    try {
      const permissions = await this.getUserPermissions(userId, companyCode)
      return permissions.includes(permission)
    } catch (error) {
      console.error('Permission check failed:', error)
      return false
    }
  }
}
