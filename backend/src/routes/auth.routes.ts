import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticateApiToken } from '../middleware/auth';

const router = Router();
const authController = new AuthController();

// Public routes (no authentication required)
router.post('/login', authController.login.bind(authController));

// Protected routes (require API token)
router.get('/profile', authenticateApiToken, authController.getProfile.bind(authController));
router.post('/refresh', authenticateApiToken, authController.refreshToken.bind(authController));

export default router;
