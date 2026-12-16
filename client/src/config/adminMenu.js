
import {
  LayoutDashboard,
  Folder,
  FileText,
  Settings,
  Users,
  Activity,
  ClipboardList,
  History,
  Globe,
} from "lucide-react";

export const adminMenuItems = [
  {
    id: 1,
    label: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },

  {
    id: 2,
    label: "Admin Master",
    icon: Folder,
    children: [
      { id: 7, label: "Admin Menu", controller: "manage/Adminmenu" },
      { id: 6, label: "Role Management", controller: "manage/Userprivilege" },
      { id: 8, label: "Access List", controller: "manage/Accesslist" },
      { id: 9, label: "Assign User Access", controller: "manage/Acl" },
    ],
  },

  {
    id: 13,
    label: "Front Menu",
    icon: Folder,
    children: [
      { id: 14, label: "Menu Modules", controller: "manage/Menumodule" },
      { id: 15, label: "Top Menu", controller: "manage/Frontmenu" },
      {
        id: 26,
        label: "Side Menu",
        controller: "manage/Frontmenu",
        action: "sideMenu",
      },
      {
        id: 16,
        label: "Bottom Menu",
        controller: "manage/Frontmenu",
        action: "bottomMenu",
      },
    ],
  },

  {
    id: 5,
    label: "Manage Page",
    path: "/admin/menu/5",
    icon: FileText,
    controller: "manage/Page",
  },

  {
    id: 324,
    label: "Manage Modules",
    icon: Folder,
    children: [
      { id: 345, label: "Portal Maintenance", controller: "manage/Maintanencemode" },
      { id: 344, label: "Manage Location", controller: "manage/Location" },
      { id: 339, label: "Contact Category", controller: "manage/Contactcategory" },
      { id: 338, label: "Contact Designation", controller: "manage/Contactdesignation" },
      { id: 340, label: "Contact Board", controller: "manage/Contactboard" },
      { id: 23, label: "Notice Board", controller: "manage/Noticeboard" },
      { id: 349, label: "Services", controller: "manage/Services" },
      { id: 363, label: "Events", controller: "manage/Events" },
      { id: 351, label: "Examination Services", controller: "manage/Examinationservices" },
      { id: 350, label: "Important Dates", controller: "manage/Importantdates" },
      { id: 352, label: "Statistics", controller: "manage/Statistics" },
      { id: 325, label: "Whats New", controller: "manage/News" },
      { id: 332, label: "RTI", controller: "manage/Rti" },
      { id: 323, label: "Acts Rules Category", controller: "manage/Rulesactscategory" },
      { id: 353, label: "Admit Card", controller: "manage/Admitcard" },
      { id: 354, label: "Time Table", controller: "manage/Timetable" },
      { id: 322, label: "Acts And Rules", controller: "manage/Rulesacts" },
      { id: 355, label: "Student Corner", controller: "manage/Student" },
      { id: 327, label: "Photo Gallery Category", controller: "manage/Gallerycategorymaster" },
      { id: 356, label: "Syllabus", controller: "manage/Syllabus" },
      { id: 326, label: "Photo Gallery", controller: "manage/Gallerymaster" },
      { id: 329, label: "Video Category", controller: "manage/Videocategory" },
      { id: 357, label: "Results", controller: "manage/Results" },
      { id: 328, label: "Video Gallery", controller: "manage/Videogallery" },
      { id: 358, label: "Academic", controller: "manage/Academic" },
      { id: 334, label: "Special Project Category", controller: "manage/Specialprojectcategory" },
      { id: 359, label: "Model Papers", controller: "manage/Modelpapers" },
      { id: 336, label: "Specialproject", controller: "manage/Specialproject" },
      { id: 335, label: "Reports Category", controller: "manage/Reportscategory" },
      { id: 337, label: "Reports", controller: "manage/Reports" },
      { id: 321, label: "Circular Category", controller: "manage/Circularcategorymaster" },
      { id: 319, label: "Manage Circular", controller: "manage/Circular" },
      { id: 21, label: "Downloads", controller: "manage/Downloads" },
      { id: 20, label: "Whatsnew", controller: "manage/Whatsnew" },
      { id: 320, label: "Message Board", controller: "manage/Messageboard" },
      { id: 330, label: "Important Website", controller: "manage/Importantwebsite" },
      { id: 331, label: "Importantlink", controller: "manage/Importantlink" },
      { id: 28, label: "Media Library", controller: "manage/Media" },
      { id: 27, label: "User Manual", controller: "manage/Usermanual" },
      { id: 19, label: "Manage Slider", controller: "manage/Slider" },
      { id: 342, label: "Manage Tender", controller: "manage/Tender" },
      { id: 333, label: "Feedback", controller: "manage/Feedback" },
      { id: 360, label: "Explore Departments", controller: "manage/Exploredepartments" },
      { id: 361, label: "College Stats", controller: "manage/Collegestats" },
      { id: 362, label: "Testimonials", controller: "manage/Testimonials" },
    ],
  },

  {
    id: 10,
    label: "Setting & Configuration",
    icon: Settings,
    children: [
      { id: 3, label: "Website Setting", controller: "manage/Settings" },
    ],
  },

  {
    id: 11,
    label: "Masters",
    icon: ClipboardList,
    children: [
      { id: 12, label: "Designation", controller: "manage/Designation" },
    ],
  },

  {
    id: 24,
    label: "Manage Dept User",
    icon: Users,
    children: [
      { id: 4, label: "Manage User", controller: "manage/User" },
      { id: 25, label: "User & Role Mapping", controller: "manage/UserRoleMapping" },
    ],
  },

  {
    id: 301,
    label: "Manage Activity",
    path: "/admin/menu/301",
    icon: Activity,
    controller: "manage/Departmentactivity",
  },

  {
    id: 296,
    label: "Front User",
    icon: Users,
    children: [
      { id: 297, label: "View User", controller: "manage/Frontuser" },
    ],
  },

  {
    id: 29,
    label: "Manage Log",
    path: "/admin/menu/29",
    icon: History,
    controller: "manage/Log",
  },

  {
    id: 22,
    label: "Manage Notice Board",
    path: "/admin/menu/22",
    icon: ClipboardList,
  },

  {
    id: 343,
    label: "Social Links",
    path: "/admin/menu/343",
    icon: Globe,
    controller: "manage/Social",
  },
];

// Flatten the menu tree into a single list
export const flatAdminMenuItems = adminMenuItems.flatMap((item) => [
  item,
  ...(item.children || []).map((child) => ({
    ...child,
    parentId: item.id,
    parentLabel: item.label,
  })),
]);

// Find a menu item using its ID
export function getAdminMenuItemById(id) {
  return flatAdminMenuItems.find((item) => String(item.id) === String(id));
}

// Find a parent menu containing a child
export function getAdminMenuParentById(id) {
  return adminMenuItems.find((item) =>
    item.children?.some((child) => String(child.id) === String(id))
  );
}
