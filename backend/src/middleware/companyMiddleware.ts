// SPDX-License-Identifier: AGPL-3.0-only

import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/database';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { Company } from '../entities/Company';

export const requireCompanyAccess = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const companyId = req.params.companyId || req.body.company_id;

    if (!companyId) {
      res.status(400).json({ error: 'Company ID is required' });
      return;
    }

    const companyRepo = AppDataSource.getRepository(Company);
    const company = await companyRepo.findOne({
      where: { id: companyId },
      withDeleted: false,
    });

    if (!company) {
      res.status(404).json({ error: 'Company not found or has been deleted' });
      return;
    }

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const companyUser = await companyUserRepo.findOne({
      where: {
        company_id: companyId,
        user_id: req.userId,
      },
    });

    if (!companyUser) {
      res.status(403).json({ error: 'Access denied. You are not a member of this company.' });
      return;
    }

    (req as any).companyRole = companyUser.role;
    (req as any).companyId = companyId;

    next();
  } catch (error) {
    console.error('Company access middleware error:', error);
    res.status(500).json({ error: 'Failed to verify company access' });
  }
};

export const requireCompanyRole = (allowedRoles: CompanyRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const userRole = (req as any).companyRole as CompanyRole;

    if (!userRole) {
      res.status(401).json({ error: 'Company role not found. Use requireCompanyAccess middleware first.' });
      return;
    }

    if (!allowedRoles.includes(userRole)) {
      res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${userRole}`,
      });
      return;
    }

    next();
  };
};

export const requireCompanyAdmin = requireCompanyRole([CompanyRole.OWNER, CompanyRole.ADMIN]);
export const requireCompanyOwner = requireCompanyRole([CompanyRole.OWNER]);
