require("dotenv").config();
const { sequelize, User, Task } = require("../config/database");

const initDatabase = async () => {
  try {
    console.log("🔄 بدء تهيئة قاعدة البيانات...");

    // Test connection
    await sequelize.authenticate();
    console.log("✅ تم الاتصال بقاعدة البيانات بنجاح");

    // Force sync (recreate tables)
    console.log("🔄 إنشاء الجداول...");
    await sequelize.sync({ force: true });
    console.log("✅ تم إنشاء جميع الجداول بنجاح");

    // Create sample data
    console.log("🔄 إضافة بيانات تجريبية...");

    // Create sample users
    const users = await User.bulkCreate([
      {
        name: "أحمد محمد",
        email: "ahmed@example.com",
        password: "Password123",
      },
      {
        name: "فاطمة علي",
        email: "fatima@example.com",
        password: "Password123",
      },
      {
        name: "محمد حسن",
        email: "mohamed@example.com",
        password: "Password123",
      },
    ]);

    console.log(`✅ تم إنشاء ${users.length} مستخدمين`);

    // Create sample tasks
    const tasks = await Task.bulkCreate([
      {
        title: "تطوير واجهة المستخدم",
        description: "تصميم وتطوير واجهة المستخدم الرئيسية للتطبيق",
        status: "in_progress",
        priority: "high",
        due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // بعد أسبوع
        user_id: users[0].id,
      },
      {
        title: "إعداد قاعدة البيانات",
        description: "تصميم وتنفيذ قاعدة البيانات وإنشاء الجداول المطلوبة",
        status: "completed",
        priority: "high",
        completed_at: new Date(),
        user_id: users[0].id,
      },
      {
        title: "كتابة الوثائق",
        description: "إنشاء وثائق شاملة للمشروع والـ API",
        status: "pending",
        priority: "medium",
        due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // بعد أسبوعين
        user_id: users[0].id,
      },
      {
        title: "اختبار التطبيق",
        description: "إجراء اختبارات شاملة للتأكد من جودة التطبيق",
        status: "pending",
        priority: "urgent",
        due_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // بعد 3 أيام
        user_id: users[1].id,
      },
      {
        title: "تحسين الأداء",
        description: "تحسين أداء التطبيق وتقليل أوقات الاستجابة",
        status: "pending",
        priority: "low",
        user_id: users[1].id,
      },
      {
        title: "إعداد نظام المصادقة",
        description: "تنفيذ نظام تسجيل الدخول والمصادقة",
        status: "completed",
        priority: "high",
        completed_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // قبل يومين
        user_id: users[2].id,
      },
      {
        title: "مهمة متأخرة",
        description: "هذه مهمة متأخرة لاختبار الإشعارات",
        status: "pending",
        priority: "urgent",
        due_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // قبل 5 أيام (متأخرة)
        user_id: users[2].id,
      },
    ]);

    console.log(` تم إنشاء ${tasks.length} مهام`);

    console.log(" ملخص البيانات التجريبية:");
    console.log(` المستخدمين: ${users.length}`);
    console.log(` المهام: ${tasks.length}`);

    // Show task statistics
    const statusStats = await Task.findAll({
      attributes: [
        "status",
        [Task.sequelize.fn("COUNT", Task.sequelize.col("id")), "count"],
      ],
      group: ["status"],
      raw: true,
    });

    console.log(" إحصائيات المهام:");
    statusStats.forEach((stat) => {
      const statusNames = {
        pending: "معلقة",
        in_progress: "قيد التنفيذ",
        completed: "مكتملة",
        cancelled: "ملغاة",
      };
      console.log(`   ${statusNames[stat.status]}: ${stat.count}`);
    });

    console.log(" تم إنتهاء تهيئة قاعدة البيانات بنجاح!");
    console.log(" يمكنك الآن تشغيل التطبيق بـ: npm start");

    process.exit(0);
  } catch (error) {
    console.error(" خطأ في تهيئة قاعدة البيانات:", error);
    process.exit(1);
  }
};

// Run if this file is executed directly
if (require.main === module) {
  initDatabase();
}

module.exports = { initDatabase };
