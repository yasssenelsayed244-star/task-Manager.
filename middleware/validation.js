const { body, param, query, validationResult } = require("express-validator");

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((error) => ({
      field: error.path,
      message: error.msg,
      value: error.value,
    }));

    return res.status(400).json({
      success: false,
      message: "خطأ في التحقق من البيانات",
      errors: formattedErrors,
    });
  }

  next();
};

// User validation rules
const validateRegister = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("الاسم مطلوب")
    .isLength({ min: 2, max: 100 })
    .withMessage("الاسم يجب أن يكون بين 2 و 100 حرف"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("البريد الإلكتروني مطلوب")
    .isEmail()
    .withMessage("يرجى إدخال بريد إلكتروني صحيح")
    .normalizeEmail(),

  body("password")
    .notEmpty()
    .withMessage("كلمة المرور مطلوبة")
    .isLength({ min: 6 })
    .withMessage("كلمة المرور يجب أن تكون على الأقل 6 أحرف")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("كلمة المرور يجب أن تحتوي على حرف صغير وكبير ورقم"),

  handleValidationErrors,
];

const validateLogin = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("البريد الإلكتروني مطلوب")
    .isEmail()
    .withMessage("يرجى إدخال بريد إلكتروني صحيح")
    .normalizeEmail(),

  body("password").notEmpty().withMessage("كلمة المرور مطلوبة"),

  handleValidationErrors,
];

// Task validation rules
const validateCreateTask = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("عنوان المهمة مطلوب")
    .isLength({ min: 1, max: 200 })
    .withMessage("عنوان المهمة يجب أن يكون بين 1 و 200 حرف"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("الوصف يجب ألا يتجاوز 1000 حرف"),

  body("status")
    .optional()
    .isIn(["pending", "in_progress", "completed", "cancelled"])
    .withMessage("حالة المهمة غير صالحة"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "urgent"])
    .withMessage("أولوية المهمة غير صالحة"),

  body("due_date")
    .optional()
    .isISO8601()
    .withMessage("تاريخ الاستحقاق غير صالح")
    .custom((value) => {
      if (new Date(value) < new Date()) {
        throw new Error("تاريخ الاستحقاق يجب أن يكون في المستقبل");
      }
      return true;
    }),

  handleValidationErrors,
];

const validateUpdateTask = [
  body("title")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("عنوان المهمة لا يمكن أن يكون فارغاً")
    .isLength({ min: 1, max: 200 })
    .withMessage("عنوان المهمة يجب أن يكون بين 1 و 200 حرف"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("الوصف يجب ألا يتجاوز 1000 حرف"),

  body("status")
    .optional()
    .isIn(["pending", "in_progress", "completed", "cancelled"])
    .withMessage("حالة المهمة غير صالحة"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "urgent"])
    .withMessage("أولوية المهمة غير صالحة"),

  body("due_date")
    .optional()
    .isISO8601()
    .withMessage("تاريخ الاستحقاق غير صالح"),

  handleValidationErrors,
];

// Parameter validation
const validateTaskId = [
  param("id").isInt({ min: 1 }).withMessage("معرف المهمة يجب أن يكون رقم صحيح"),

  handleValidationErrors,
];

const validateUserId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("معرف المستخدم يجب أن يكون رقم صحيح"),

  handleValidationErrors,
];

// Query validation
const validatePagination = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("رقم الصفحة يجب أن يكون رقم صحيح أكبر من 0"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("حد الصفحة يجب أن يكون بين 1 و 100"),

  query("status")
    .optional()
    .isIn(["pending", "in_progress", "completed", "cancelled"])
    .withMessage("حالة المهمة غير صالحة"),

  query("priority")
    .optional()
    .isIn(["low", "medium", "high", "urgent"])
    .withMessage("أولوية المهمة غير صالحة"),

  handleValidationErrors,
];

module.exports = {
  handleValidationErrors,
  validateRegister,
  validateLogin,
  validateCreateTask,
  validateUpdateTask,
  validateTaskId,
  validateUserId,
  validatePagination,
};
