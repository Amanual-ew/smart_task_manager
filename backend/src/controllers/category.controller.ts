import { Request, Response } from 'express';
import * as categoryService from '../services/category.service';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getCategories = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const categories = await categoryService.listCategories(req.user.id);
  sendSuccess(res, 200, 'Categories retrieved successfully.', { categories });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const category = await categoryService.createCategory(req.user.id, req.body.name);
  sendSuccess(res, 201, 'Category created successfully.', { category });
});

export const renameCategory = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const category = await categoryService.renameCategory(
    req.user.id,
    req.params.id,
    req.body.name
  );
  sendSuccess(res, 200, 'Category updated successfully.', { category });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const result = await categoryService.deleteCategory(req.user.id, req.params.id);
  sendSuccess(
    res,
    200,
    'Category deleted and any associated tasks were unassigned.',
    result
  );
});
