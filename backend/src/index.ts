import express from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { userContext } from "middleware/user-context";

import runsRoute from "routes/runs";
import promptsRoute from "routes/prompts";
import feedbackRoute from "routes/feedback";
import adminRoute from "routes/admin";
import statusRoute from "routes/status";

const app = express();
const corsOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors({ origin: corsOrigins, credentials: false }));
app.use(express.json());
app.use(morgan("dev"));
app.use(userContext);

app.use("/api/runs", runsRoute);
app.use("/api/prompts", promptsRoute);
app.use("/api/feedback", feedbackRoute);
app.use("/api/admin", adminRoute);
app.use("/api/status", statusRoute);

// Serve static (optional)
app.use(express.static(path.join(process.cwd(), "public")));

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
