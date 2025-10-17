const express = require("express");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Server is working perfectly!",
    status: "OK",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/tasks", (req, res) => {
  res.json({
    success: true,
    message: "Tasks retrieved successfully",
    data: {
      tasks: [
        { id: 1, title: "Sample Task", status: "pending" },
        { id: 2, title: "Another Task", status: "completed" },
      ],
    },
  });
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log("=================================");
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 Visit: http://localhost:${PORT}`);
  console.log("=================================");
});
