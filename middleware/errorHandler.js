const { ValidationError } = require("sequelize");

const errorHandler = (err, req, res, next) => {
  console.error("🔥 Error:", err.stack);

  // Sequelize Validation Error
  if (err instanceof ValidationError) {
    const errors = err.errors.map((error) => ({
      field: error.path,
      message: error.message,
    }));

    return res.status(400).json({
      success: false,
      message: "خطأ في التحقق من البيانات",
      errors,
    });
  }

  // Sequelize Unique Constraint Error
  if (err.name === "SequelizeUniqueConstraintError") {
    const field = err.errors[0].path;
    let message = "البيانات موجودة مسبقاً";

    if (field === "email") {
      message = "البريد الإلكتروني مستخدم بالفعل";
    }

    return res.status(400).json({
      success: false,
      message,
      field,
    });
  }

  // Sequelize Foreign Key Constraint Error
  if (err.name === "SequelizeForeignKeyConstraintError") {
    return res.status(400).json({
      success: false,
      message: "مرجع غير صالح في البيانات",
    });
  }

  // JWT Errors
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      message: "رمز المصادقة غير صالح",
    });
  }

  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "انتهت صلاحية رمز المصادقة",
    });
  }

  // Express Validator Error
  if (err.type === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "خطأ في التحقق من البيانات",
      errors: err.errors,
    });
  }

  // Custom Application Errors
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Default Server Error
  res.status(500).json({
    success: false,
    message: "حدث خطأ داخلي في الخادم",
  });
};

// Custom Error Classes
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

class NotFoundError extends AppError {
  constructor(message = "المورد غير موجود") {
    super(message, 404);
  }
}

class ValidationError extends AppError {
  constructor(message = "خطأ في التحقق من البيانات") {
    super(message, 400);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = "غير مخول للوصول") {
    super(message, 401);
  }
}

class ForbiddenError extends AppError {
  constructor(message = "ليس لديك صلاحية للقيام بهذا الإجراء") {
    super(message, 403);
  }
}

module.exports = {
  errorHandler,
  AppError,
  NotFoundError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
};
