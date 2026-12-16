
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import AccessListManagement from "../features/accessList/AccessListManagement";
import AdminLayout from "../layouts/admin/AdminLayout";
import Dashboard from "../features/dashboard/Dashboard";
import ModulePlaceholder from "../components/common/ModulePlaceholder";
import Profile from "../features/auth/Profile";
import Login from "../features/auth/Login";
import ForgotPassword from "../features/auth/ForgotPassword";
import ProtectedRoute from "./ProtectedRoute";
import MenuManagement from "../features/menu/MenuManagement";
import RoleManagement from "../features/role/RoleManagement";
import RoleForm from "../features/role/RoleForm";
import AccessListForm from "../features/accessList/AccessListForm";
import ResetPassword from "../features/auth/ResetPassword";
import ACLForm from "../features/acl/ACLForm";
import ACLManagement from "../features/acl/ACLManagement";
import UserManagement from "../features/user/UserManagement";
import UserEdit from "../features/user/UserEdit";
import UserRoleMapping from "../features/userRoleMapping/UserRoleMapping";
import UserRoleMappingForm from "../features/userRoleMapping/UserRoleMappingForm";
import MenuModuleManagement from "../features/menuModule/MenuModuleManagement";
import MenuModuleForm from "../features/menuModule/MenuModuleForm";
import FrontMenuManagement from "../features/frontMenu/FrontMenuManagement";
import FrontMenuForm from "../features/frontMenu/FrontMenuForm";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Authentication Pages */}
        <Route path="/login" element={<Login />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />

        {/* Protected Admin Pages */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>

            {/* Access List */}
            <Route
              path="access-list/new"
              element={<AccessListForm />}
            />

            <Route
              path="access-list/:id/edit"
              element={<AccessListForm />}
            />

            <Route
              path="menu/8"
              element={<AccessListManagement />}
            />

            {/* Role Management */}
            <Route
              path="menu/6"
              element={<RoleManagement />}
            />

            <Route
              path="roles/new"
              element={<RoleForm />}
            />

            <Route
              path="roles/:id/edit"
              element={<RoleForm />}
            />

            {/* Dashboard */}
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={<Dashboard />}
            />

            {/* Front Menu: Menu Modules */}
            <Route path="menu/14" element={<MenuModuleManagement />} />
            <Route path="menu-modules" element={<MenuModuleManagement />} />
            <Route path="menu-modules/new" element={<MenuModuleForm />} />
            <Route path="front-menu" element={<FrontMenuManagement />} />
            <Route path="front-menu/new" element={<FrontMenuForm />} />
            <Route path="front-menu/:id/edit" element={<FrontMenuForm />} />
            <Route path="menu-modules/:id/edit" element={<MenuModuleForm />} />

            {/* Menu Management */}
            <Route
              path="menu/7"
              element={<MenuManagement />}
            />

            <Route
              path="menu/9"
              element={<ACLManagement />}
            />

            {/* User Management */}
            <Route
              path="menu/4"
              element={<UserManagement />}
            />

            {/* User & Role Mapping List */}
            <Route
              path="menu/25"
              element={<UserRoleMapping />}
            />

            {/* Separate Add User Role Mapping Page */}
            <Route
              path="user-role-mapping/new/:userId"
              element={<UserRoleMappingForm />}
            />

            <Route
              path="users/:id/edit"
              element={<UserEdit />}
            />

            <Route path="front-menu" element={<FrontMenuManagement />} />
            <Route path="front-menu/new" element={<FrontMenuForm />} />
            <Route path="front-menu/:id/edit" element={<FrontMenuForm />} />

            {/* Front Menu — Menu Modules */}
<Route
  path="menu/14"
  element={<MenuModuleManagement />}
/>

<Route
  path="menu-modules/new"
  element={<MenuModuleForm />}
/>

<Route
  path="menu-modules/:id/edit"
  element={<MenuModuleForm />}
/>

            {/* Other CMS Modules */}
            <Route
              path="menu/:menuId"
              element={<ModulePlaceholder />}
            />

            {/* Profile */}
            <Route
              path="profile"
              element={<Profile />}
            />

            {/* ACL */}
            <Route
              path="acl/new"
              element={<ACLForm />}
            />

            <Route
              path="acl/:id/edit"
              element={<ACLForm />}
            />

          </Route>
        </Route>

        {/* Unknown URLs */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;

// import {
//   BrowserRouter,
//   Routes,
//   Route,
//   Navigate,
// } from "react-router-dom";

// import AccessListManagement from "../features/accessList/AccessListManagement";
// import AdminLayout from "../layouts/admin/AdminLayout";
// import Dashboard from "../features/dashboard/Dashboard";
// import ModulePlaceholder from "../components/common/ModulePlaceholder";
// import Profile from "../features/auth/Profile";
// import Login from "../features/auth/Login";
// import ForgotPassword from "../features/auth/ForgotPassword";
// import ProtectedRoute from "./ProtectedRoute";
// import MenuManagement from "../features/menu/MenuManagement";
// import RoleManagement from "../features/role/RoleManagement";
// import RoleForm from "../features/role/RoleForm";
// import AccessListForm from "../features/accessList/AccessListForm";
// import ResetPassword from "../features/auth/ResetPassword";
// import ACLForm from "../features/acl/ACLForm";
// import ACLManagement from "../features/acl/ACLManagement";
// import UserManagement from "../features/user/UserManagement";
// import UserEdit from "../features/user/UserEdit";

// function AppRoutes() {
//   return (
//     <BrowserRouter>
//       <Routes>
//         {/* Public Authentication Pages */}
//         <Route path="/login" element={<Login />} />
//         <Route path="/forgot-password" element={<ForgotPassword />} />
//         <Route path="/reset-password/:token" element={<ResetPassword />} />

//         {/* Protected Admin Pages */}
//         <Route element={<ProtectedRoute />}>
//           <Route path="/admin" element={<AdminLayout />}>
//             {/* Access List */}
//             <Route path="access-list/new" element={<AccessListForm />} />
//             <Route path="access-list/:id/edit" element={<AccessListForm />} />
//             <Route path="menu/8" element={<AccessListManagement />} />

//             {/* Role Management */}
//             <Route path="menu/6" element={<RoleManagement />} />
//             <Route path="roles/new" element={<RoleForm />} />
//             <Route path="roles/:id/edit" element={<RoleForm />} />

//             {/* Dashboard */}
//             <Route index element={<Navigate to="dashboard" replace />} />
//             <Route path="dashboard" element={<Dashboard />} />

//             {/* Front Menu: Menu Modules */}

            {/* Menu Management */}
//             <Route path="menu/7" element={<MenuManagement />} />
//             <Route path="menu/9" element={<ACLManagement />} />

//             {/* User Management */}
//             <Route path="menu/4" element={<UserManagement />} />
//             <Route path="users/:id/edit" element={<UserEdit />} />

//             {/* Other CMS Modules */}
//             <Route path="menu/:menuId" element={<ModulePlaceholder />} />

//             {/* Profile */}
//             <Route path="profile" element={<Profile />} />

//             {/* ACL */}
//             <Route path="acl/new" element={<ACLForm />} />
//             <Route path="acl/:id/edit" element={<ACLForm />} />
//           </Route>
//         </Route>

//         {/* Unknown URLs */}
//         <Route
//           path="*"
//           element={<Navigate to="/login" replace />}
//         />
//       </Routes>
//     </BrowserRouter>
//   );
// }

// export default AppRoutes;
