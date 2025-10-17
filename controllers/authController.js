const { User } = require("../config/database");
const { generateToken } = require("../middleware/auth");
const {
  NotFoundError,
  UnauthorizedError,
} = require("../middleware/errorHandler");

// Register new user
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Create user
    const user = await User.create({
      name,
      email,
      password,
    });

    // Generate token
    const token = generateToken(user.id);

    res.status(201).json({
      success: true,
      message: "تم إنشاء الحساب بنجاح",
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Login user
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.scope("withPassword").findOne({
      where: { email },
    });

    if (!user) {
      throw new NotFoundError("المستخدم غير موجود");
    }

    // Check if user is active
    if (!user.is_active) {
      throw new UnauthorizedError("حسابك معطل، يرجى التواصل مع الدعم");
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new UnauthorizedError("كلمة المرور غير صحيحة");
    }

    // Generate token
    const token = generateToken(user.id);

    // Remove password from response
    user.password = undefined;

    res.json({
      success: true,
      message: "تم تسجيل الدخول بنجاح",
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get current user profile
const getMe = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [
        {
          model: require("../config/database").Task,
          as: "tasks",
          attributes: ["id", "title", "status", "priority", "due_date"],
        },
      ],
    });

    res.json({
      success: true,
      message: "تم جلب بيانات المستخدم بنجاح",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// Update user profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, avatar } = req.body;
    const userId = req.user.id;

    // Update user
    const [updatedRowsCount] = await User.update(
      { name, email, avatar },
      {
        where: { id: userId },
        returning: true,
      }
    );

    if (updatedRowsCount === 0) {
      throw new NotFoundError("المستخدم غير موجود");
    }

    // Get updated user
    const updatedUser = await User.findByPk(userId);

    res.json({
      success: true,
      message: "تم تحديث الملف الشخصي بنجاح",
      data: { user: updatedUser },
    });
  } catch (error) {
    next(error);
  }
};

// Change password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    // Get user with password
    const user = await User.scope("withPassword").findByPk(userId);

    if (!user) {
      throw new NotFoundError("المستخدم غير موجود");
    }

    // Check current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      throw new UnauthorizedError("كلمة المرور الحالية غير صحيحة");
    }

    // Update password
    await user.update({ password: newPassword });

    res.json({
      success: true,
      message: "تم تغيير كلمة المرور بنجاح",
    });
  } catch (error) {
    next(error);
  }
};

// Logout (client-side token removal)
const logout = (req, res) => {
  res.json({
    success: true,
    message: "تم تسجيل الخروج بنجاح",
  });
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  logout,
};
