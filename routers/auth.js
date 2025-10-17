const express = require("express");
const {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  logout,
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const {
  validateRegister,
  validateLogin,
  handleValidationErrors,
} = require("../middleware/validation");
const { body } = require("express-validator");

const router = express.Router();

// Public routes
router.post("/register", validateRegister, register);
router.post("/login", validateLogin, login);

// Protected routes
router.use(protect); // All routes after this middleware require authentication

// Profile routes
router.get("/me", getMe);
router.put(
  "/profile",
  [
    body("name")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("الاسم لا يمكن أن يكون فارغاً")
      .isLength({ min: 2, max: 100 })
      .withMessage("الاسم يجب أن يكون بين 2 و 100 حرف"),

    body("email")
      .optional()
      .trim()
      .isEmail()
      .withMessage("يرجى إدخال بريد إلكتروني صحيح")
      .normalizeEmail(),

    body("avatar").optional().isURL().withMessage("رابط الصورة غير صالح"),

    handleValidationErrors,
  ],
  updateProfile
);

// Change password
router.put(
  "/change-password",
  [
    body("currentPassword")
      .notEmpty()
      .withMessage("كلمة المرور الحالية مطلوبة"),

    body("newPassword")
      .notEmpty()
      .withMessage("كلمة المرور الجديدة مطلوبة")
      .isLength({ min: 6 })
      .withMessage("كلمة المرور الجديدة يجب أن تكون على الأقل 6 أحرف")
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage("كلمة المرور يجب أن تحتوي على حرف صغير وكبير ورقم"),

    body("confirmPassword")
      .notEmpty()
      .withMessage("تأكيد كلمة المرور مطلوب")
      .custom((value, { req }) => {
        if (value !== req.body.newPassword) {
          throw new Error("كلمة المرور وتأكيدها غير متطابقان");
        }
        return true;
      }),

    handleValidationErrors,
  ],
  changePassword
);

// Logout
router.post("/logout", logout);

module.exports = router;
