

import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import session from "express-session";
import MongoStore from "connect-mongo";
import path from "node:path";
import { fileURLToPath } from "node:url";

import authRoutes from "./modules/auth/auth.routes.js";
import profileRoutes from "./modules/profile/profile.routes.js";
import menuRoutes from "./modules/menu/menu.routes.js";
import menuModuleRoutes from "./modules/menuModule/menuModule.routes.js";
import roleRoutes from "./modules/role/role.routes.js";
import accessListRoutes from "./modules/accessList/accessList.routes.js";
import aclRoutes from "./modules/acl/acl.routes.js";
import privilegeContextRoutes from "./modules/privilegeAssignment/privilegeContext.routes.js";
import privilegeAssignmentRoutes from "./modules/privilegeAssignment/privilegeAssignment.routes.js";
import adminMappingRoutes from "./modules/adminMapping/adminMapping.routes.js";
import userRoutes from "./modules/user/user.routes.js";
import userRoleMappingRoutes from "./modules/userRoleMapping/userRoleMapping.routes.js";
import frontMenuRoutes from "./modules/frontMenu/frontMenu.routes.js"; 
import pageRoutes from "./modules/page/page.routes.js";
import masterManagementRoutes from "./modules/masterManagement/masterManagement.routes.js";
import manageModuleRoutes from "./modules/manageModules/manageModule.routes.js";
import settingsRoutes from "./modules/settings/settings.routes.js";
import activityRoutes from "./modules/activity/activity.routes.js";
import frontUserRoutes from "./modules/frontUser/frontUser.routes.js";
import logsRoutes from "./modules/logs/logs.routes.js";



const app = express();
const uploadsDirectory = fileURLToPath(new URL("../uploads/", import.meta.url));

// Security headers
app.use(helmet());

// Allow requests from React frontend
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

// Parse incoming JSON
app.use(express.json({ limit: "8mb" }));

// Parse form data
app.use(express.urlencoded({ extended: true }));
app.use(
  "/uploads",
  (_req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(path.resolve(uploadsDirectory), {
    fallthrough: false,
    maxAge: "1d",
  })
);

// Read cookies
app.use(cookieParser());

// Server-managed authentication sessions
app.use(
  session({
    name: "nutan_cms_sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: "cms_sessions",
      ttl: 24 * 60 * 60,
    }),

    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite:
        process.env.NODE_ENV === "production"
          ? "none"
          : "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// API rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", limiter);

app.use(
  "/api/privilege-assignments",
  privilegeAssignmentRoutes
);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Nutan College CMS API is running",
  });
});

// Admin modules
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/menus", menuRoutes);
app.use("/api/menu-modules", menuModuleRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/access-list", accessListRoutes);
app.use("/api/acl", aclRoutes);
app.use("/api/admin-mapping", adminMappingRoutes);
app.use("/api/users", userRoutes);
app.use(
  "/api/user-role-mapping",
  userRoleMappingRoutes
);
app.use("/api/front-menu", frontMenuRoutes);
app.use("/api/pages", pageRoutes);
app.use("/api/masters", masterManagementRoutes);
app.use("/api/manage-modules", manageModuleRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/front-users", frontUserRoutes);
app.use("/api/logs", logsRoutes);


// Active privilege context (protected)
app.use(
  "/api/privilege-context",
  privilegeContextRoutes
);

// Global error handler
app.use((err, _req, res, _next) => {
  const status =
    err?.status || err?.statusCode || (err?.code === "ENOENT" ? 404 : 500);
  if (status >= 500) {
    console.error("Unhandled server error:", err);
  }
  const message =
    status === 404
      ? "Resource not found."
      : status < 500 && err?.message
        ? err.message
        : "Internal server error.";

  return res.status(status).json({
    success: false,
    message,
  });
});

export default app;

// import "dotenv/config";
// import express from "express";
// import cors from "cors";
// import helmet from "helmet";
// import cookieParser from "cookie-parser";
// import rateLimit from "express-rate-limit";
// import session from "express-session";
// import MongoStore from "connect-mongo";


// import authRoutes from "./modules/auth/auth.routes.js";
// import menuRoutes from "./modules/menu/menu.routes.js";
// import roleRoutes from "./modules/role/role.routes.js";
// import accessListRoutes from "./modules/accessList/accessList.routes.js";
// import aclRoutes from "./modules/acl/acl.routes.js";
// import privilegeContextRoutes from "./modules/privilegeAssignment/privilegeContext.routes.js";
// import privilegeAssignmentRoutes from "./modules/privilegeAssignment/privilegeAssignment.routes.js";
// import adminMappingRoutes from "./modules/adminMapping/adminMapping.routes.js";
// import userRoutes from "./modules/user/user.routes.js";


// const app = express();

// // Security headers
// app.use(helmet());

// // Allow requests from React frontend
// app.use(
//   cors({
//     origin: process.env.CLIENT_URL,
//     credentials: true,
//   })
// );

// // Parse incoming JSON
// app.use(express.json());

// // Parse form data
// app.use(express.urlencoded({ extended: true }));

// // Read cookies
// app.use(cookieParser());

// // Server-managed authentication sessions
// app.use(
//   session({
//     name: "nutan_cms_sid",
//     secret: process.env.SESSION_SECRET,
//     resave: false,
//     saveUninitialized: false,

//     store: MongoStore.create({
//       mongoUrl: process.env.MONGODB_URI,
//       collectionName: "cms_sessions",
//       ttl: 24 * 60 * 60,
//     }),

//     cookie: {
//       httpOnly: true,
//       secure: process.env.NODE_ENV === "production",
//       sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
//       maxAge: 24 * 60 * 60 * 1000,
//     },
//   })
// );

// // API rate limiting
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   limit: 200,
//   standardHeaders: "draft-8",
//   legacyHeaders: false,
// });

// app.use("/api", limiter);

// app.use("/api/privilege-assignments", privilegeAssignmentRoutes);

// // Health check
// app.get("/api/health", (req, res) => {
//   res.status(200).json({
//     success: true,
//     message: "Nutan College CMS API is running",
//   });
// });

// // Admin modules
// app.use("/api/auth", authRoutes);
// app.use("/api/menus", menuRoutes);
// app.use("/api/roles", roleRoutes);
// app.use("/api/access-list", accessListRoutes);
// app.use("/api/acl", aclRoutes);
// app.use("/api/admin-mapping", adminMappingRoutes);
// app.use("/api/users", userRoutes);


// // Active privilege context (protected)
// app.use("/api/privilege-context", privilegeContextRoutes);

// export default app;



