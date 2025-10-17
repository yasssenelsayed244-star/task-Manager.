const express = require("express");
const { User, Task } = require("../config/database");
const { protect } = require("../middleware/auth");
const {
  validateUserId,
  validatePagination,
  handleValidationErrors,
} = require("../middleware/validation");
const { NotFoundError } = require("../middleware/errorHandler");

const router = express.Router();

// All user routes require authentication
router.use(protect);

// Get all users (for admin or team features)
router.get("/", validatePagination, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const offset = (page - 1) * limit;

    // Build where clause for search
    const where = { is_active: true };
    if (search) {
      const { Op } = require("sequelize");
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows: users } = await User.findAndCountAll({
      where,
      attributes: ["id", "name", "email", "avatar", "created_at"],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["created_at", "DESC"]],
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      message: "تم جلب المستخدمين بنجاح",
      data: {
        users,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCount: count,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
          limit: parseInt(limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get user by ID with their tasks
router.get("/:id", validateUserId, async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: ["id", "name", "email", "avatar", "created_at"],
      include: [
        {
          model: Task,
          as: "tasks",
          attributes: [
            "id",
            "title",
            "status",
            "priority",
            "due_date",
            "created_at",
          ],
          limit: 10,
          order: [["created_at", "DESC"]],
        },
      ],
    });

    if (!user || !user.is_active) {
      throw new NotFoundError("المستخدم غير موجود");
    }

    // Get user task statistics
    const taskStats = await Task.findAll({
      where: { user_id: id },
      attributes: [
        "status",
        [Task.sequelize.fn("COUNT", Task.sequelize.col("id")), "count"],
      ],
      group: ["status"],
      raw: true,
    });

    res.json({
      success: true,
      message: "تم جلب بيانات المستخدم بنجاح",
      data: {
        user: {
          ...user.toJSON(),
          taskStats,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get user's public profile (limited info)
router.get("/:id/profile", validateUserId, async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: ["id", "name", "avatar", "created_at"],
    });

    if (!user || !user.is_active) {
      throw new NotFoundError("المستخدم غير موجود");
    }

    // Get public task statistics
    const totalTasks = await Task.count({ where: { user_id: id } });
    const completedTasks = await Task.count({
      where: { user_id: id, status: "completed" },
    });

    res.json({
      success: true,
      message: "تم جلب الملف الشخصي العام بنجاح",
      data: {
        user: {
          ...user.toJSON(),
          publicStats: {
            totalTasks,
            completedTasks,
            completionRate:
              totalTasks > 0
                ? Math.round((completedTasks / totalTasks) * 100)
                : 0,
          },
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// Search users
router.get("/search/:query", async (req, res, next) => {
  try {
    const { query } = req.params;
    const { limit = 10 } = req.query;

    const { Op } = require("sequelize");

    const users = await User.findAll({
      where: {
        is_active: true,
        [Op.or]: [
          { name: { [Op.like]: `%${query}%` } },
          { email: { [Op.like]: `%${query}%` } },
        ],
      },
      attributes: ["id", "name", "email", "avatar"],
      limit: parseInt(limit),
      order: [["name", "ASC"]],
    });

    res.json({
      success: true,
      message: "تم البحث عن المستخدمين بنجاح",
      data: {
        users,
        count: users.length,
        query,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
