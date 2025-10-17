const { Task, User } = require("../config/database");
const { NotFoundError } = require("../middleware/errorHandler");
const { Op } = require("sequelize");

// Get all tasks for authenticated user
const getAllTasks = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      search,
      sort = "created_at",
      order = "DESC",
    } = req.query;

    // Calculate pagination
    const offset = (page - 1) * limit;

    // Build where clause
    const where = { user_id: userId };

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    // Get tasks with pagination
    const { count, rows: tasks } = await Task.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sort, order.toUpperCase()]],
      distinct: true,
    });

    // Calculate pagination info
    const totalPages = Math.ceil(count / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      success: true,
      message: "تم جلب المهام بنجاح",
      data: {
        tasks,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCount: count,
          hasNextPage,
          hasPrevPage,
          limit: parseInt(limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get single task by ID
const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const task = await Task.findOne({
      where: { id, user_id: userId },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    if (!task) {
      throw new NotFoundError("المهمة غير موجودة");
    }

    res.json({
      success: true,
      message: "تم جلب المهمة بنجاح",
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

// Create new task
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, due_date } = req.body;
    const userId = req.user.id;

    const task = await Task.create({
      title,
      description,
      status: status || "pending",
      priority: priority || "medium",
      due_date,
      user_id: userId,
    });

    // Get task with user info
    const taskWithUser = await Task.findByPk(task.id, {
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    res.status(201).json({
      success: true,
      message: "تم إنشاء المهمة بنجاح",
      data: { task: taskWithUser },
    });
  } catch (error) {
    next(error);
  }
};

// Update task
const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Find task and check ownership
    const task = await Task.findOne({
      where: { id, user_id: userId },
    });

    if (!task) {
      throw new NotFoundError("المهمة غير موجودة");
    }

    // Update task
    await task.update(req.body);

    // Get updated task with user info
    const updatedTask = await Task.findByPk(task.id, {
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    res.json({
      success: true,
      message: "تم تحديث المهمة بنجاح",
      data: { task: updatedTask },
    });
  } catch (error) {
    next(error);
  }
};

// Delete task
const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Find task and check ownership
    const task = await Task.findOne({
      where: { id, user_id: userId },
    });

    if (!task) {
      throw new NotFoundError("المهمة غير موجودة");
    }

    await task.destroy();

    res.json({
      success: true,
      message: "تم حذف المهمة بنجاح",
    });
  } catch (error) {
    next(error);
  }
};

// Get task statistics
const getTaskStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get counts by status
    const statusStats = await Task.findAll({
      where: { user_id: userId },
      attributes: [
        "status",
        [Task.sequelize.fn("COUNT", Task.sequelize.col("id")), "count"],
      ],
      group: ["status"],
      raw: true,
    });

    // Get counts by priority
    const priorityStats = await Task.findAll({
      where: { user_id: userId },
      attributes: [
        "priority",
        [Task.sequelize.fn("COUNT", Task.sequelize.col("id")), "count"],
      ],
      group: ["priority"],
      raw: true,
    });

    // Get overdue tasks count
    const overdueTasks = await Task.count({
      where: {
        user_id: userId,
        due_date: { [Op.lt]: new Date() },
        status: { [Op.ne]: "completed" },
      },
    });

    // Get total tasks count
    const totalTasks = await Task.count({
      where: { user_id: userId },
    });

    // Get completed tasks this week
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const completedThisWeek = await Task.count({
      where: {
        user_id: userId,
        status: "completed",
        completed_at: { [Op.gte]: oneWeekAgo },
      },
    });

    res.json({
      success: true,
      message: "تم جلب إحصائيات المهام بنجاح",
      data: {
        statusStats,
        priorityStats,
        overdueTasks,
        totalTasks,
        completedThisWeek,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get overdue tasks
const getOverdueTasks = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const overdueTasks = await Task.findAll({
      where: {
        user_id: userId,
        due_date: { [Op.lt]: new Date() },
        status: { [Op.ne]: "completed" },
      },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["due_date", "ASC"]],
    });

    res.json({
      success: true,
      message: "تم جلب المهام المتأخرة بنجاح",
      data: { tasks: overdueTasks },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getTaskStats,
  getOverdueTasks,
};
