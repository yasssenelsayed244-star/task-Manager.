const { Sequelize } = require("sequelize");

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: "mysql",
    logging: process.env.NODE_ENV === "development" ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      timestamps: true,
      underscored: true,
      freezeTableName: true,
    },
  }
);

// Import models
const User = require("../models/user")(sequelize);
const Task = require("../models/task")(sequelize);

// Define associations
User.hasMany(Task, {
  foreignKey: "user_id",
  as: "tasks",
});

Task.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

// Export everything
module.exports = {
  sequelize,
  User,
  Task,
};
