const express = require("express");
const {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getTaskStats,
  getOverdueTasks,
} = require("../controllers/taskController");
const { protect } = require("../middleware/auth");
const {
  validateCreateTask,
  validateUpdateTask,
  validateTaskId,
  validatePagination,
} = require("../middleware/validation");

const router = express.Router();

// All task routes require authentication
router.use(protect);

// Task statistics and special endpoints
router.get("/stats", getTaskStats);
router.get("/overdue", getOverdueTasks);

// CRUD operations
router
  .route("/")
  .get(validatePagination, getAllTasks)
  .post(validateCreateTask, createTask);

router
  .route("/:id")
  .get(validateTaskId, getTaskById)
  .put(validateTaskId, validateUpdateTask, updateTask)
  .delete(validateTaskId, deleteTask);

// Additional task endpoints

// Get tasks by status
router.get("/status/:status", validatePagination, async (req, res, next) => {
  try {
    const { status } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const userId = req.user.id;

    // Validate status
    const validStatuses = ["pending", "in_progress", "completed", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "حالة المهمة غير صالحة",
      });
    }

    const offset = (page - 1) * limit;
    const { Task, User } = require("../config/database");

    const { count, rows: tasks } = await Task.findAndCountAll({
      where: {
        user_id: userId,
        status,
      },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["created_at", "DESC"]],
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      message: `تم جلب المهام بحالة ${status} بنجاح`,
      data: {
        tasks,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCount: count,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
          limit: parseInt(limit),
        },
        filter: { status },
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get tasks by priority
router.get(
  "/priority/:priority",
  validatePagination,
  async (req, res, next) => {
    try {
      const { priority } = req.params;
      const { page = 1, limit = 10 } = req.query;
      const userId = req.user.id;

      // Validate priority
      const validPriorities = ["low", "medium", "high", "urgent"];
      if (!validPriorities.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "أولوية المهمة غير صالحة",
        });
      }

      const offset = (page - 1) * limit;
      const { Task, User } = require("../config/database");

      const { count, rows: tasks } = await Task.findAndCountAll({
        where: {
          user_id: userId,
          priority,
        },
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "name", "email"],
          },
        ],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [["created_at", "DESC"]],
      });

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        message: `تم جلب المهام بأولوية ${priority} بنجاح`,
        data: {
          tasks,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalCount: count,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
            limit: parseInt(limit),
          },
          filter: { priority },
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// Bulk operations
router.post("/bulk/delete", async (req, res, next) => {
  try {
    const { taskIds } = req.body;
    const userId = req.user.id;

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "يجب تحديد معرفات المهام",
      });
    }

    const { Task } = require("../config/database");

    const deletedCount = await Task.destroy({
      where: {
        id: taskIds,
        user_id: userId,
      },
    });

    res.json({
      success: true,
      message: `تم حذف ${deletedCount} مهمة بنجاح`,
      data: { deletedCount },
    });
  } catch (error) {
    next(error);
  }
});

router.put("/bulk/update-status", async (req, res, next) => {
  try {
    const { taskIds, status } = req.body;
    const userId = req.user.id;

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "يجب تحديد معرفات المهام",
      });
    }

    const validStatuses = ["pending", "in_progress", "completed", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "حالة المهمة غير صالحة",
      });
    }

    const { Task } = require("../config/database");

    const [updatedCount] = await Task.update(
      {
        status,
        completed_at: status === "completed" ? new Date() : null,
      },
      {
        where: {
          id: taskIds,
          user_id: userId,
        },
      }
    );

    res.json({
      success: true,
      message: `تم تحديث حالة ${updatedCount} مهمة بنجاح`,
      data: { updatedCount, newStatus: status },
    });
  } catch (error) {
    next(error);
  }
});

// Search tasks
router.get("/search/:query", validatePagination, async (req, res, next) => {
  try {
    const { query } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const userId = req.user.id;

    const offset = (page - 1) * limit;
    const { Task, User } = require("../config/database");
    const { Op } = require("sequelize");

    const { count, rows: tasks } = await Task.findAndCountAll({
      where: {
        user_id: userId,
        [Op.or]: [
          { title: { [Op.like]: `%${query}%` } },
          { description: { [Op.like]: `%${query}%` } },
        ],
      },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["created_at", "DESC"]],
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      message: "تم البحث في المهام بنجاح",
      data: {
        tasks,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCount: count,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
          limit: parseInt(limit),
        },
        searchQuery: query,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
