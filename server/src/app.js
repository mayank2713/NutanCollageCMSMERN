

import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import session from "express-session";
import MongoStore from "connect-mongo";

import authRoutes from "./modules/auth/auth.routes.js";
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



const app = express();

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


// Active privilege context (protected)
app.use(
  "/api/privilege-context",
  privilegeContextRoutes
);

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



