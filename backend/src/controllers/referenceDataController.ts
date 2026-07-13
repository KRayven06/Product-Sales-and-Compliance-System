import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ReferenceDataService } from '../services/referenceDataService';

export const getDomains = asyncHandler(async (req: Request, res: Response) => {
  const domains = await ReferenceDataService.getDomains();
  res.json({ success: true, data: domains });
});

export const getRegions = asyncHandler(async (req: Request, res: Response) => {
  const regions = await ReferenceDataService.getRegions();
  res.json({ success: true, data: regions });
});

export const getAuthorities = asyncHandler(async (req: Request, res: Response) => {
  const authorities = await ReferenceDataService.getAuthorities();
  res.json({ success: true, data: authorities });
});

export const getDocumentTypes = asyncHandler(async (req: Request, res: Response) => {
  const documentTypes = await ReferenceDataService.getDocumentTypes();
  res.json({ success: true, data: documentTypes });
});

export const getBootstrapData = asyncHandler(async (req: Request, res: Response) => {
  const [domains, regions, documentTypes] = await Promise.all([
    ReferenceDataService.getDomains(),
    ReferenceDataService.getRegions(),
    ReferenceDataService.getDocumentTypes()
  ]);

  res.json({
    success: true,
    data: {
      domains,
      regions,
      documentTypes
    }
  });
});
