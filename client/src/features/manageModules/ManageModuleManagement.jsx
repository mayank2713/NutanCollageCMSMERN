import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Eye, Pencil, Plus, RotateCw, Search, Trash2 } from "lucide-react";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import {
  deleteManageModuleRecord,
  fetchManageModuleOptions,
  fetchManageModuleRecords,
  permanentlyDeleteManageModuleRecord,
  restoreManageModuleRecord,
  updateManageModuleOrder,
} from "../../services/manageModuleService";
import {
  getPublicAssetPath,
  getSafePublicLink,
} from "../public-website/utils/publicSiteUtils";
import "../../styles/menu-module.css";
import "../../styles/manage-module-management.css";

const PAGE_SIZE = 10;

const MODULES = {
  "contact-board": {
    title: "Contact Board",
    menuId: 340,
    columns: ["Name (English)", "Name (Hindi)", "Category", "Designation", "Location", "Phone", "Status", "Audit"],
    searchPlaceholder: "Search name, email or contact...",
  },
  "notice-board": {
    title: "Notice Board",
    menuId: 23,
    columns: ["Title (English)", "Title (Hindi)", "Published", "Archive Date", "Alert", "Attachment", "Status", "Audit"],
    searchPlaceholder: "Search notice title...",
  },
  "acts-rules-category": {
    title: "Acts Rules Category",
    menuId: 323,
    showOrder: false,
    columns: ["Category (English)", "Category (Hindi)", "Status", "Audit"],
    searchPlaceholder: "Search category name...",
  },
  "photo-gallery-category": {
    title: "Photo Gallery Category",
    menuId: 327,
    showOrder: false,
    columns: ["Category (English)", "Category (Hindi)", "Status", "Audit"],
    searchPlaceholder: "Search category name...",
  },
  "video-category": {
    title: "Video Category",
    menuId: 329,
    showOrder: false,
    columns: ["Category (English)", "Category (Hindi)", "Status", "Audit"],
    searchPlaceholder: "Search category name...",
  },
  "reports-category": {
    title: "Reports Category",
    menuId: 335,
    showOrder: false,
    columns: ["Category (English)", "Category (Hindi)", "Status", "Audit"],
    searchPlaceholder: "Search category name...",
  },
  "circular-category": {
    title: "Circular Category",
    menuId: 321,
    showOrder: false,
    columns: ["Category (English)", "Category (Hindi)", "Status", "Audit"],
    searchPlaceholder: "Search category name...",
  },
  reports: {
    title: "Reports",
    menuId: 337,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Category", "Published", "Archive Date", "Attachment", "Status", "Audit"],
    searchPlaceholder: "Search report title...",
  },
  circular: {
    title: "Manage Circular",
    menuId: 319,
    orderField: "order_preference",
    columns: ["Circular No.", "Subject (English)", "Subject (Hindi)", "Category", "Circular Date", "Archive Date", "Attachment", "Status", "Audit"],
    searchPlaceholder: "Search circular number or subject...",
  },
  downloads: {
    title: "Downloads",
    menuId: 21,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Link Type", "Archive Date", "Link", "Status", "Audit"],
    searchPlaceholder: "Search download title...",
  },
  "acts-rules": {
    title: "Acts And Rules",
    menuId: 322,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Category", "Published", "Archive Date", "Attachment", "Status", "Audit"],
    searchPlaceholder: "Search Acts and Rules title...",
  },
  "admit-card": {
    title: "Admit Card",
    menuId: 353,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Link Type", "Archive Date", "Link", "Status", "Audit"],
    searchPlaceholder: "Search Admit Card title...",
  },
  "photo-gallery": {
    title: "Photo Gallery",
    menuId: 326,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Category", "Image", "Status", "Audit"],
    searchPlaceholder: "Search photo title...",
  },
  "video-gallery": {
    title: "Video Gallery",
    menuId: 328,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Category", "Type", "Link", "Publish Date", "Homepage Default", "Status", "Audit"],
    searchPlaceholder: "Search video title...",
  },
  "student-corner": {
    title: "Student Corner",
    menuId: 355,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Link Type", "Archive Date", "Link", "Status", "Audit"],
    searchPlaceholder: "Search Student Corner title...",
  },
  "time-table": {
    title: "Time Table",
    menuId: 354,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Link Type", "Archive Date", "Link", "Status", "Audit"],
    searchPlaceholder: "Search Time Table title...",
  },
  syllabus: {
    title: "Syllabus",
    menuId: 356,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Link Type", "Archive Date", "Link", "Status", "Audit"],
    searchPlaceholder: "Search Syllabus title...",
  },
  results: {
    title: "Results",
    menuId: 357,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Link Type", "Archive Date", "Link", "Status", "Audit"],
    searchPlaceholder: "Search Results title...",
  },
  academic: {
    title: "Academic",
    menuId: 358,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Link Type", "Archive Date", "Link", "Status", "Audit"],
    searchPlaceholder: "Search Academic title...",
  },
  "model-papers": {
    title: "Model Papers",
    menuId: 359,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Link Type", "Archive Date", "Link", "Status", "Audit"],
    searchPlaceholder: "Search Model Papers title...",
  },
  services: {
    title: "Quick Services",
    menuId: 349,
    columns: ["Title (English)", "Title (Hindi)", "Icon", "Link", "Status", "Audit"],
    searchPlaceholder: "Search service title or link...",
  },
  events: {
    title: "Events",
    menuId: 363,
    columns: ["Title (English)", "Title (Hindi)", "Start Date", "Venue", "What's New", "Status", "Audit"],
    searchPlaceholder: "Search event title or venue...",
  },
  "examination-services": {
    title: "Examination Services",
    menuId: 351,
    orderField: "sort_order",
    columns: ["Title (English)", "Title (Hindi)", "Icon", "URL", "Status", "Audit"],
    searchPlaceholder: "Search service title or content...",
  },
  "important-dates": {
    title: "Important Dates",
    menuId: 350,
    orderField: "sort_order",
    columns: ["Title (English)", "Title (Hindi)", "Link", "Status", "Audit"],
    searchPlaceholder: "Search feature title or content...",
  },
  "social-links": {
    title: "Social Links",
    menuId: 343,
    showOrder: false,
    showStatusFilter: false,
    columns: ["Name", "Icon", "Link"],
    searchPlaceholder: "Search social link name or URL...",
  },
  slider: {
    title: "Manage Slider",
    menuId: 19,
    showOrder: false,
    deletePermanently: true,
    columns: ["Title (English)", "Title (Hindi)", "Category", "Image", "Status", "Audit"],
    searchPlaceholder: "Search slider title...",
  },
  tender: {
    title: "Manage Tender",
    menuId: 342,
    orderField: "order_preference",
    columns: ["NIT Number", "Title (English)", "Title (Hindi)", "Issue Date", "Last Date", "Status", "Audit"],
    searchPlaceholder: "Search tender title or NIT number...",
  },
  feedback: {
    title: "Feedback",
    menuId: 333,
    readOnly: true,
    showStatusFilter: false,
    showOrder: false,
    columns: ["Name", "Email", "Mobile", "Subject", "Type", "Message", "Created Date"],
    searchPlaceholder: "Search by name or email...",
  },
  "explore-departments": {
    title: "Explore Departments",
    menuId: 360,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Badge", "Students", "Faculty", "Status", "Audit"],
    searchPlaceholder: "Search department title...",
  },
  "college-stats": {
    title: "College Stats",
    menuId: 361,
    orderField: "sort_order",
    columns: ["Title (English)", "Title (Hindi)", "Count", "Icon", "Status", "Audit"],
    searchPlaceholder: "Search College Stats title or count...",
  },
  testimonials: {
    title: "Testimonials",
    menuId: 362,
    orderField: "sort_order",
    columns: ["Name (English)", "Name (Hindi)", "Course", "Rating", "Photo", "Status", "Audit"],
    searchPlaceholder: "Search testimonial name or course...",
  },
  statistics: {
    title: "Statistics",
    menuId: 352,
    orderField: "sort_order",
    columns: ["Title (English)", "Title (Hindi)", "Count", "Icon", "Status", "Audit"],
    searchPlaceholder: "Search statistic title or count...",
  },
  "admin-news": {
    title: "Admin News",
    menuId: 325,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Published", "Archive Date", "Type", "Alert", "Status", "Audit"],
    searchPlaceholder: "Search news title or description...",
  },
  "whats-new": {
    title: "What's New",
    menuId: 20,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Archive Date", "Attachment", "Alert", "Status", "Audit"],
    searchPlaceholder: "Search What's New title...",
  },
  "message-board": {
    title: "Message Board",
    menuId: 320,
    showOrder: false,
    columns: ["Name (English)", "Name (Hindi)", "Designation", "Attachment", "Status", "Audit"],
    searchPlaceholder: "Search message name or designation...",
  },
  "important-websites": {
    title: "Important Website",
    menuId: 330,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "URL", "Image", "Slider", "Status", "Audit"],
    searchPlaceholder: "Search website title or URL...",
  },
  "important-links": {
    title: "Important Links",
    menuId: 331,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "URL", "Alert", "Status", "Audit"],
    searchPlaceholder: "Search link title or URL...",
  },
  "media-library": {
    title: "Media Library",
    menuId: 28,
    showOrder: false,
    columns: ["Title (English)", "Title (Hindi)", "Media File", "Status", "Audit"],
    searchPlaceholder: "Search media title or filename...",
  },
  "user-manual": {
    title: "User Manual",
    menuId: 27,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Type", "Link / Document", "Status", "Audit"],
    searchPlaceholder: "Search manual title...",
  },
  rti: {
    title: "RTI",
    menuId: 332,
    orderField: "order_preference",
    columns: ["Title (English)", "Title (Hindi)", "Archive Date", "Attachment", "Status", "Audit"],
    searchPlaceholder: "Search RTI title...",
  },
};

