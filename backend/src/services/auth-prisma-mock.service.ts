import jwt, { Secret, SignOptions } from 'jsonwebtoken'
import { User } from '../types'
import { createError } from '../middleware/errorHandler'

/**
 * Mock Authentication Service (Temporary - until PostgreSQL is properly set up)
 * This service allows the server to start without a database connection
 */
export class AuthPrismaService {
  private readonly jwtSecret: Secret
  private readonly jwtExpiresIn: Exclude<SignOptions['expiresIn'], undefined>

  // Mock user database
  private mockUsers: Map<string, any> = new Map([
    ['admin@example.com', {
      id: '1',
      email: 'admin@example.com',
      userName: 'Admin User',
      password: 'admin123', // In production, this would be hashed
      createdAt: new Date()
    }],
    ['user@example.com', {
      id: '2',
      email: 'user@example.com',
      userName: 'Test User',
      password: 'user123',
      createdAt: new Date()
    }]
  ])

  constructor() {
    this.jwtSecret = (process.env['JWT_SECRET'] || 'fallback-secret-key') as Secret
    this.jwtExpiresIn = ((process.env['JWT_EXPIRES_IN'] || '7d') as Exclude<SignOptions['expiresIn'], undefined>)
    
    if (this.jwtSecret === 'fallback-secret-key') {
      console.warn('⚠️  Using fallback JWT secret. Set JWT_SECRET environment variable for production.')
    }
    console.warn('⚠️  Using MOCK Authentication Service - Database not connected')
  }

  /**
   * Verify ID token and get user
   */
  async verifyIdTokenAndGetUser(idToken: string): Promise<User> {
    try {
      // For testing: accept email as token
      const user = this.mockUsers.get(idToken)
      
      if (!user) {
        // Try to decode as JWT
        try {
          const decoded = jwt.verify(idToken, this.jwtSecret) as any
          const foundUser = this.mockUsers.get(decoded.email)
          if (foundUser) {
            return {
              id: foundUser.id,
              email: foundUser.email,
              userName: foundUser.userName,
              createdAt: foundUser.createdAt
            }
          }
        } catch (e) {
          // Token decode failed
        }
        throw createError('User not found', 404)
      }

      return {
        id: user.id,
        email: user.email,
        userName: user.userName,
        createdAt: user.createdAt
      }
    } catch (error) {
      console.error('Token verification failed:', error)
      throw createError('Invalid token', 401)
    }
  }

  /**
   * Authenticate user with email and password
   */
  async authenticateUser(email: string, password: string): Promise<User> {
    try {
      const user = this.mockUsers.get(email)

      if (!user || user.password !== password) {
        throw createError('Invalid credentials', 401)
      }

      return {
        id: user.id,
        email: user.email,
        userName: user.userName,
        createdAt: user.createdAt
      }
    } catch (error) {
      console.error('Authentication failed:', error)
      throw createError('Authentication failed', 401)
    }
  }

  /**
   * Create or update user in database
   */
  async createOrUpdateUser(userData: {
    email: string
    userName?: string
    id?: string
  }): Promise<User> {
    const existing = this.mockUsers.get(userData.email)
    
    if (existing) {
      // Update existing
      existing.userName = userData.userName || existing.userName
      this.mockUsers.set(userData.email, existing)
      return {
        id: existing.id,
        email: existing.email,
        userName: existing.userName,
        createdAt: existing.createdAt
      }
    }

    // Create new
    const newUser = {
      id: userData.id || String(this.mockUsers.size + 1),
      email: userData.email,
      userName: userData.userName || userData.email.split('@')[0],
      password: 'changeme',
      createdAt: new Date()
    }
    
    this.mockUsers.set(userData.email, newUser)
    
    return {
      id: newUser.id,
      email: newUser.email,
      userName: newUser.userName,
      createdAt: newUser.createdAt
    }
  }

  /**
   * Generate API token for user
   */
  generateApiToken(user: User | { id: string; email: string; userName?: string }): string {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        userName: user.userName || user.email
      },
      this.jwtSecret,
      { expiresIn: this.jwtExpiresIn }
    )
  }

  /**
   * Verify API token
   */
  verifyApiToken(token: string): { userId: string; email: string; userName: string } {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as {
        userId: string
        email: string
        userName: string
      }
      return decoded
    } catch (error) {
      console.error('API token verification failed:', error)
      throw createError('Invalid or expired API token', 401)
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User> {
    for (const user of this.mockUsers.values()) {
      if (user.id === userId) {
        return {
          id: user.id,
          email: user.email,
          userName: user.userName,
          createdAt: user.createdAt
        }
      }
    }
    throw createError('User not found', 404)
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<User | null> {
    const user = this.mockUsers.get(email)
    if (!user) return null
    
    return {
      id: user.id,
      email: user.email,
      userName: user.userName,
      createdAt: user.createdAt
    }
  }

  /**
   * Update user password
   */
  async updateUserPassword(userId: string, newPassword: string): Promise<void> {
    for (const [email, user] of this.mockUsers.entries()) {
      if (user.id === userId) {
        user.password = newPassword
        this.mockUsers.set(email, user)
        return
      }
    }
    throw createError('User not found', 404)
  }

  /**
   * Deactivate user
   */
  async deactivateUser(userId: string): Promise<void> {
    for (const [email, user] of this.mockUsers.entries()) {
      if (user.id === userId) {
        this.mockUsers.delete(email)
        return
      }
    }
    throw createError('User not found', 404)
  }

  /**
   * Get user permissions
   */
  async getUserPermissions(userId: string, companyId: string): Promise<string[]> {
    // Mock permissions - return all permissions for admin, limited for others
    const user = await this.getUserById(userId)
    if (user.email === 'admin@example.com') {
      return ['*'] // All permissions
    }
    return ['read:transactions', 'write:transactions', 'read:reports']
  }

  /**
   * Check if user has permission
   */
  async hasPermission(userId: string, companyId: string, permission: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId, companyId)
    return permissions.includes('*') || permissions.includes(permission)
  }
}





