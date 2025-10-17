const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Task = sequelize.define(
    "Task",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: {
          notEmpty: {
            msg: "عنوان المهمة مطلوب",
          },
          len: {
            args: [1, 200],
            msg: "عنوان المهمة يجب أن يكون بين 1 و 200 حرف",
          },
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM(
          "pending",
          "in_progress",
          "completed",
          "cancelled"
        ),
        defaultValue: "pending",
        validate: {
          isIn: {
            args: [["pending", "in_progress", "completed", "cancelled"]],
            msg: "حالة المهمة غير صالحة",
          },
        },
      },
      priority: {
        type: DataTypes.ENUM("low", "medium", "high", "urgent"),
        defaultValue: "medium",
        validate: {
          isIn: {
            args: [["low", "medium", "high", "urgent"]],
            msg: "أولوية المهمة غير صالحة",
          },
        },
      },
      due_date: {
        type: DataTypes.DATE,
        allowNull: true,
        validate: {
          isDate: {
            msg: "تاريخ الاستحقاق غير صالح",
          },
        },
      },
      completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    },
    {
      tableName: "tasks",
      hooks: {
        beforeUpdate: (task) => {
          if (task.changed("status") && task.status === "completed") {
            task.completed_at = new Date();
          } else if (task.changed("status") && task.status !== "completed") {
            task.completed_at = null;
          }
        },
      },
      scopes: {
        pending: {
          where: { status: "pending" },
        },
        inProgress: {
          where: { status: "in_progress" },
        },
        completed: {
          where: { status: "completed" },
        },
        byPriority: (priority) => ({
          where: { priority },
        }),
        overdue: {
          where: {
            due_date: {
              [sequelize.Sequelize.Op.lt]: new Date(),
            },
            status: {
              [sequelize.Sequelize.Op.ne]: "completed",
            },
          },
        },
      },
    }
  );

  return Task;
};
