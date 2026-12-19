# NutanCollegeCMS — View Mapping Root Cause Report

**Status:** **CONFIRMED**  
**Investigation Mode:** Strictly Read-Only (No source code or database modifications)

---

## 1. Exact Reproduction Steps
1. Log in as **SuperAdmin** at `http://localhost:5175/login`.
2. Navigate to `http://localhost:5175/admin/menu/25` (**User & Role Mapping**).
3. Observe that the page loads 4 active users.
4. Click **View Mapping** on any user row.
5. **Actual Result:** The browser immediately redirects to `http://localhost:5175/login` with no 401/403 API request.

---

## 2. Route, Component, and API Endpoint Involved
- **Trigger Component:** `client/src/features/userRoleMapping/UserRoleMapping.jsx` (lines 302–313)
- **Target Component (existing but unrouted):** `client/src/features/userRoleMapping/UserRoleMappingDetails.jsx`
- **Router Configuration:** `client/src/routes/AppRoutes.jsx` (lines 802–812)
- **API Endpoint:** None called during the redirect (the redirect happens client-side before `UserRoleMappingDetails` ever mounts).

---

## 3. Root Cause (Confirmed)
1. **Missing Route Registration in `AppRoutes.jsx`:**
   - `UserRoleMapping.jsx` (lines 305–310) navigates to:
     ```js
     navigate(`/admin/user-role-mapping/${user.admin_id}`, { state: { returnTo, user } })
     ```
   - `client/src/routes/AppRoutes.jsx` registers `menu/25` (`UserRoleMapping`) and `user-role-mapping/new/:userId` (`UserRoleMappingForm`), but **never imports or registers `UserRoleMappingDetails`** for `user-role-mapping/:userId`.
2. **Catch-All Redirect:**
   - Because `/admin/user-role-mapping/:userId` matches no route, React Router falls through to the catch-all `*` route (`<Navigate to="/login" replace />`), redirecting the authenticated user to `/login`.
3. **Not an Auth/API Bug:**
   - `ProtectedRoute.jsx` and the backend `/api/user-role-mapping` endpoints are not responsible for this redirect.

---

## 4. Recommended Minimal Fix (Do Not Implement Yet)
In `client/src/routes/AppRoutes.jsx`:
1. Lazy-import `UserRoleMappingDetails`:
   ```js
   const UserRoleMappingDetails = lazy(() => import("../features/userRoleMapping/UserRoleMappingDetails"));
   ```
2. Add the missing route under `<Route path="/admin" element={<AdminLayout />}>`:
   ```jsx
   <Route path="user-role-mapping/:userId" element={<UserRoleMappingDetails />} />
   ```
