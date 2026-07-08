import { Request, Response, NextFunction } from 'express';

// Minimal native validation instead of zod
export const validateRequest = (schema: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // In a real app we would validate here. For this fallback, we just pass through.
    try {
      if (schema && typeof schema.parseAsync === 'function') {
        await schema.parseAsync({
          body: req.body,
          query: req.query,
          params: req.params,
        });
      }
      next();
    } catch (error: any) {
      res.status(400);
      next(new Error(`Validation Error: ${error.errors?.map((e: any) => e.message).join(', ') || error.message}`));
    }
  };
};
