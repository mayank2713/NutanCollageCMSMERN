
import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";

const AccessListManagement = lazy(() => import("../features/accessList/AccessListManagement"));
const AdminLayout = lazy(() => import("../layouts/admin/AdminLayout"));
const Dashboard = lazy(() => import("../features/dashboard/Dashboard"));
const ManageLogs = lazy(() => import("../features/logs/ManageLogs"));
const ModulePlaceholder = lazy(() => import("../components/common/ModulePlaceholder"));
const Profile = lazy(() => import("../features/auth/Profile"));
const ChangePassword = lazy(() => import("../features/auth/ChangePassword"));
const Login = lazy(() => import("../features/auth/Login"));
const ForgotPassword = lazy(() => import("../features/auth/ForgotPassword"));
const MenuManagement = lazy(() => import("../features/menu/MenuManagement"));
const RoleManagement = lazy(() => import("../features/role/RoleManagement"));
const RoleForm = lazy(() => import("../features/role/RoleForm"));
const AccessListForm = lazy(() => import("../features/accessList/AccessListForm"));
const ResetPassword = lazy(() => import("../features/auth/ResetPassword"));
const ACLForm = lazy(() => import("../features/acl/ACLForm"));
const ACLManagement = lazy(() => import("../features/acl/ACLManagement"));
const UserManagement = lazy(() => import("../features/user/UserManagement"));
const UserEdit = lazy(() => import("../features/user/UserEdit"));
const UserRoleMapping = lazy(() => import("../features/userRoleMapping/UserRoleMapping"));
const UserRoleMappingForm = lazy(() => import("../features/userRoleMapping/UserRoleMappingForm"));
const UserRoleMappingDetails = lazy(() => import("../features/userRoleMapping/UserRoleMappingDetails"));
const MenuModuleManagement = lazy(() => import("../features/menuModule/MenuModuleManagement"));
const MenuModuleForm = lazy(() => import("../features/menuModule/MenuModuleForm"));
const FrontMenuManagement = lazy(() => import("../features/frontMenu/FrontMenuManagement"));
const FrontMenuForm = lazy(() => import("../features/frontMenu/FrontMenuForm"));
const PublicLayout = lazy(() => import("../features/public-website/layouts/PublicLayout"));
const PublicWebsite = lazy(() => import("../features/public-website/pages/PublicWebsite"));
const PublicPage = lazy(() => import("../features/public-website/pages/PublicPage"));
const PublicModulePage = lazy(() => import("../features/public-website/pages/PublicModulePage"));
const PublicMessageBoardDetailPage = lazy(() => import("../features/public-website/pages/PublicMessageBoardDetailPage"));
const PublicWhatsNewDetailPage = lazy(() => import("../features/public-website/pages/PublicWhatsNewDetailPage"));
const PublicFeedbackPage = lazy(() => import("../features/public-website/pages/PublicFeedbackPage"));
const PublicDepartmentDetailPage = lazy(() => import("../features/public-website/pages/PublicDepartmentDetailPage"));
const PublicServicePage = lazy(() => import("../features/public-website/pages/PublicServicePage"));
const PublicEventPage = lazy(() => import("../features/public-website/pages/PublicEventPage"));
const PublicRouteRedirect = lazy(() => import("../features/public-website/pages/PublicRouteRedirect"));
const PageManagement = lazy(() => import("../features/page/PageManagement"));
const PageForm = lazy(() => import("../features/page/PageForm"));
const PublicPageSearch = lazy(() => import("../features/public-website/pages/PublicPageSearch"));
const ContactMasterManagement = lazy(() => import("../features/masterManagement/ContactMasterManagement"));
const PortalMaintenanceManagement = lazy(() => import("../features/masterManagement/PortalMaintenanceManagement"));
const ManageModuleManagement = lazy(() => import("../features/manageModules/ManageModuleManagement"));
const ManageActivityManagement = lazy(() => import("../features/activity/ManageActivityManagement"));
const ActivityManagement = lazy(() => import("../features/activity/ActivityManagement"));
const ActivityForm = lazy(() => import("../features/activity/ActivityForm"));
const ManageModuleForm = lazy(() => import("../features/manageModules/ManageModuleForm"));
const WebsiteSettingsManagement = lazy(() => import("../features/settings/WebsiteSettingsManagement"));
const WebsiteSettingsAdd = lazy(() => import("../features/settings/WebsiteSettingsAdd"));
const WebsiteSettingsEdit = lazy(() => import("../features/settings/WebsiteSettingsEdit"));
const WebsiteSettingsUploadClear = lazy(() => import("../features/settings/WebsiteSettingsUploadClear"));
const FrontUserManagement = lazy(() => import("../features/frontUser/FrontUserManagement"));
const FrontUserDetails = lazy(() => import("../features/frontUser/FrontUserDetails"));
const SocialLinksManagement = lazy(() => import("../features/manageModules/SocialLinksManagement"));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
      }}
    >
      Loading page...
    </div>
  );
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<PublicWebsite />} />
          <Route path="/search" element={<PublicPageSearch />} />
          <Route path="/page/:slug" element={<PublicPage />} />
          <Route path="/module/*" element={<PublicModulePage />} />
          <Route path="/whats-new/archive" element={<PublicModulePage moduleSlug="whats-new" initialArchive />} />
          <Route path="/whats-new/:id" element={<PublicWhatsNewDetailPage />} />
          <Route path="/WhatsNew/view/:id" element={<PublicWhatsNewDetailPage />} />
          <Route path="/whats-new" element={<PublicModulePage moduleSlug="whats-new" />} />
          <Route path="/message-board/details/:id" element={<PublicMessageBoardDetailPage />} />
          <Route path="/message-board/details/*" element={<PublicMessageBoardDetailPage />} />
          <Route path="/message-board/:id" element={<PublicMessageBoardDetailPage />} />
          <Route path="/message-board/*" element={<PublicMessageBoardDetailPage />} />
          <Route path="/message-board" element={<PublicModulePage moduleSlug="message-board" />} />
          <Route path="/MessageBoard" element={<PublicModulePage moduleSlug="message-board" />} />
          <Route path="/MessageBoard/details/:id" element={<PublicMessageBoardDetailPage />} />
          <Route path="/MessageBoard/details/*" element={<PublicMessageBoardDetailPage />} />
          <Route path="/message-details/:id" element={<PublicMessageBoardDetailPage />} />
          <Route path="/message-details/*" element={<PublicMessageBoardDetailPage />} />
          <Route path="/message" element={<PublicModulePage moduleSlug="message-board" />} />
          <Route path="/important-links" element={<PublicModulePage moduleSlug="importantlinks" />} />
          <Route path="/important-websites" element={<PublicModulePage moduleSlug="importantwebsites" />} />
          <Route path="/helpdesk" element={<PublicModulePage moduleSlug="user-manual" />} />
          <Route path="/user-manual" element={<PublicModulePage moduleSlug="user-manual" />} />
          <Route path="/feedback" element={<PublicFeedbackPage />} />
          <Route path="/feedback/add" element={<PublicFeedbackPage />} />
          <Route path="/tender/archive" element={<PublicModulePage moduleSlug="tender" initialArchive />} />
          <Route path="/tender" element={<PublicModulePage moduleSlug="tender" />} />
          <Route path="/explore-departments" element={<PublicModulePage moduleSlug="explore-departments" />} />
          <Route path="/explore-departments/did/:id" element={<PublicDepartmentDetailPage />} />
          <Route path="/explore-departments/did/*" element={<PublicDepartmentDetailPage />} />
          <Route path="/departments" element={<PublicModulePage moduleSlug="explore-departments" />} />
          <Route path="/departments/did/:id" element={<PublicDepartmentDetailPage />} />
          <Route path="/departments/did/*" element={<PublicDepartmentDetailPage />} />
          <Route path="/news-details/archive" element={<PublicModulePage moduleSlug="news-details" initialArchive />} />
          <Route path="/news-details" element={<PublicModulePage moduleSlug="news-details" />} />
          <Route path="/news/archive" element={<PublicModulePage moduleSlug="news" initialArchive />} />
          <Route path="/news" element={<PublicModulePage moduleSlug="news" />} />
          <Route path="/rti/archive" element={<PublicModulePage moduleSlug="rti" initialArchive />} />
          <Route path="/rti" element={<PublicModulePage moduleSlug="rti" />} />
          <Route path="/reports" element={<PublicModulePage moduleSlug="reports" />} />
          <Route path="/guidance/archive" element={<PublicModulePage moduleSlug="guidance" initialArchive />} />
          <Route path="/guidance" element={<PublicModulePage moduleSlug="guidance" />} />
          <Route path="/circular/archive" element={<PublicModulePage moduleSlug="circular" initialArchive />} />
          <Route path="/circular" element={<PublicModulePage moduleSlug="circular" />} />
          <Route path="/downloads/archive" element={<PublicModulePage moduleSlug="downloads" initialArchive />} />
          <Route path="/downloads" element={<PublicModulePage moduleSlug="downloads" />} />
          <Route path="/download/archive" element={<PublicModulePage moduleSlug="download" initialArchive />} />
          <Route path="/download" element={<PublicModulePage moduleSlug="download" />} />
          <Route path="/events/archive" element={<PublicModulePage moduleSlug="events" initialArchive />} />
          <Route path="/events/:id" element={<PublicEventPage />} />
          <Route path="/events" element={<PublicModulePage moduleSlug="events" />} />
          <Route path="/notice-board/archive" element={<PublicModulePage moduleSlug="notice-board" initialArchive />} />
          <Route path="/notice-board" element={<PublicModulePage moduleSlug="notice-board" />} />
          <Route path="/rulesacts" element={<PublicModulePage moduleSlug="rulesacts" />} />
          <Route path="/actsrules" element={<PublicModulePage moduleSlug="actsrules" />} />
          <Route path="/acts" element={<PublicModulePage moduleSlug="acts" />} />
          <Route path="/rules" element={<PublicModulePage moduleSlug="rules" />} />
          <Route path="/admitcard/archive" element={<PublicModulePage moduleSlug="admitcard" initialArchive />} />
          <Route path="/admitcard" element={<PublicModulePage moduleSlug="admitcard" />} />
          <Route path="/student/archive" element={<PublicModulePage moduleSlug="student" initialArchive />} />
          <Route path="/student" element={<PublicModulePage moduleSlug="student" />} />
          <Route path="/timetable/archive" element={<PublicModulePage moduleSlug="timetable" initialArchive />} />
          <Route path="/timetable" element={<PublicModulePage moduleSlug="timetable" />} />
          <Route path="/syllabus/archive" element={<PublicModulePage moduleSlug="syllabus" initialArchive />} />
          <Route path="/syllabus" element={<PublicModulePage moduleSlug="syllabus" />} />
          <Route path="/results/archive" element={<PublicModulePage moduleSlug="results" initialArchive />} />
          <Route path="/results" element={<PublicModulePage moduleSlug="results" />} />
          <Route path="/academic/archive" element={<PublicModulePage moduleSlug="academic" initialArchive />} />
          <Route path="/academic" element={<PublicModulePage moduleSlug="academic" />} />
          <Route path="/modelpapers/archive" element={<PublicModulePage moduleSlug="modelpapers" initialArchive />} />
          <Route path="/modelpapers" element={<PublicModulePage moduleSlug="modelpapers" />} />
          <Route path="/model-papers/archive" element={<PublicModulePage moduleSlug="modelpapers" initialArchive />} />
          <Route path="/model-papers" element={<PublicModulePage moduleSlug="modelpapers" />} />
          <Route path="/modelpapers/archive" element={<PublicModulePage moduleSlug="modelpapers" initialArchive />} />
          <Route path="/modelpapers" element={<PublicModulePage moduleSlug="modelpapers" />} />
          <Route path="/video-gallery-view/:categoryId" element={<PublicModulePage moduleSlug="video" />} />
          <Route path="/video-gallery-view" element={<PublicModulePage moduleSlug="video" />} />
          <Route path="/video-gallery" element={<PublicModulePage moduleSlug="video" />} />
          <Route path="/video" element={<PublicModulePage moduleSlug="video" />} />
          <Route path="/video" element={<PublicModulePage moduleSlug="video" />} />
          <Route path="/photo-gallery" element={<PublicModulePage moduleSlug="photo-gallery" />} />
          <Route path="/photo-gallery-view/:categoryId" element={<PublicModulePage moduleSlug="photo-gallery" />} />
          <Route path="/photo-gallery-view" element={<PublicModulePage moduleSlug="photo-gallery" />} />
          <Route path="/services" element={<PublicModulePage moduleSlug="services" />} />
          <Route path="/service/:id" element={<PublicServicePage />} />
          <Route path="*" element={<PublicRouteRedirect />} />
        </Route>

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

        <Route path="/admin/*" element={<Navigate to="/login" replace />} />

        {/* Protected Admin Pages */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/admin/force-change-password"
            element={<ChangePassword />}
          />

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
              path="menu/3"
              element={<WebsiteSettingsManagement />}
            />
            <Route
              path="menu/3/add"
              element={<WebsiteSettingsAdd />}
            />
            <Route
              path="menu/3/edit/:id"
              element={<WebsiteSettingsEdit />}
            />
            <Route
              path="menu/3/remove"
              element={<WebsiteSettingsUploadClear />}
            />
            <Route
              path="menu/12"
              element={<ContactMasterManagement type="master-designations" />}
            />
            <Route
              path="menu/301"
              element={<ManageActivityManagement />}
            />
            <Route
              path="menu/297"
              element={<FrontUserManagement />}
            />
            <Route
              path="menu/297/:userId"
              element={<FrontUserDetails />}
            />
            <Route
              path="menu/301/activities/:outputId/:groupId/:outcomeId/:departmentId"
              element={<ActivityManagement />}
            />
            <Route
              path="menu/301/activities/:outputId/:groupId/:outcomeId/:departmentId/add"
              element={<ActivityForm />}
            />
            <Route
              path="menu/301/activities/:outputId/:groupId/:outcomeId/:departmentId/:activityId/edit"
              element={<ActivityForm />}
            />

            <Route
              path="dashboard"
              element={<Dashboard />}
            />

            {/* Front Menu: Menu Modules */}
            <Route path="menu/5" element={<PageManagement />} />
            <Route path="pages/new" element={<PageForm />} />
            <Route path="pages/:id/edit" element={<PageForm />} />
            <Route path="menu/14" element={<MenuModuleManagement />} />
            <Route
              path="menu/345"
              element={<PortalMaintenanceManagement />}
            />
            <Route
              path="menu/344"
              element={<ContactMasterManagement type="locations" />}
            />
            <Route
              path="menu/339"
              element={<ContactMasterManagement type="contact-categories" />}
            />
            <Route
              path="menu/338"
              element={<ContactMasterManagement type="contact-designations" />}
            />
            <Route
              path="menu/340"
              element={<ManageModuleManagement moduleKey="contact-board" />}
            />
            <Route
              path="menu/23"
              element={<ManageModuleManagement moduleKey="notice-board" />}
            />
            <Route
              path="menu/349"
              element={<ManageModuleManagement moduleKey="services" />}
            />
            <Route
              path="menu/363"
              element={<ManageModuleManagement moduleKey="events" />}
            />
            <Route
              path="menu/351"
              element={<ManageModuleManagement moduleKey="examination-services" />}
            />
            <Route
              path="menu/350"
              element={<ManageModuleManagement moduleKey="important-dates" />}
            />
            <Route
              path="menu/352"
              element={<ManageModuleManagement moduleKey="statistics" />}
            />
            <Route
              path="menu/343"
              element={<SocialLinksManagement />}
            />
            <Route
              path="menu/19"
              element={<ManageModuleManagement moduleKey="slider" />}
            />
            <Route
              path="menu/342"
              element={<ManageModuleManagement moduleKey="tender" />}
            />
            <Route
              path="menu/333"
              element={<ManageModuleManagement moduleKey="feedback" />}
            />
            <Route
              path="menu/360"
              element={<ManageModuleManagement moduleKey="explore-departments" />}
            />
            <Route
              path="menu/361"
              element={<ManageModuleManagement moduleKey="college-stats" />}
            />
            <Route
              path="menu/362"
              element={<ManageModuleManagement moduleKey="testimonials" />}
            />
            <Route
              path="menu/325"
              element={<ManageModuleManagement moduleKey="admin-news" />}
            />
            <Route
              path="menu/20"
              element={<ManageModuleManagement moduleKey="whats-new" />}
            />
            <Route
              path="menu/320"
              element={<ManageModuleManagement moduleKey="message-board" />}
            />
            <Route
              path="menu/330"
              element={<ManageModuleManagement moduleKey="important-websites" />}
            />
            <Route
              path="menu/331"
              element={<ManageModuleManagement moduleKey="important-links" />}
            />
            <Route
              path="menu/28"
              element={<ManageModuleManagement moduleKey="media-library" />}
            />
            <Route
              path="menu/27"
              element={<ManageModuleManagement moduleKey="user-manual" />}
            />
            <Route
              path="menu/332"
              element={<ManageModuleManagement moduleKey="rti" />}
            />
            <Route
              path="menu/323"
              element={<ManageModuleManagement moduleKey="acts-rules-category" />}
            />
            <Route
              path="menu/327"
              element={<ManageModuleManagement moduleKey="photo-gallery-category" />}
            />
            <Route
              path="menu/322"
              element={<ManageModuleManagement moduleKey="acts-rules" />}
            />
            <Route
              path="menu/353"
              element={<ManageModuleManagement moduleKey="admit-card" />}
            />
            <Route
              path="menu/326"
              element={<ManageModuleManagement moduleKey="photo-gallery" />}
            />
            <Route
              path="menu/354"
              element={<ManageModuleManagement moduleKey="time-table" />}
            />
            <Route
              path="menu/355"
              element={<ManageModuleManagement moduleKey="student-corner" />}
            />
            <Route
              path="menu/356"
              element={<ManageModuleManagement moduleKey="syllabus" />}
            />
            <Route
              path="menu/357"
              element={<ManageModuleManagement moduleKey="results" />}
            />
            <Route
              path="menu/358"
              element={<ManageModuleManagement moduleKey="academic" />}
            />
            <Route
              path="menu/359"
              element={<ManageModuleManagement moduleKey="model-papers" />}
            />
            <Route
              path="menu/328"
              element={<ManageModuleManagement moduleKey="video-gallery" />}
            />
            <Route
              path="menu/329"
              element={<ManageModuleManagement moduleKey="video-category" />}
            />
            <Route
              path="menu/335"
              element={<ManageModuleManagement moduleKey="reports-category" />}
            />
            <Route
              path="menu/337"
              element={<ManageModuleManagement moduleKey="reports" />}
            />
            <Route
              path="menu/321"
              element={<ManageModuleManagement moduleKey="circular-category" />}
            />
            <Route
              path="menu/319"
              element={<ManageModuleManagement moduleKey="circular" />}
            />
            <Route
              path="menu/21"
              element={<ManageModuleManagement moduleKey="downloads" />}
            />
            <Route
              path="manage-modules/contact-board/new"
              element={<ManageModuleForm moduleKey="contact-board" />}
            />
            <Route
              path="manage-modules/contact-board/:id/edit"
              element={<ManageModuleForm moduleKey="contact-board" />}
            />
            <Route
              path="manage-modules/notice-board/new"
              element={<ManageModuleForm moduleKey="notice-board" />}
            />
            <Route
              path="manage-modules/notice-board/:id/edit"
              element={<ManageModuleForm moduleKey="notice-board" />}
            />
            <Route
              path="manage-modules/services/new"
              element={<ManageModuleForm moduleKey="services" />}
            />
            <Route
              path="manage-modules/services/:id/edit"
              element={<ManageModuleForm moduleKey="services" />}
            />
            <Route
              path="manage-modules/events/new"
              element={<ManageModuleForm moduleKey="events" />}
            />
            <Route
              path="manage-modules/events/:id/edit"
              element={<ManageModuleForm moduleKey="events" />}
            />
            <Route
              path="manage-modules/examination-services/new"
              element={<ManageModuleForm moduleKey="examination-services" />}
            />
            <Route
              path="manage-modules/examination-services/:id/edit"
              element={<ManageModuleForm moduleKey="examination-services" />}
            />
            <Route
              path="manage-modules/important-dates/new"
              element={<ManageModuleForm moduleKey="important-dates" />}
            />
            <Route
              path="manage-modules/important-dates/:id/edit"
              element={<ManageModuleForm moduleKey="important-dates" />}
            />
            <Route
              path="manage-modules/statistics/new"
              element={<ManageModuleForm moduleKey="statistics" />}
            />
            <Route
              path="manage-modules/statistics/:id/edit"
              element={<ManageModuleForm moduleKey="statistics" />}
            />
            <Route
              path="manage-modules/slider/new"
              element={<ManageModuleForm moduleKey="slider" />}
            />
            <Route
              path="manage-modules/slider/:id/edit"
              element={<ManageModuleForm moduleKey="slider" />}
            />
            <Route
              path="manage-modules/tender/new"
              element={<ManageModuleForm moduleKey="tender" />}
            />
            <Route
              path="manage-modules/tender/:id/edit"
              element={<ManageModuleForm moduleKey="tender" />}
            />
            <Route
              path="manage-modules/explore-departments/new"
              element={<ManageModuleForm moduleKey="explore-departments" />}
            />
            <Route
              path="manage-modules/explore-departments/:id/edit"
              element={<ManageModuleForm moduleKey="explore-departments" />}
            />
            <Route
              path="manage-modules/college-stats/new"
              element={<ManageModuleForm moduleKey="college-stats" />}
            />
            <Route
              path="manage-modules/college-stats/:id/edit"
              element={<ManageModuleForm moduleKey="college-stats" />}
            />
            <Route
              path="manage-modules/testimonials/new"
              element={<ManageModuleForm moduleKey="testimonials" />}
            />
            <Route
              path="manage-modules/testimonials/:id/edit"
              element={<ManageModuleForm moduleKey="testimonials" />}
            />
            <Route
              path="manage-modules/admin-news/new"
              element={<ManageModuleForm moduleKey="admin-news" />}
            />
            <Route
              path="manage-modules/admin-news/:id/edit"
              element={<ManageModuleForm moduleKey="admin-news" />}
            />
            <Route
              path="manage-modules/whats-new/new"
              element={<ManageModuleForm moduleKey="whats-new" />}
            />
            <Route
              path="manage-modules/whats-new/:id/edit"
              element={<ManageModuleForm moduleKey="whats-new" />}
            />
            <Route
              path="manage-modules/message-board/new"
              element={<ManageModuleForm moduleKey="message-board" />}
            />
            <Route
              path="manage-modules/message-board/:id/edit"
              element={<ManageModuleForm moduleKey="message-board" />}
            />
            <Route
              path="manage-modules/important-websites/new"
              element={<ManageModuleForm moduleKey="important-websites" />}
            />
            <Route
              path="manage-modules/important-websites/:id/edit"
              element={<ManageModuleForm moduleKey="important-websites" />}
            />
            <Route
              path="manage-modules/important-links/new"
              element={<ManageModuleForm moduleKey="important-links" />}
            />
            <Route
              path="manage-modules/important-links/:id/edit"
              element={<ManageModuleForm moduleKey="important-links" />}
            />
            <Route
              path="manage-modules/media-library/new"
              element={<ManageModuleForm moduleKey="media-library" />}
            />
            <Route
              path="manage-modules/media-library/:id/edit"
              element={<ManageModuleForm moduleKey="media-library" />}
            />
            <Route
              path="manage-modules/user-manual/new"
              element={<ManageModuleForm moduleKey="user-manual" />}
            />
            <Route
              path="manage-modules/user-manual/:id/edit"
              element={<ManageModuleForm moduleKey="user-manual" />}
            />
            <Route
              path="manage-modules/rti/new"
              element={<ManageModuleForm moduleKey="rti" />}
            />
            <Route
              path="manage-modules/rti/:id/edit"
              element={<ManageModuleForm moduleKey="rti" />}
            />
            <Route
              path="manage-modules/acts-rules-category/new"
              element={<ManageModuleForm moduleKey="acts-rules-category" />}
            />
            <Route
              path="manage-modules/acts-rules-category/:id/edit"
              element={<ManageModuleForm moduleKey="acts-rules-category" />}
            />
            <Route
              path="manage-modules/acts-rules/new"
              element={<ManageModuleForm moduleKey="acts-rules" />}
            />
            <Route
              path="manage-modules/acts-rules/:id/edit"
              element={<ManageModuleForm moduleKey="acts-rules" />}
            />
            <Route
              path="manage-modules/admit-card/new"
              element={<ManageModuleForm moduleKey="admit-card" />}
            />
            <Route
              path="manage-modules/admit-card/:id/edit"
              element={<ManageModuleForm moduleKey="admit-card" />}
            />
            <Route
              path="manage-modules/photo-gallery-category/new"
              element={<ManageModuleForm moduleKey="photo-gallery-category" />}
            />
            <Route
              path="manage-modules/photo-gallery-category/:id/edit"
              element={<ManageModuleForm moduleKey="photo-gallery-category" />}
            />
            <Route
              path="manage-modules/photo-gallery/new"
              element={<ManageModuleForm moduleKey="photo-gallery" />}
            />
            <Route
              path="manage-modules/photo-gallery/:id/edit"
              element={<ManageModuleForm moduleKey="photo-gallery" />}
            />
            <Route
              path="manage-modules/student-corner/new"
              element={<ManageModuleForm moduleKey="student-corner" />}
            />
            <Route
              path="manage-modules/student-corner/:id/edit"
              element={<ManageModuleForm moduleKey="student-corner" />}
            />
            <Route
              path="manage-modules/time-table/new"
              element={<ManageModuleForm moduleKey="time-table" />}
            />
            <Route
              path="manage-modules/time-table/:id/edit"
              element={<ManageModuleForm moduleKey="time-table" />}
            />
            <Route
              path="manage-modules/syllabus/new"
              element={<ManageModuleForm moduleKey="syllabus" />}
            />
            <Route
              path="manage-modules/syllabus/:id/edit"
              element={<ManageModuleForm moduleKey="syllabus" />}
            />
            <Route
              path="manage-modules/results/new"
              element={<ManageModuleForm moduleKey="results" />}
            />
            <Route
              path="manage-modules/results/:id/edit"
              element={<ManageModuleForm moduleKey="results" />}
            />
            <Route
              path="manage-modules/academic/new"
              element={<ManageModuleForm moduleKey="academic" />}
            />
            <Route
              path="manage-modules/academic/:id/edit"
              element={<ManageModuleForm moduleKey="academic" />}
            />
            <Route
              path="manage-modules/model-papers/new"
              element={<ManageModuleForm moduleKey="model-papers" />}
            />
            <Route
              path="manage-modules/model-papers/:id/edit"
              element={<ManageModuleForm moduleKey="model-papers" />}
            />
            <Route
              path="manage-modules/video-gallery/new"
              element={<ManageModuleForm moduleKey="video-gallery" />}
            />
            <Route
              path="manage-modules/video-gallery/:id/edit"
              element={<ManageModuleForm moduleKey="video-gallery" />}
            />
            <Route
              path="manage-modules/video-category/new"
              element={<ManageModuleForm moduleKey="video-category" />}
            />
            <Route
              path="manage-modules/video-category/:id/edit"
              element={<ManageModuleForm moduleKey="video-category" />}
            />
            <Route
              path="manage-modules/reports-category/new"
              element={<ManageModuleForm moduleKey="reports-category" />}
            />
            <Route
              path="manage-modules/reports-category/:id/edit"
              element={<ManageModuleForm moduleKey="reports-category" />}
            />
            <Route
              path="manage-modules/reports/new"
              element={<ManageModuleForm moduleKey="reports" />}
            />
            <Route
              path="manage-modules/reports/:id/edit"
              element={<ManageModuleForm moduleKey="reports" />}
            />
            <Route
              path="manage-modules/circular-category/new"
              element={<ManageModuleForm moduleKey="circular-category" />}
            />
            <Route
              path="manage-modules/circular-category/:id/edit"
              element={<ManageModuleForm moduleKey="circular-category" />}
            />
            <Route
              path="manage-modules/circular/new"
              element={<ManageModuleForm moduleKey="circular" />}
            />
            <Route
              path="manage-modules/circular/:id/edit"
              element={<ManageModuleForm moduleKey="circular" />}
            />
            <Route
              path="manage-modules/downloads/new"
              element={<ManageModuleForm moduleKey="downloads" />}
            />
            <Route
              path="manage-modules/downloads/:id/edit"
              element={<ManageModuleForm moduleKey="downloads" />}
            />
            <Route path="menu-modules" element={<MenuModuleManagement />} />
            <Route path="menu-modules/new" element={<MenuModuleForm />} />
            <Route path="menu/15" element={<FrontMenuManagement initialLocation={1} />} />
            <Route path="menu/26" element={<FrontMenuManagement initialLocation={3} />} />
            <Route path="menu/16" element={<FrontMenuManagement initialLocation={2} />} />
            <Route path="front-menu" element={<FrontMenuManagement />} />
            <Route path="front-menu/new" element={<FrontMenuForm initialLocation={1} />} />
            <Route path="front-menu/top/new" element={<FrontMenuForm initialLocation={1} />} />
            <Route path="front-menu/footer/new" element={<FrontMenuForm initialLocation={2} />} />
            <Route path="front-menu/side/new" element={<FrontMenuForm initialLocation={3} />} />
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

            <Route
              path="menu/29"
              element={<ManageLogs />}
            />
            <Route
              path="logs"
              element={<ManageLogs />}
            />

            {/* User & Role Mapping Details */}
            <Route
              path="user-role-mapping/:userId"
              element={<UserRoleMappingDetails />}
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
            <Route
              path="change-password"
              element={<ChangePassword />}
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

        </Routes>
      </Suspense>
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
