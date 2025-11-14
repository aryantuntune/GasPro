import { Request, Response } from 'express';

/**
 * 404 Not Found middleware
 * This middleware handles requests to non-existent routes
 */
export function notFound(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: {
      message: `Route ${req.originalUrl} not found`,
      statusCode: 404
    }
  });
}