function formatDate(value, includeTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    ...(includeTime ? { timeStyle: "short" } : {}),
  }).format(date);
}

function statusLabel(status) {
  return Number(status) === 1 ? "Published" : "Pending";
}

function attachmentLink(moduleKey, record) {
  if (!record.attachment) return null;
  const directory = moduleKey === "events"
    ? "events"
    : moduleKey === "photo-gallery"
      ? "gallery"
      : moduleKey === "video-gallery"
        ? "videogallery"
        : moduleKey === "important-websites"
          ? "impweb"
          : moduleKey === "media-library"
            ? "media"
            : moduleKey === "user-manual"
              ? "user_manual"
              : "files";
  return getPublicAssetPath(`uploads/${directory}`, record.attachment);
}

function thumbnailLink(record) {
  return record.thumbnail ? getPublicAssetPath("uploads/news", record.thumbnail) : null;
}

function AuditCell({ record }) {
  return (
    <span className="manage-module-audit">
      {record.edited_name || record.admin_name || "—"}
      <small>{formatDate(record.edit_date || record.updated_date || record.added_date || record.created_date, true)}</small>
    </span>
  );
}
function RecordCells({ moduleKey, record }) {
  const link = attachmentLink(moduleKey, record);
  if (moduleKey === "contact-board") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.category?.category_en || "—"}</td>
        <td>{record.designation?.designation_en || "—"}</td>
        <td>{record.location_detail?.location_name_en || "—"}</td>
        <td>{record.phone_number || record.contact_number || "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "video-gallery") {
    const url = Number(record.type) === 2
      ? getSafePublicLink(record.url)
      : link;
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.category?.cat_title_en || "—"}</td>
        <td>{Number(record.type) === 1 ? "Local MP4" : "Video URL"}</td>
        <td>{url ? <a href={url} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td>{formatDate(record.publishdateext)}</td>
        <td>{Number(record.is_default) === 1 ? "Yes" : "No"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "photo-gallery") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.category?.cat_title_en || "—"}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (["student-corner", "time-table", "syllabus", "results", "academic", "model-papers"].includes(moduleKey)) {
    const url = Number(record.link_type) === 2
      ? getSafePublicLink(record.url)
      : link;
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{Number(record.link_type) === 1 ? "File" : "URL"}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{url ? <a href={url} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "notice-board") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{formatDate(record.publish_date)}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{Number(record.is_alert) === 1 ? "Yes" : "No"}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "acts-rules-category") {
    return (
      <>
        <td>{record.cat_title_en}</td>
        <td>{record.cat_title_hi}</td>
        <td><StatusBadge status={record.cat_status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "photo-gallery-category") {
    return (
      <>
        <td>{record.cat_title_en}</td>
        <td>{record.cat_title_hi}</td>
        <td><StatusBadge status={record.cat_status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "video-category") {
    return (
      <>
        <td>{record.cat_title_en}</td>
        <td>{record.cat_title_hi}</td>
        <td><StatusBadge status={record.cat_status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "reports-category" || moduleKey === "circular-category") {
    return (
      <>
        <td>{record.cat_title_en}</td>
        <td>{record.cat_title_hi}</td>
        <td><StatusBadge status={record.cat_status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "reports") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.category?.cat_title_en || "—"}</td>
        <td>{formatDate(record.publishdateext)}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "circular") {
    return (
      <>
        <td>{record.order_no}</td>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.category?.cat_title_en || "—"}</td>
        <td>{formatDate(record.order_date)}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "downloads") {
    const downloadLink = Number(record.link_type) === 2
      ? getSafePublicLink(record.url)
      : link;
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{Number(record.link_type) === 1 ? "PDF" : "URL"}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{downloadLink ? <a href={downloadLink} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "acts-rules") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.category?.cat_title_en || "—"}</td>
        <td>{formatDate(record.publishdateext)}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "admit-card") {
    const url = record.link_type === 2 || record.link_type === "2"
      ? getSafePublicLink(record.url)
      : link;
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{Number(record.link_type) === 1 ? "PDF" : "URL"}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{url ? <a href={url} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "services") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td><i className={record.icon_class} aria-hidden="true" /> {record.icon_class}</td>
        <td className="manage-module-link-cell">{record.link}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "events") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{formatDate(record.event_start_date, true)}</td>
        <td>{record.venue_en || record.venue_hi || "—"}</td>
        <td>{Number(record.is_new) === 1 ? "Yes" : "No"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "examination-services") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.icon_class || "—"}</td>
        <td className="manage-module-link-cell">{record.url || "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "important-dates") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td className="manage-module-link-cell">{record.link || "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "social-links") {
    return (
      <>
        <td>{record.name}</td>
        <td><i className={record.location} aria-hidden="true" /> {record.location}</td>
        <td className="manage-module-link-cell">
          {record.link ? (
            <a href={record.link} target="_blank" rel="noreferrer">Open link</a>
          ) : "—"}
        </td>
      </>
    );
  }
  if (moduleKey === "slider") {
    const image = record.attachment_english
      ? getPublicAssetPath("uploads/slider", record.attachment_english)
      : null;
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.category?.cat_title_en || record.cat_id}</td>
        <td>{image ? <a href={image} target="_blank" rel="noreferrer">Open image</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "tender") {
    return (
      <>
        <td>{record.nit_no}</td>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{formatDate(record.issue_date)}</td>
        <td>{formatDate(record.last_date)}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "feedback") {
    return (
      <>
        <td>{record.feedback_name}</td>
        <td>{record.feedback_email}</td>
        <td>{record.feedback_mobile}</td>
        <td>{record.feedback_subject}</td>
        <td>{Number(record.feedback_type) === 1 ? "Feedback" : "Contact"}</td>
        <td>{record.feedback_message}</td>
        <td>{formatDate(record.feedback_date, true)}</td>
      </>
    );
  }
  if (moduleKey === "explore-departments") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.badge_text_en || "—"}</td>
        <td>{record.students_count || "—"}</td>
        <td>{record.faculty_count || "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "college-stats") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.count_value}</td>
        <td><i className={record.icon_class} aria-hidden="true" /> {record.icon_class}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "testimonials") {
    const image = record.image
      ? getPublicAssetPath("uploads/testimonials", record.image)
      : null;
    return (
      <>
        <td>{record.student_name_en}</td>
        <td>{record.student_name_hi}</td>
        <td>{record.course_en || record.course_hi || "—"}</td>
        <td>{record.rating} Stars</td>
        <td>{image ? <a href={image} target="_blank" rel="noreferrer">Open photo</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "statistics") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.count_value}</td>
        <td><i className={record.icon_class} aria-hidden="true" /> {record.icon_class}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "admin-news") {
    const thumb = thumbnailLink(record);
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{formatDate(record.publishdateext)}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{Number(record.type) === 1 ? "Link" : "Attachment"}</td>
        <td>{Number(record.is_alert) === 1 ? "Yes" : "No"}</td>
        <td>
          <StatusBadge status={record.status} />
          {thumb && <a className="manage-module-thumbnail-link" href={thumb} target="_blank" rel="noreferrer">Thumbnail</a>}
        </td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "whats-new") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td>{Number(record.is_alert) === 1 ? "Yes" : "No"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "message-board") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{record.designation_en || record.designation_hi || "—"}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "important-websites") {
    const url = getSafePublicLink(record.url);
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{url ? <a href={url} target="_blank" rel="noreferrer">{record.url}</a> : "—"}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td>{Number(record.is_slide) === 1 ? "Yes" : "No"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "important-links") {
    const url = getSafePublicLink(record.url);
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{url ? <a href={url} target="_blank" rel="noreferrer">{record.url}</a> : "—"}</td>
        <td>{Number(record.is_alert) === 1 ? "Yes" : "No"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "media-library") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">{record.attachment}</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "user-manual") {
    const url = Number(record.type) === 1
      ? getSafePublicLink(record.url)
      : link;
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{Number(record.type) === 1 ? "URL" : "Attachment"}</td>
        <td>{url ? <a href={url} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  if (moduleKey === "rti") {
    return (
      <>
        <td>{record.title_en}</td>
        <td>{record.title_hi}</td>
        <td>{formatDate(record.archive_exp_date)}</td>
        <td>{link ? <a href={link} target="_blank" rel="noreferrer">Open</a> : "—"}</td>
        <td><StatusBadge status={record.status} /></td>
        <td><AuditCell record={record} /></td>
      </>
    );
  }
  return (
    <>
      <td>{record.title_en}</td>
      <td>{record.title_hi}</td>
      <td>{formatDate(record.event_start_date, true)}</td>
      <td>{record.venue_en || record.venue_hi || "—"}</td>
      <td>{Number(record.is_new) === 1 ? "Yes" : "No"}</td>
      <td><StatusBadge status={record.status} /></td>
      <td><AuditCell record={record} /></td>
    </>
  );
}

function StatusBadge({ status }) {
  return (
    <span className={`manage-module-status ${Number(status) === 1 ? "is-published" : "is-pending"}`}>
      {statusLabel(status)}
    </span>
  );
}

function DetailDialog({ moduleKey, record, onClose }) {
  if (!record) return null;
  const link = attachmentLink(moduleKey, record);
  const values = Object.entries(record).filter(([key, value]) =>
    !["_id", "__v", "admin_name", "edited_name", "category", "designation", "location_detail"].includes(key) &&
    value !== null && value !== undefined && value !== ""
  );
  return (
    <div className="manage-module-dialog-backdrop" onMouseDown={onClose}>
      <section
        className="manage-module-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-module-detail-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <h2 id="manage-module-detail-title">View {MODULES[moduleKey].title}</h2>
          <button type="button" aria-label="Close details" onClick={onClose}>×</button>
        </header>
        <dl>
          {values.map(([key, value]) => (
            <div key={key}>
              <dt>{key.replaceAll("_", " ")}</dt>
              <dd>
                {value instanceof Date || key.endsWith("_date")
                  ? formatDate(value, key.includes("start"))
                  : typeof value === "object"
                    ? JSON.stringify(value)
                    : String(value)}
              </dd>
            </div>
          ))}
          {link && (
            <div>
              <dt>Attachment</dt>
              <dd><a href={link} target="_blank" rel="noreferrer">Open attachment</a></dd>
            </div>
          )}
        </dl>
        <footer>
          <Button type="button" variant="secondary" onClick={onClose}>Close</Button>
        </footer>
      </section>
    </div>
  );
}

export default function ManageModuleManagement({ moduleKey }) {
  const navigate = useNavigate();
  const location = useLocation();
  const config = MODULES[moduleKey] || MODULES["contact-board"];
  const [records, setRecords] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [type, setType] = useState("");
  const [permissions, setPermissions] = useState({
    canCreate: false,
    canEdit: false,
    canRecycle: false,
    canDelete: false,
  });
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(location.state?.notice || "");
  const [selectedRecord, setSelectedRecord] = useState(null);

  const query = useMemo(() => ({
    page,
    limit: PAGE_SIZE,
    search,
    status,
    includeDeleted,
    ...(moduleKey === "user-manual" ? { type } : {}),
    ...(moduleKey === "contact-board" ? { categoryId, locationId } : {}),
    ...(["acts-rules", "reports", "circular", "photo-gallery", "video-gallery", "slider"].includes(moduleKey) ? { categoryId } : {}),
  }), [categoryId, includeDeleted, locationId, moduleKey, page, search, status, type]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetchManageModuleRecords(moduleKey, query);
      setRecords(response.data.data || []);
      setPagination(response.data.pagination || { page: 1, total: 0, totalPages: 0 });
      setPermissions(response.data.permissions || {});
    } catch (requestError) {
      setRecords([]);
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          `Unable to load ${config.title.toLowerCase()}.`
      );
    } finally {
      setLoading(false);
    }
  }, [config.title, moduleKey, query]);

  useEffect(() => {
    // Loading remote records is the purpose of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    let active = true;
    fetchManageModuleOptions(moduleKey)
      .then((response) => {
        if (!active) return;
        setPermissions(response.data.data?.permissions || {});
        setCategories(response.data.data?.categories || []);
        if (moduleKey === "contact-board") {
          setLocations(response.data.data?.locations || []);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
            "Unable to load module filters."
          );
        }
      });
    return () => {
      active = false;
    };
  }, [moduleKey]);

  useEffect(() => {
    if (!location.state?.notice) return;
    navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setCategoryId("");
    setLocationId("");
    setType("");
    setPage(1);
  };

  const runAction = async (record, action) => {
    const label = action === "delete"
      ? "Move this record to the Recycle Bin?"
      : "Permanently delete this record? This cannot be undone.";
    if (action !== "restore" && !window.confirm(label)) return;
    setBusyId(record.id);
    setError("");
    setSuccess("");
    try {
      if (action === "delete") await deleteManageModuleRecord(moduleKey, record.id);
      if (action === "restore") await restoreManageModuleRecord(moduleKey, record.id);
      if (action === "permanent") {
        await permanentlyDeleteManageModuleRecord(moduleKey, record.id);
      }
      setSuccess(
        action === "delete"
          ? "Record moved to Recycle Bin."
          : action === "restore"
            ? "Record restored successfully."
            : "Record permanently deleted."
      );
      await loadRecords();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to complete this record action."
      );
    } finally {
      setBusyId(null);
    }
  };

  const saveOrder = async (record, value) => {
    const order = Number(value);
    if (!Number.isSafeInteger(order) || order < 1) {
      setError("Order must be a positive whole number.");
      return;
    }
    setBusyId(record.id);
    setError("");
    setSuccess("");
    try {
      const response = await updateManageModuleOrder(moduleKey, record.id, order);
      setSuccess(response.data.message || "Order successfully updated.");
      await loadRecords();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to update the display order."
      );
    } finally {
      setBusyId(null);
    }
  };

  const actionButtons = (record) => (
    <div className="menu-module-row-actions">
      <button
        type="button"
        className="manage-module-view"
        onClick={() => setSelectedRecord(record)}
        aria-label={`View record ${record.id}`}
      >
        <Eye size={14} aria-hidden="true" /> View
      </button>
      {config.readOnly ? null : config.deletePermanently ? (
        permissions.canDelete && (
          <button
            type="button"
            className="menu-module-delete"
            onClick={() => runAction(record, "permanent")}
            disabled={busyId === record.id}
          >
            <Trash2 size={14} aria-hidden="true" /> Delete permanently
          </button>
        )
      ) : (
      includeDeleted && permissions.canRecycle ? (
        <>
          <button
            type="button"
            className="manage-module-restore"
            onClick={() => runAction(record, "restore")}
            disabled={busyId === record.id}
          >
            Restore
          </button>
          {permissions.canDelete && <button
            type="button"
            className="menu-module-delete"
            onClick={() => runAction(record, "permanent")}
            disabled={busyId === record.id}
          >
            Delete permanently
          </button>}
        </>
      ) : (
        <>
          {permissions.canEdit && <button
            type="button"
            className="menu-module-edit"
            onClick={() => navigate(`/admin/manage-modules/${moduleKey}/${record.id}/edit`)}
          >
            <Pencil size={14} aria-hidden="true" /> Edit
          </button>}
          {permissions.canRecycle && <button
            type="button"
            className="menu-module-delete"
            onClick={() => runAction(record, "delete")}
            disabled={busyId === record.id}
          >
            <Trash2 size={14} aria-hidden="true" /> Delete
          </button>}
        </>
      ))}
    </div>
  );

  return (
    <ModulePageLayout>
      <div className="menu-module-page manage-module-page">
        <ModulePageHeader
          title={config.title}
          description="Manage published content, uploaded files, ordering, and recycle-bin records."
          actions={
            <div className="menu-module-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={loadRecords}
                disabled={loading}
                icon={<RotateCw size={15} aria-hidden="true" />}
              >
                Refresh
              </Button>
              {!config.readOnly && permissions.canCreate && <Button
                type="button"
                onClick={() => navigate(`/admin/manage-modules/${moduleKey}/new`)}
                icon={<Plus size={16} aria-hidden="true" />}
              >
                Add {config.title}
              </Button>}
            </div>
          }
        />
        {error && <div className="menu-module-alert error" role="alert">{error}</div>}
        {success && <div className="menu-module-alert success" role="status">{success}</div>}

        <section className="menu-module-card">
          <div className="menu-module-card-heading manage-module-card-heading">
            <div>
              <h2>{includeDeleted ? "Recycle Bin" : `${config.title} List`}</h2>
              <p>{pagination.total} record(s) found</p>
            </div>
            <form className="manage-module-filters" onSubmit={submitSearch}>
              <label className="visually-hidden" htmlFor="manage-module-search">Search records</label>
              <input
                id="manage-module-search"
                className="menu-module-search"
                type="search"
                value={searchInput}
                placeholder={config.searchPlaceholder}
                onChange={(event) => setSearchInput(event.target.value)}
              />
              {config.showStatusFilter !== false && (
                <>
                  <label className="visually-hidden" htmlFor="manage-module-status">Filter by status</label>
                  <select
                    id="manage-module-status"
                    value={status}
                    onChange={(event) => {
                      setPage(1);
                      setStatus(event.target.value);
                    }}
                  >
                    <option value="">All statuses</option>
                    <option value="1">Published</option>
                    <option value="0">Pending</option>
                  </select>
                </>
              )}
              {["contact-board", "acts-rules", "reports", "circular", "photo-gallery", "video-gallery", "slider"].includes(moduleKey) && (
                <>
                  <label className="visually-hidden" htmlFor="manage-module-category">Filter by category</label>
                  <select
                    id="manage-module-category"
                    value={categoryId}
                    onChange={(event) => {
                      setPage(1);
                      setCategoryId(event.target.value);
                    }}
                  >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                      <option key={category.cat_id} value={category.cat_id}>
                        {category.category_en || category.cat_title_en}
                      </option>
                    ))}
                  </select>
                </>
              )}
              {moduleKey === "contact-board" && (
                <>
                  <label className="visually-hidden" htmlFor="manage-module-location">Filter by location</label>
                  <select
                    id="manage-module-location"
                    value={locationId}
                    onChange={(event) => {
                      setPage(1);
                      setLocationId(event.target.value);
                    }}
                  >
                    <option value="">All locations</option>
                    {locations.map((item) => (
                      <option key={item.id} value={item.id}>{item.location_name_en}</option>
                    ))}
                  </select>
                </>
              )}
              {moduleKey === "user-manual" && (
                <>
                  <label className="visually-hidden" htmlFor="manage-module-type">Filter by type</label>
                  <select
                    id="manage-module-type"
                    value={type}
                    onChange={(event) => {
                      setPage(1);
                      setType(event.target.value);
                    }}
                  >
                    <option value="">All manual types</option>
                    <option value="1">URL</option>
                    <option value="2">Attachment</option>
                  </select>
                </>
              )}
              <Button type="submit" variant="secondary" aria-label="Search">
                <Search size={16} aria-hidden="true" />
              </Button>
              <Button type="button" variant="secondary" onClick={clearFilters}>Clear</Button>
            </form>
          </div>

          {permissions.canRecycle && <div className="manage-module-recycle-toggle">
            <button
              type="button"
              onClick={() => {
                setIncludeDeleted((current) => !current);
                setPage(1);
                setSuccess("");
              }}
            >
              {includeDeleted ? "Show active records" : "Open Recycle Bin"}
            </button>
          </div>}

          {loading ? (
            <div className="menu-module-state" role="status">Loading {config.title}...</div>
          ) : records.length === 0 ? (
            <div className="menu-module-state">
              {includeDeleted ? "Recycle Bin is empty." : `No ${config.title} records found.`}
            </div>
          ) : (
            <div className="menu-module-table-wrapper">
              <table className="menu-module-table manage-module-table">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    {config.showOrder !== false && <th scope="col">Order</th>}
                    {config.columns.map((column) => <th key={column} scope="col">{column}</th>)}
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td>{record.id}</td>
                      {config.showOrder !== false && (
                        <td>
                          {!includeDeleted && (
                            <input
                              className="manage-module-order"
                              type="number"
                              min="1"
                              defaultValue={record[config.orderField || "order_preference"] || 1}
                              aria-label={`Display order for record ${record.id}`}
                              onBlur={(event) => {
                                if (Number(event.target.value) !== Number(record[config.orderField || "order_preference"] || 1)) {
                                  void saveOrder(record, event.target.value);
                                }
                              }}
                              disabled={busyId === record.id}
                            />
                          )}
                          {includeDeleted ? "—" : null}
                        </td>
                      )}
                      <RecordCells moduleKey={moduleKey} record={record} />
                      <td>{actionButtons(record)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pagination.totalPages > 1 && (
            <div className="menu-module-pagination">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
      <DetailDialog
        moduleKey={moduleKey}
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />
    </ModulePageLayout>
  );
}
