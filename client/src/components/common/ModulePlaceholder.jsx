
import { useParams } from "react-router-dom";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";

const menuNames = {
  2: "Admin Master",
  3: "Website Setting",
  4: "Manage User",
  5: "Manage Page",
  6: "Role Management",
  7: "Admin Menu",
  8: "Access List",
  9: "Assign User Access",
  10: "Setting & Configuration",
  11: "Masters",
  12: "Designation",
  13: "Front Menu",
  14: "Menu Modules",
  15: "Top Menu",
  16: "Bottom Menu",
  19: "Manage Slider",
  20: "Whatsnew",
  21: "Downloads",
  22: "Manage Notice Board",
  23: "Notice Board",
  24: "Manage Dept User",
  25: "User & Role Mapping",
  26: "Side Menu",
  27: "User Manual",
  28: "Media Library",
  29: "Manage Log",
  296: "Front User",
  297: "View User",
  301: "Manage Activity",
  319: "Manage Circular",
  320: "Message Board",
  321: "Circular Category",
  322: "Acts And Rules",
  323: "Acts Rules Category",
  324: "Manage Modules",
  325: "Whats New",
  326: "Photo Gallery",
  327: "Photo Gallery Category",
  328: "Video Gallery",
  329: "Video Category",
  330: "Important Website",
  331: "Importantlink",
  332: "RTI",
  333: "Feedback",
  334: "Special Project Category",
  335: "Reports Category",
  336: "Specialproject",
  337: "Reports",
  338: "Contact Designation",
  339: "Contact Category",
  340: "Contact Board",
  342: "Manage Tender",
  343: "Social Links",
  344: "Manage Location",
  345: "Portal Maintenance",
  349: "Services",
  350: "Important Dates",
  351: "Examination Services",
  352: "Statistics",
  353: "Admit Card",
  354: "Time Table",
  355: "Student Corner",
  356: "Syllabus",
  357: "Results",
  358: "Academic",
  359: "Model Papers",
  360: "Explore Departments",
  361: "College Stats",
  362: "Testimonials",
  363: "Events",
};

function ModulePlaceholder() {
  const { menuId } = useParams();

  const pageTitle = menuNames[menuId] || "CMS Module";

  return (
    <div className="module-page">
      <ModulePageHeader
        title={pageTitle}
        description={`Manage ${pageTitle} in NutanCollage CMS.`}
      />

      <ModulePageLayout>
        <h3>{pageTitle}</h3>

        <p>
          This module is registered in the CMS navigation.
          Its functionality will be implemented in the next development stage.
        </p>
      </ModulePageLayout>
    </div>
  );
}

export default ModulePlaceholder;
