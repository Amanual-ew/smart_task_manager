import mongoose from 'mongoose';
import { Category } from '../models/category.model';
import { Task } from '../models/task.model';
import { ApiError } from '../utils/apiError';

export interface CategoryDto {
  id: string;
  name: string;
  taskCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export async function listCategories(userId: string): Promise<CategoryDto[]> {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const categories = await Category.aggregate<{
    _id: mongoose.Types.ObjectId;
    name: string;
    taskCount: number;
    createdAt: Date;
    updatedAt: Date;
  }>([
    { $match: { userId: userObjectId } },
    { $sort: { name: 1 } },
    {
      $lookup: {
        from: 'tasks',
        let: { catId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$userId', userObjectId] },
                  { $eq: ['$categoryId', '$$catId'] },
                ],
              },
            },
          },
          { $count: 'count' },
        ],
        as: 'taskCounts',
      },
    },
    {
      $addFields: {
        taskCount: { $ifNull: [{ $arrayElemAt: ['$taskCounts.count', 0] }, 0] },
      },
    },
    {
      $project: {
        _id: 1,
        name: 1,
        taskCount: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    },
  ]);

  return categories.map((cat) => ({
    id: String(cat._id),
    name: cat.name,
    taskCount: cat.taskCount,
    createdAt: cat.createdAt,
    updatedAt: cat.updatedAt,
  }));
}

export async function createCategory(userId: string, name: string): Promise<CategoryDto> {
  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();

  const existing = await Category.findOne({ userId, normalizedName });
  if (existing) {
    throw ApiError.conflict(`Category "${trimmedName}" already exists.`);
  }

  const category = await Category.create({
    userId,
    name: trimmedName,
    normalizedName,
  });

  return {
    id: String(category._id),
    name: category.name,
    taskCount: 0,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

export async function renameCategory(
  userId: string,
  categoryId: string,
  name: string
): Promise<CategoryDto> {
  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();

  const category = await Category.findOne({ _id: categoryId, userId });
  if (!category) {
    throw ApiError.notFound('Category not found.');
  }

  const duplicate = await Category.findOne({
    userId,
    normalizedName,
    _id: { $ne: category._id },
  });
  if (duplicate) {
    throw ApiError.conflict(`Category "${trimmedName}" already exists.`);
  }

  category.name = trimmedName;
  category.normalizedName = normalizedName;
  await category.save();

  const taskCount = await Task.countDocuments({ userId, categoryId: category._id });

  return {
    id: String(category._id),
    name: category.name,
    taskCount,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

export async function deleteCategory(
  userId: string,
  categoryId: string
): Promise<{ deletedCategoryId: string; unassignedTasksCount: number }> {
  const category = await Category.findOne({ _id: categoryId, userId });
  if (!category) {
    throw ApiError.notFound('Category not found.');
  }

  // Unassign tasks before deleting category so tasks are preserved
  const updateResult = await Task.updateMany(
    { userId, categoryId: category._id },
    { $set: { categoryId: null } }
  );

  await Category.deleteOne({ _id: category._id, userId });

  return {
    deletedCategoryId: String(category._id),
    unassignedTasksCount: updateResult.modifiedCount ?? 0,
  };
}
