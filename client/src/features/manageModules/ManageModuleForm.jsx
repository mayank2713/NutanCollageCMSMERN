import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import RichTextEditor from "../../components/common/RichTextEditor";
import {
  createManageModuleRecord,
  fetchManageModuleOptions,
  fetchManageModuleRecord,
  updateManageModuleRecord,
} from "../../services/manageModuleService";
import { getPublicAssetPath } from "../public-website/utils/publicSiteUtils";
import "../../styles/menu-module.css";
import "../../styles/manage-module-management.css";

const MODULES = {
  "contact-board": {
    title: "Contact Board",
    panel: "Contact Information",
    fields: [
      "category", "designation", "location", "title_hi", "title_en",
      "email_address", "phone_number", "contact_number", "res_phone_number",
      "attachment", "status",
    ],
  },
  "notice-board": {
    title: "Notice Board",
    panel: "Notice Information",
    fields: [
      "title_hi", "title_en", "description_hi", "description_en", "attachment",
      "archive_date", "publish_date", "is_alert", "status",
    ],
  },
  "acts-rules-category": {
    title: "Acts Rules Category",
    menuId: 323,
    panel: "Category Information",
    fields: ["cat_title_hi", "cat_title_en", "status"],
  },
  "reports-category": {
    title: "Reports Category",
    menuId: 335,
    panel: "Category Information",
    fields: ["cat_title_hi", "cat_title_en", "status"],
  },
  "circular-category": {
    title: "Circular Category",
    menuId: 321,
    panel: "Category Information",
    fields: ["cat_title_hi", "cat_title_en", "status"],
  },
  reports: {
    title: "Reports",
    menuId: 337,
    panel: "Report Information",
    fields: ["category", "title_hi", "title_en", "attachment", "archive_date", "publish_date", "status"],
  },
  circular: {
    title: "Manage Circular",
    menuId: 319,
    panel: "Circular Information",
    fields: ["category", "order_no", "title_hi", "title_en", "attachment", "order_date", "archive_date", "is_alert", "publish_date", "status"],
  },
  downloads: {
    title: "Downloads",
    menuId: 21,
    panel: "Download Information",
    fields: ["title_hi", "title_en", "link_type", "attachment", "url", "archive_date", "status"],
  },
  "photo-gallery-category": {
    title: "Photo Gallery Category",
    menuId: 327,
    panel: "Category Information",
    fields: ["cat_title_hi", "cat_title_en", "status"],
  },
  "video-category": {
    title: "Video Category",
    menuId: 329,
    panel: "Category Information",
    fields: ["cat_title_hi", "cat_title_en", "status"],
  },
  "acts-rules": {
    title: "Acts And Rules",
    menuId: 322,
    panel: "Acts and Rules Information",
    fields: ["category", "title_hi", "title_en", "attachment", "archive_date", "is_new", "publish_date", "status"],
  },
  "admit-card": {
    title: "Admit Card",
    menuId: 353,
    panel: "Admit Card Information",
    fields: ["title_hi", "title_en", "link_type", "attachment", "url", "archive_date", "status"],
  },
  "photo-gallery": {
    title: "Photo Gallery",
    menuId: 326,
    panel: "Photo Gallery Information",
    fields: ["category", "title_hi", "title_en", "attachment", "status"],
  },
  "video-gallery": {
    title: "Video Gallery",
    menuId: 328,
    panel: "Video Gallery Information",
    fields: [
      "category", "title_hi", "title_en", "type", "url", "attachment",
      "publish_date", "is_default", "status",
    ],
  },
  "student-corner": {
    title: "Student Corner",
    menuId: 355,
    panel: "Student Corner Information",
    fields: ["title_hi", "title_en", "link_type", "attachment", "url", "archive_date", "status"],
  },
  "time-table": {
    title: "Time Table",
    menuId: 354,
    panel: "Time Table Information",
    fields: ["title_hi", "title_en", "link_type", "attachment", "url", "archive_date", "status"],
  },
  syllabus: {
    title: "Syllabus",
    menuId: 356,
    panel: "Syllabus Information",
    fields: ["title_hi", "title_en", "link_type", "attachment", "url", "archive_date", "status"],
  },
  results: {
    title: "Results",
    menuId: 357,
    panel: "Results Information",
    fields: ["title_hi", "title_en", "link_type", "attachment", "url", "archive_date", "status"],
  },
  academic: {
    title: "Academic",
    menuId: 358,
    panel: "Academic Information",
    fields: ["title_hi", "title_en", "link_type", "attachment", "url", "archive_date", "status"],
  },
  "model-papers": {
    title: "Model Papers",
    menuId: 359,
    panel: "Model Papers Information",
    fields: ["title_hi", "title_en", "link_type", "attachment", "url", "archive_date", "is_new", "status"],
  },
  services: {
    title: "Quick Services",
    panel: "Service Information",
    fields: [
      "title_hi", "title_en", "description_hi", "description_en",
      "icon_class", "link", "status",
    ],
  },
  events: {
    title: "Events",
    panel: "Event Information",
    fields: [
      "title_hi", "title_en", "venue_hi", "venue_en", "description_hi",
      "description_en", "event_start_date", "event_end_date", "attachment",
      "status", "is_new", "archive_date",
    ],
  },
  "examination-services": {
    title: "Examination Services",
    menuId: 351,
    panel: "Examination Service Information",
    fields: [
      "title_hi", "title_en", "content_hi", "content_en", "icon_class", "url", "status",
    ],
  },
  "important-dates": {
    title: "Important Dates",
    menuId: 350,
    panel: "Feature Information",
    fields: [
      "title_hi", "title_en", "content_hi", "content_en", "icon_class", "link", "status",
    ],
  },
  "social-links": {
    title: "Social Links",
    menuId: 343,
    panel: "Social Link Information",
    fields: ["link"],
  },
  slider: {
    title: "Manage Slider",
    menuId: 19,
    panel: "Slider Information",
    fields: [
      "category", "title_hi", "title_en", "desc_hi", "desc_en",
      "attachment_english", "url", "status",
    ],
  },
  tender: {
    title: "Manage Tender",
    menuId: 342,
    panel: "Tender Information",
    fields: [
      "nit_no", "title_hi", "title_en", "remark_hi", "remark_en", "applylink",
      "attachment1", "attachment2", "attachment3", "attachment4", "attachment5",
      "corrigendum1", "corrigendum2", "corrigendum3", "corrigendum4", "corrigendum5",
      "issue_date", "last_date", "archive_date", "publish_date", "is_alert",
      "is_new", "status",
    ],
  },
  "explore-departments": {
    title: "Explore Departments",
    menuId: 360,
    panel: "Department Information",
    fields: [
      "title_hi", "title_en", "badge_text_hi", "badge_text_en", "icon",
      "description_hi", "description_en", "features_hi", "features_en",
      "students_count", "faculty_count", "link", "image", "status",
    ],
  },
  "college-stats": {
    title: "College Stats",
    menuId: 361,
    panel: "College Statistics Information",
    fields: ["title_hi", "title_en", "count_value", "icon_class", "status"],
  },
  testimonials: {
    title: "Testimonials",
    menuId: 362,
    panel: "Testimonial Information",
    fields: [
      "student_name_hi", "student_name_en", "course_hi", "course_en",
      "feedback_hi", "feedback_en", "image", "rating", "status",
    ],
  },
  statistics: {
    title: "Statistics",
    menuId: 352,
    panel: "Statistics Information",
    fields: ["title_hi", "title_en", "count_value", "icon_class", "status"],
  },
  "admin-news": {
    title: "Admin News",
    menuId: 325,
    panel: "News Information",
    fields: [
      "title_hi", "title_en", "description_hi", "description_en", "is_new",
      "type", "link", "attachment", "thumbnail", "is_alert", "archive_date",
      "publish_date", "status",
    ],
  },
  "whats-new": {
    title: "What's New",
    menuId: 20,
    panel: "What's New Information",
    fields: [
      "title_hi", "title_en", "attachment", "attachment_hi", "attachment_en",
      "archive_date", "is_alert", "is_archive", "status",
    ],
  },
  "message-board": {
    title: "Message Board",
    menuId: 320,
    panel: "Message Information",
    fields: [
      "heading_hi", "heading_en", "title_hi", "title_en", "designation_hi",
      "designation_en", "experience", "experience_text_hi", "experience_text_en",
      "message_hi", "message_en", "attachment", "signature", "status",
    ],
  },
  "important-websites": {
    title: "Important Website",
    menuId: 330,
    panel: "Website Information",
    fields: ["title_hi", "title_en", "url", "attachment", "is_slide", "status"],
  },
  "important-links": {
    title: "Important Links",
    menuId: 331,
    panel: "Link Information",
    fields: ["title_hi", "title_en", "url", "is_alert", "status"],
  },
  "media-library": {
    title: "Media Library",
    menuId: 28,
    panel: "Media Information",
    fields: ["title_hi", "title_en", "attachment", "status"],
  },
  "user-manual": {
    title: "User Manual",
    menuId: 27,
    panel: "Manual Information",
    fields: ["title_hi", "title_en", "type", "attachment", "url", "status"],
  },
  rti: {
    title: "RTI",
    menuId: 332,
    panel: "RTI Information",
    fields: ["title_hi", "title_en", "attachment", "archive_date", "status"],
  },
};

const emptyForm = {
  cat_id: "",
  order_no: "",
  cat_title_hi: "",
  cat_title_en: "",
  d_id: "",
  location: "",
  title_hi: "",
  title_en: "",
  email_address: "",
  phone_number: "",
  contact_number: "",
  res_phone_number: "",
  description_hi: "",
  description_en: "",
  desc_hi: "",
  desc_en: "",
  badge_text_hi: "",
  badge_text_en: "",
  features_hi: "",
  features_en: "",
  students_count: "",
  faculty_count: "",
  student_name_hi: "",
  student_name_en: "",
  course_hi: "",
  course_en: "",
  feedback_hi: "",
  feedback_en: "",
  rating: "5",
  nit_no: "",
  remark_hi: "",
  remark_en: "",
  applylink: "",
  issue_date: "",
  last_date: "",
  attachment1: "",
  attachment2: "",
  attachment3: "",
  attachment4: "",
  attachment5: "",
  corrigendum1: "",
  corrigendum2: "",
  corrigendum3: "",
  corrigendum4: "",
  corrigendum5: "",
  heading_hi: "",
  heading_en: "",
  designation_hi: "",
  designation_en: "",
  message_hi: "",
  message_en: "",
  experience: "35+",
  experience_text_hi: "उत्कृष्टता के वर्ष",
  experience_text_en: "Years of Excellence",
  archive_date: "",
  publish_date: "",
  order_date: "",
  type: "1",
  link_type: "1",
  is_alert: "0",
  icon_class: "",
  link: "",
  url: "",
  count_value: "",
  venue_hi: "",
  venue_en: "",
  event_start_date: "",
  event_end_date: "",
  is_new: false,
  is_default: false,
  is_archive: false,
  is_slide: false,
  status: "0",
};

function dateInputValue(value, includeTime = false) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(includeTime
      ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
      : {}),
  }).format(date);
  return includeTime ? parts.replace(" ", "T") : parts;
}

function toFormValues(record) {
  const recordStatus = record.status ?? record.cat_status;
  return {
    ...emptyForm,
    ...record,
    title_hi: String(record.title_hi ?? record.cat_title_hi ?? ""),
    title_en: String(record.title_en ?? record.cat_title_en ?? ""),
    cat_title_hi: String(record.cat_title_hi ?? ""),
    cat_title_en: String(record.cat_title_en ?? ""),
    description_hi: String(record.description_hi ?? ""),
    description_en: String(record.description_en ?? ""),
    desc_hi: String(record.desc_hi ?? ""),
    desc_en: String(record.desc_en ?? ""),
    badge_text_hi: String(record.badge_text_hi ?? ""),
    badge_text_en: String(record.badge_text_en ?? ""),
    features_hi: String(record.features_hi ?? ""),
    features_en: String(record.features_en ?? ""),
    students_count: String(record.students_count ?? ""),
    faculty_count: String(record.faculty_count ?? ""),
    student_name_hi: String(record.student_name_hi ?? ""),
    student_name_en: String(record.student_name_en ?? ""),
    course_hi: String(record.course_hi ?? ""),
    course_en: String(record.course_en ?? ""),
    feedback_hi: String(record.feedback_hi ?? ""),
    feedback_en: String(record.feedback_en ?? ""),
    rating: String(record.rating || 5),
    nit_no: String(record.nit_no ?? ""),
    remark_hi: String(record.remark_hi ?? ""),
    remark_en: String(record.remark_en ?? ""),
    applylink: String(record.applylink ?? ""),
    icon_class: String(record.icon_class ?? ""),
    link: String(record.link ?? ""),
    cat_id: String(record.cat_id || ""),
    d_id: String(record.d_id || ""),
    location: String(record.location || ""),
    status: String(Number(recordStatus) === 1 ? 1 : 0),
    is_alert: String(Number(record.is_alert) === 1 ? 1 : 0),
    is_new: Number(record.is_new) === 1,
    is_default: Number(record.is_default) === 1,
    is_archive: Number(record.is_archive) === 1,
    is_slide: Number(record.is_slide) === 1,
    type: String(record.type || 1),
    link_type: String(record.link_type || 1),
    url: String(record.url ?? record.desc_url ?? ""),
    archive_date: dateInputValue(record.archive_exp_date),
    publish_date: dateInputValue(record.publishdateext || record.publish_date),
    order_date: dateInputValue(record.order_date),
    issue_date: dateInputValue(record.issue_date),
    last_date: dateInputValue(record.last_date),
    event_start_date: dateInputValue(record.event_start_date, true),
    event_end_date: dateInputValue(record.event_end_date),
  };
}

function fieldLabel(field, moduleKey) {
  const labels = {
    title_hi: "Title / Name (Hindi)",
    title_en: "Title / Name (English)",
    cat_title_hi: "Category Name (Hindi)",
    cat_title_en: "Category Name (English)",
    order_no: "Circular Number",
    order_date: "Circular Date",
    content_hi: "Content (Hindi)",
    content_en: "Content (English)",
    description_hi: "Description (Hindi)",
    description_en: "Description (English)",
    desc_hi: "Slider Description (Hindi)",
    desc_en: "Slider Description (English)",
    badge_text_hi: "Badge Text (Hindi)",
    badge_text_en: "Badge Text (English)",
    features_hi: "Features (Hindi)",
    features_en: "Features (English)",
    students_count: "Students Count",
    faculty_count: "Faculty Count",
    student_name_hi: "Student Name (Hindi)",
    student_name_en: "Student Name (English)",
    course_hi: "Course / Department (Hindi)",
    course_en: "Course / Department (English)",
    feedback_hi: "Feedback / Quote (Hindi)",
    feedback_en: "Feedback / Quote (English)",
    rating: "Rating",
    nit_no: "NIT Number",
    remark_hi: "Remark (Hindi)",
    remark_en: "Remark (English)",
    applylink: "Apply Link",
    issue_date: "Issue Date",
    last_date: "Last Date",
    attachment_english: "English / Desktop Image",
    image: "Image",
    attachment1: "Attachment / Notice 1",
    attachment2: "Attachment / Notice 2",
    attachment3: "Attachment / Notice 3",
    attachment4: "Attachment / Notice 4",
    attachment5: "Attachment / Notice 5",
    corrigendum1: "Corrigendum / Amendment 1",
    corrigendum2: "Corrigendum / Amendment 2",
    corrigendum3: "Corrigendum / Amendment 3",
    corrigendum4: "Corrigendum / Amendment 4",
    corrigendum5: "Corrigendum / Amendment 5",
    email_address: "Email Address",
    phone_number: "Phone Number",
    contact_number: "Contact Number",
    res_phone_number: "Address",
    archive_date: "Archive Date",
    publish_date: "Published / Issued Date",
    is_alert: "Is Alert / New",
    icon_class: "Icon Class",
    link: "Link",
    url: "URL",
    count_value: "Count Value",
    type: "Type",
    link_type: "Link Type",
    thumbnail: "Thumbnail Image",
    venue_hi: "Venue (Hindi)",
    venue_en: "Venue (English)",
    event_start_date: "Start Date & Time",
    event_end_date: "End Date",
    is_new: moduleKey === "admin-news"
      ? "Is in Latest News"
      : moduleKey === "model-papers"
        ? "Mark as New"
        : "Show in What's New",
    is_default: "Default Homepage Video",
    status: "Status",
    attachment: "Attachment / Photo",
    attachment_hi: "Hindi Attachment",
    attachment_en: "English Attachment",
    signature: "Signature Image",
    heading_hi: "Section Heading (Hindi)",
    heading_en: "Section Heading (English)",
    designation_hi: "Designation (Hindi)",
    designation_en: "Designation (English)",
    experience: "Experience",
    experience_text_hi: "Experience Label (Hindi)",
    experience_text_en: "Experience Label (English)",
    message_hi: "Message (Hindi)",
    message_en: "Message (English)",
    is_archive: "Mark as Archived",
    is_slide: "Show in Website Slider",
  };
  return labels[field] || field;
}

export default function ManageModuleForm({ moduleKey }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const config = MODULES[moduleKey];
  const editing = Boolean(id);
  const [form, setForm] = useState(emptyForm);
  const [initialForm, setInitialForm] = useState(emptyForm);
  const [record, setRecord] = useState(null);
  const [categories, setCategories] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [locations, setLocations] = useState([]);
  const [permissions, setPermissions] = useState({ canSetStatus: false });
  const [file, setFile] = useState(null);
  const [files, setFiles] = useState({});
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadForm() {
      setLoading(true);
      setError("");
      try {
        const recordResponse = editing
          ? await fetchManageModuleRecord(moduleKey, id)
          : null;
        const currentRecord = recordResponse?.data?.data || null;
        if (
          editing &&
          (!currentRecord || String(currentRecord.id) !== String(id))
        ) {
          throw new Error(`${config.title} record #${id} was not found.`);
        }
        const values = currentRecord ? toFormValues(currentRecord) : emptyForm;
        const optionsResponse = await fetchManageModuleOptions(
          moduleKey,
          currentRecord?.cat_id ? { categoryId: currentRecord.cat_id } : {}
        );
        if (!active) return;
        setRecord(currentRecord);
        setForm(values);
        setInitialForm(values);
        setPermissions(optionsResponse.data.data?.permissions || { canSetStatus: false });
        setCategories(optionsResponse.data.data?.categories || []);
        setDesignations(optionsResponse.data.data?.designations || []);
        setLocations(optionsResponse.data.data?.locations || []);
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              `Unable to load ${config.title.toLowerCase()}.`
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadForm();
    return () => {
      active = false;
    };
  }, [config.title, editing, id, moduleKey]);

  const attachmentDirectory = moduleKey === "events"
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
              : moduleKey === "slider"
                ? "slider"
                : moduleKey === "testimonials"
                  ? "testimonials"
                  : moduleKey === "explore-departments"
                    ? "exploredepartments"
              : "files";
  const existingAttachment = record?.attachment
    ? getPublicAssetPath(`uploads/${attachmentDirectory}`, record.attachment)
    : "";
  const existingThumbnail = record?.thumbnail
    ? getPublicAssetPath("uploads/news", record.thumbnail)
    : "";
  const selectedFilePreview = useMemo(
    () => file && file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
    [file]
  );
  const selectedThumbnailPreview = useMemo(
    () => thumbnailFile ? URL.createObjectURL(thumbnailFile) : "",
    [thumbnailFile]
  );

  useEffect(() => {
    return () => {
      if (selectedFilePreview) URL.revokeObjectURL(selectedFilePreview);
      if (selectedThumbnailPreview) URL.revokeObjectURL(selectedThumbnailPreview);
    };
  }, [selectedFilePreview, selectedThumbnailPreview]);

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleCategoryChange = async (event) => {
    const categoryId = event.target.value;
    setForm((current) => ({ ...current, cat_id: categoryId, d_id: "" }));
    setError("");
    try {
      const response = await fetchManageModuleOptions(
        moduleKey,
        categoryId ? { categoryId } : {}
      );
      setDesignations(response.data.data?.designations || []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to load designations."
      );
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (editing && !permissions.canEdit) {
      setError("Editing records is not available for this submodule.");
      return;
    }
    if (!editing && !permissions.canCreate) {
      setError("Creating records is not available for this submodule.");
      return;
    }
    setSaving(true);
    setError("");
    const payload = new FormData();
    for (const [field, value] of Object.entries(form)) {
      if (["is_new", "is_default", "is_archive", "is_slide"].includes(field)) {
        payload.append(field, value ? "1" : "0");
      } else if (field !== "status" || permissions.canSetStatus) {
        payload.append(field, String(value ?? ""));
      }
    }
    if (file) payload.append("attachment", file);
    for (const [field, selectedFile] of Object.entries(files)) {
      if (selectedFile) payload.append(field, selectedFile);
    }
    if (thumbnailFile) payload.append("thumbnail", thumbnailFile);

    try {
      if (editing) {
        await updateManageModuleRecord(moduleKey, id, payload);
      } else {
        await createManageModuleRecord(moduleKey, payload);
      }
      navigate(`/admin/menu/${MODULES[moduleKey].menuId}`, {
        replace: true,
        state: { notice: `${config.title} ${editing ? "updated" : "added"} successfully.` },
      });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          `Unable to save ${config.title.toLowerCase()}.`
      );
    } finally {
      setSaving(false);
    }
  };

  const fileRestrictions = moduleKey === "contact-board"
    ? "JPEG or PNG, up to 300 KB."
    : moduleKey === "downloads"
      ? "PDF only, up to 25 MB."
    : moduleKey === "admit-card"
      ? "PDF only, up to 25 MB."
      : moduleKey === "video-gallery"
        ? "MP4 only, up to 10 MB."
      : moduleKey === "model-papers"
        ? "PDF, JPEG or PNG, up to 5 MB."
      : moduleKey === "slider"
        ? "JPG, JPEG or PNG, up to 500 KB."
      : moduleKey === "testimonials" || moduleKey === "explore-departments"
        ? "JPG, JPEG, PNG or WEBP, up to 5 MB."
      : moduleKey === "tender"
        ? "PDF, JPG, JPEG or PNG, up to 25 MB."
      : moduleKey === "photo-gallery"
        ? "JPG, JPEG or PNG, up to 2 MB."
      : moduleKey === "message-board"
        ? "JPG, JPEG, PNG or WEBP, up to 5 MB."
      : moduleKey === "important-websites"
        ? "JPG, JPEG or PNG, up to 100 KB."
      : moduleKey === "media-library"
        ? "JPG, JPEG, PNG, PDF, DOC or XLS, up to 10 MB."
      : moduleKey === "user-manual"
        ? "PDF, JPEG or PNG, up to 5 MB."
      : ["notice-board", "whats-new", "admin-news", "rti", "acts-rules", "reports", "circular"].includes(moduleKey)
      ? "PDF, JPEG or PNG, up to 25 MB."
      : ["student-corner", "time-table", "syllabus", "results", "academic"].includes(moduleKey)
        ? "PDF, JPEG or PNG, up to 25 MB."
      : "JPEG, PNG or GIF, up to 2 MB.";

  const renderInput = (field) => {
    if (moduleKey === "video-gallery" && field === "publish_date" && !permissions.canSetStatus) {
      return null;
    }
    if (moduleKey === "video-gallery" && field === "type") {
      return (
        <fieldset className="menu-module-field" key={field}>
          <legend>{fieldLabel(field, moduleKey)} <span>*</span></legend>
          <label>
            <input
              type="radio"
              name="video-type"
              value="1"
              checked={form.type === "1"}
              onChange={(event) => setField("type", event.target.value)}
            />
            Local MP4
          </label>
          <label>
            <input
              type="radio"
              name="video-type"
              value="2"
              checked={form.type === "2"}
              onChange={(event) => setField("type", event.target.value)}
            />
            Video URL
          </label>
        </fieldset>
      );
    }
    if (moduleKey === "admin-news" && field === "type") {
      return (
        <fieldset className="menu-module-field" key={field}>
          <legend>{fieldLabel(field, moduleKey)} <span>*</span></legend>
          <label>
            <input
              type="radio"
              name="news-type"
              value="1"
              checked={form.type === "1"}
              onChange={(event) => setField("type", event.target.value)}
            />
            Link
          </label>
          <label>
            <input
              type="radio"
              name="news-type"
              value="2"
              checked={form.type === "2"}
              onChange={(event) => setField("type", event.target.value)}
            />
            Attachment
          </label>
        </fieldset>
      );
    }
    if (moduleKey === "admin-news" && field === "link" && form.type !== "1") {
      return null;
    }
    if (moduleKey === "admin-news" && field === "attachment" && form.type !== "2") {
      return null;
    }
    if (moduleKey === "user-manual" && field === "attachment" && form.type !== "2") {
      return null;
    }
    if (moduleKey === "user-manual" && field === "url" && form.type !== "1") {
      return null;
    }
    if (moduleKey === "user-manual" && field === "type") {
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor="module-manual-type">{fieldLabel(field, moduleKey)} <span>*</span></label>
          <select
            id="module-manual-type"
            value={form.type}
            onChange={(event) => setField("type", event.target.value)}
            required
          >
            <option value="1">URL</option>
            <option value="2">Attachment</option>
          </select>
        </div>
      );
    }
    if (moduleKey === "video-gallery" && field === "attachment" && form.type !== "1") {
      return null;
    }
    if (moduleKey === "video-gallery" && field === "url" && form.type !== "2") {
      return null;
    }
    if (["admit-card", "student-corner", "time-table", "syllabus", "results", "academic", "model-papers", "downloads"].includes(moduleKey) && field === "link_type") {
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor="module-link-type">{fieldLabel(field, moduleKey)} <span>*</span></label>
          <select
            id="module-link-type"
            value={form.link_type}
            onChange={(event) => setField("link_type", event.target.value)}
            required
          >
            <option value="1">PDF Upload</option>
            <option value="2">URL</option>
          </select>
        </div>
      );
    }
    if (["admit-card", "student-corner", "time-table", "syllabus", "results", "academic", "model-papers", "downloads"].includes(moduleKey) && field === "attachment" && form.link_type !== "1") {
      return null;
    }
    if (["admit-card", "student-corner", "time-table", "syllabus", "results", "academic", "model-papers", "downloads"].includes(moduleKey) && field === "url" && form.link_type !== "2") {
      return null;
    }
    if (field === "category") {
      if (moduleKey === "acts-rules") {
        return (
          <div className="menu-module-field" key={field}>
            <label htmlFor="module-category">Category <span>*</span></label>
            <select
              id="module-category"
              value={form.cat_id}
              onChange={(event) => setField("cat_id", event.target.value)}
              required
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.cat_id} value={category.cat_id}>
                  {category.cat_title_en}
                </option>
              ))}
            </select>
          </div>
        );
      }
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor="module-category">Category <span>*</span></label>
          <select
            id="module-category"
            value={form.cat_id}
            onChange={["photo-gallery", "video-gallery"].includes(moduleKey)
              ? (event) => setField("cat_id", event.target.value)
              : handleCategoryChange}
            required
          >
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.cat_id} value={category.cat_id}>
                {category.category_en || category.cat_title_en}
              </option>
            ))}
          </select>
        </div>
      );
    }
    if (field === "designation") {
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor="module-designation">Designation <span>*</span></label>
          <select
            id="module-designation"
            value={form.d_id}
            onChange={(event) => setField("d_id", event.target.value)}
            required
            disabled={!form.cat_id}
          >
            <option value="">Select designation</option>
            {designations.map((designation) => (
              <option key={designation.d_id} value={designation.d_id}>
                {designation.designation_en}
              </option>
            ))}
          </select>
        </div>
      );
    }
    if (field === "location") {
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor="module-location">Location <span>*</span></label>
          <select
            id="module-location"
            value={form.location}
            onChange={(event) => setField("location", event.target.value)}
            required
          >
            <option value="">Select location</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.location_name_en}
              </option>
            ))}
          </select>
        </div>
      );
    }
    if (field === "content_hi" || field === "content_en") {
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor={`module-${field}`}>{fieldLabel(field, moduleKey)} <span>*</span></label>
          <textarea
            id={`module-${field}`}
            value={form[field]}
            onChange={(event) => setField(field, event.target.value)}
            required
            rows={4}
          />
        </div>
      );
    }
    if (field === "message_hi" || field === "message_en") {
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor={`module-${field}`}>{fieldLabel(field, moduleKey)}</label>
          <textarea
            id={`module-${field}`}
            value={form[field]}
            onChange={(event) => setField(field, event.target.value)}
            rows={5}
          />
        </div>
      );
    }
    if (
      ["description_hi", "description_en", "desc_hi", "desc_en",
        "feedback_hi", "feedback_en", "remark_hi", "remark_en"].includes(field)
    ) {
      const richText =
        moduleKey === "events" ||
        moduleKey === "admin-news" ||
        moduleKey === "explore-departments";
      if (richText) {
        return (
          <div className="manage-module-field-wide" key={field}>
            <RichTextEditor
              label={fieldLabel(field, moduleKey)}
              value={form[field]}
              onChange={(value) => setField(field, value)}
              required={
                moduleKey === "admin-news" ||
                moduleKey === "explore-departments"
              }
            />
          </div>
        );
      }
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor={`module-${field}`}>{fieldLabel(field, moduleKey)}{(moduleKey === "services" || moduleKey === "explore-departments" || moduleKey === "testimonials") && <span> *</span>}</label>
          <textarea
            id={`module-${field}`}
            value={form[field]}
            onChange={(event) => setField(field, event.target.value)}
            required={
              moduleKey === "services" ||
              moduleKey === "admin-news" ||
              (moduleKey === "explore-departments" &&
                ["description_hi", "description_en"].includes(field)) ||
              (moduleKey === "testimonials" &&
                ["feedback_hi", "feedback_en"].includes(field))
            }
            rows={3}
          />
        </div>
      );
    }
    if (
      [
        "attachment",
        "attachment_hi",
        "attachment_en",
        "attachment_english",
        "signature",
        "image",
        "attachment1",
        "attachment2",
        "attachment3",
        "attachment4",
        "attachment5",
        "corrigendum1",
        "corrigendum2",
        "corrigendum3",
        "corrigendum4",
        "corrigendum5",
      ].includes(field)
    ) {
      const selectedUpload = field === "attachment" ? file : files[field];
      const currentAttachment = record?.[field];
      const currentAttachmentLink = currentAttachment
        ? getPublicAssetPath(`uploads/${attachmentDirectory}`, currentAttachment)
        : "";
      const isExistingImage = /\.(?:gif|jpe?g|png|webp)$/i.test(record?.attachment || "");
      const imagePreview = field === "attachment"
        ? selectedFilePreview || (isExistingImage ? existingAttachment : "")
        : "";
      const attachmentRequired =
        (moduleKey === "slider" && field === "attachment_english" &&
          !record?.attachment_english) ||
        (moduleKey === "photo-gallery" && !record?.attachment) ||
        (moduleKey === "rti" && !record?.attachment) ||
        (["acts-rules", "reports", "circular"].includes(moduleKey) && !record?.attachment) ||
        (moduleKey === "media-library" && !record?.attachment) ||
        (moduleKey === "user-manual" && form.type === "2" &&
          (Number(record?.type) !== 2 || !record?.attachment)) ||
        (moduleKey === "academic" && form.link_type === "1" &&
          (Number(record?.link_type) !== 1 || !record?.attachment)) ||
        (moduleKey === "video-gallery" && form.type === "1" &&
          (Number(record?.type) !== 1 || !record?.attachment)) ||
        (["admit-card", "student-corner", "time-table", "syllabus", "results", "downloads"].includes(moduleKey) &&
          form.link_type === "1" &&
          (Number(record?.link_type) !== 1 || !record?.attachment)) ||
        (moduleKey === "admin-news" && form.type === "2" && !record?.attachment);
      if (moduleKey === "user-manual" && form.type !== "2") return null;
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor={`module-${field}`}>{fieldLabel(field, moduleKey)}{attachmentRequired && <span> *</span>}</label>
          <input
            id={`module-${field}`}
            type="file"
            accept={
              moduleKey === "contact-board"
                ? ".jpg,.jpeg,.png,image/jpeg,image/png"
                : moduleKey === "message-board"
                  ? ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                : moduleKey === "important-websites"
                  ? ".jpg,.jpeg,.png,.svg,image/jpeg,image/png,image/svg+xml"
                : moduleKey === "media-library"
                  ? ".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx,image/jpeg,image/png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                : moduleKey === "user-manual"
                  ? ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  : moduleKey === "slider"
                    ? ".jpg,.jpeg,.png,image/jpeg,image/png"
                  : moduleKey === "tender"
                    ? ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  : moduleKey === "testimonials" || moduleKey === "explore-departments"
                    ? ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                : moduleKey === "video-gallery"
                  ? ".mp4,video/mp4"
                : ["admit-card", "downloads"].includes(moduleKey)
                  ? ".pdf,application/pdf"
                  : moduleKey === "photo-gallery"
                    ? ".jpg,.jpeg,.png,image/jpeg,image/png"
                  : ["notice-board", "whats-new", "admin-news", "rti", "acts-rules"].includes(moduleKey)
                    ? ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    : ["student-corner", "time-table", "syllabus", "results", "academic", "model-papers"].includes(moduleKey)
                      ? ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    : ".jpg,.jpeg,.png,.gif,image/jpeg,image/png,image/gif"
            }
            onChange={(event) => {
              const selected = event.target.files?.[0] || null;
              if (field === "attachment") setFile(selected);
              else setFiles((current) => ({ ...current, [field]: selected }));
            }}
            required={attachmentRequired}
          />
          <small>{fileRestrictions} Existing attachments are kept if no replacement is selected.</small>
          {!selectedUpload && currentAttachmentLink && (
            <a href={currentAttachmentLink} target="_blank" rel="noreferrer">
              Open existing attachment
            </a>
          )}
          {imagePreview && (
            <img className="manage-module-file-preview" src={imagePreview} alt="Selected attachment preview" />
          )}
        </div>
      );
    }
    if (field === "thumbnail") {
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor="module-thumbnail">{fieldLabel(field, moduleKey)}</label>
          <input
            id="module-thumbnail"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(event) => setThumbnailFile(event.target.files?.[0] || null)}
          />
          <small>JPG, JPEG, PNG or WEBP, up to 5 MB.</small>
          {selectedThumbnailPreview && (
            <img
              className="manage-module-file-preview"
              src={selectedThumbnailPreview}
              alt="Selected thumbnail preview"
            />
          )}
          {!thumbnailFile && existingThumbnail && (
            <a href={existingThumbnail} target="_blank" rel="noreferrer">
              <img
                className="manage-module-file-preview"
                src={existingThumbnail}
                alt="Current thumbnail"
              />
            </a>
          )}
        </div>
      );
    }
    if (field === "status") {
      if (!permissions.canSetStatus) return null;
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor="module-status">{fieldLabel(field, moduleKey)} <span>*</span></label>
          <select
            id="module-status"
            value={form.status}
            onChange={(event) => setField("status", event.target.value)}
            required
          >
            <option value="1">Publish</option>
            <option value="0">Pending</option>
          </select>
        </div>
      );
    }
    if (field === "is_alert") {
      return (
        <div className="menu-module-field" key={field}>
          <label htmlFor="module-alert">{fieldLabel(field, moduleKey)} <span>*</span></label>
          <select
            id="module-alert"
            value={form.is_alert}
            onChange={(event) => setField(field, event.target.value)}
            required
          >
            <option value="0">No</option>
            <option value="1">Yes</option>
          </select>
        </div>
      );
    }
    if (field === "is_new" || field === "is_archive" || field === "is_slide") {
      return (
        <label className="manage-module-checkbox" key={field}>
          <input
            type="checkbox"
            checked={form[field]}
            onChange={(event) => setField(field, event.target.checked)}
          />
          <span>{fieldLabel(field, moduleKey)}</span>
        </label>
      );
    }
    if (field === "is_default") {
      return (
        <label className="manage-module-checkbox" key={field}>
          <input
            type="checkbox"
            checked={form.is_default}
            onChange={(event) => setField(field, event.target.checked)}
          />
          <span>{fieldLabel(field, moduleKey)}</span>
        </label>
      );
    }
    const isDate =
      field === "archive_date" ||
      field === "publish_date" ||
      field === "order_date" ||
      field === "issue_date" ||
      field === "last_date" ||
      field === "event_end_date";
    const isDateTime = field === "event_start_date";
    const required = [
      "title_hi", "title_en", "archive_date", "order_date", "event_start_date",
    ].includes(field) ||
      (moduleKey === "tender" && ["nit_no", "issue_date", "is_alert"].includes(field)) ||
      (moduleKey === "circular" && ["order_no", "is_alert"].includes(field)) ||
      (moduleKey === "tender" && field === "publish_date" && form.status === "1") ||
      (moduleKey === "testimonials" &&
        ["student_name_hi", "student_name_en", "feedback_hi", "feedback_en"].includes(field)) ||
      (["reports", "circular"].includes(moduleKey) && field === "publish_date" && form.status === "1") ||
      (moduleKey === "downloads" && field === "url" && form.link_type === "2") ||
      (["admit-card", "student-corner", "time-table", "syllabus", "results", "academic", "model-papers"].includes(moduleKey) && field === "url" && form.link_type === "2") ||
      (moduleKey === "video-gallery" && field === "url" && form.type === "2") ||
      (moduleKey === "admin-news" &&
        ((field === "publish_date" && form.status === "1") ||
          ["description_hi", "description_en", "is_alert"].includes(field) ||
          (field === "link" && form.type === "1"))) ||
      (moduleKey === "whats-new" && field === "archive_date") ||
      (moduleKey === "user-manual" &&
        ((field === "url" && form.type === "1") ||
          (["title_hi", "title_en", "type"].includes(field)))) ||
      (moduleKey === "important-websites" && field === "url") ||
      (moduleKey === "important-links" && field === "url") ||
      (moduleKey === "media-library" && ["title_hi", "title_en", "attachment"].includes(field)) ||
      (moduleKey === "message-board" &&
        ["title_hi", "title_en", "designation_hi", "designation_en"].includes(field)) ||
      (moduleKey === "acts-rules" && field === "publish_date" && form.status === "1") ||
      (["acts-rules-category", "photo-gallery-category", "video-category", "reports-category", "circular-category"].includes(moduleKey) && field.startsWith("cat_title_")) ||
      (moduleKey === "video-gallery" && field === "publish_date" && form.status === "1") ||
      (moduleKey === "rti" && field === "archive_date") ||
      (["services", "important-dates"].includes(moduleKey) && field === "link") ||
      (["services", "examination-services", "important-dates", "statistics"].includes(moduleKey) && field === "icon_class") ||
      (moduleKey === "statistics" && field === "count_value");
    const maxLength = field === "email_address" ? 100
      : field === "phone_number" ? 100
        : field === "contact_number" ? 255
          : field === "res_phone_number" ? 100
            : field === "icon_class" ? 100
              : field === "count_value" ? 50
              : ["nit_no", "student_name_hi", "student_name_en", "course_hi", "course_en"].includes(field) ? 255
              : ["badge_text_hi", "badge_text_en", "icon"].includes(field) ? 100
              : ["features_hi", "features_en"].includes(field) ? 255
              : ["students_count", "faculty_count"].includes(field) ? 50
              : ["desc_hi", "desc_en"].includes(field) ? 5000
              : field === "applylink" ? 500
              : moduleKey === "message-board" &&
                ["title_hi", "title_en", "designation_hi", "designation_en"].includes(field) ? 150
                : ["heading_hi", "heading_en"].includes(field) ? 255
                  : field === "experience" ? 50
                    : ["experience_text_hi", "experience_text_en"].includes(field) ? 100
              : ["title_hi", "title_en", "venue_hi", "venue_en", "order_no"].includes(field) ? 255
                : ["cat_title_hi", "cat_title_en"].includes(field) ? 100
                  : field === "link" ? 255
                    : field === "url" ? moduleKey === "slider" ? 255 : ["important-websites", "important-links"].includes(moduleKey) ? 100 : moduleKey === "user-manual" ? 400 : ["admit-card", "student-corner", "time-table", "syllabus", "results", "academic", "model-papers", "video-gallery", "downloads"].includes(moduleKey) ? 255 : 500
                      : undefined;
    return (
      <div className="menu-module-field" key={field}>
        <label htmlFor={`module-${field}`}>
          {fieldLabel(field, moduleKey)} {required && <span>*</span>}
        </label>
        <input
          id={`module-${field}`}
          type={isDateTime
            ? "datetime-local"
            : isDate
              ? "date"
              : field === "email_address"
                ? "email"
                : moduleKey === "admin-news" && field === "link"
                  ? "url"
                  : moduleKey === "tender" && field === "applylink"
                    ? "url"
                  : field === "rating"
                    ? "number"
                  : field === "url" && ["admit-card", "student-corner", "time-table", "syllabus", "results", "academic", "model-papers", "video-gallery", "downloads"].includes(moduleKey)
                    ? "url"
                  : "text"}
          value={form[field] ?? ""}
          onChange={(event) => setField(field, event.target.value)}
          maxLength={maxLength}
          minLength={
            ((field.startsWith("title_") || field.startsWith("designation_") || field === "order_no") &&
              ["notice-board", "events", "whats-new", "admin-news", "message-board", "important-websites", "important-links", "media-library", "user-manual", "rti", "acts-rules", "reports", "circular", "admit-card", "academic", "model-papers", "video-gallery", "slider", "tender", "explore-departments", "testimonials"].includes(moduleKey)) ||
            (field.startsWith("cat_title_") && ["acts-rules-category", "photo-gallery-category", "video-category", "reports-category", "circular-category"].includes(moduleKey))
              ? 2
              : undefined
          }
          required={required}
        />
      </div>
    );
  };

  if (!config) {
    return <ModulePageLayout><div role="alert">Unknown Manage Modules submodule.</div></ModulePageLayout>;
  }

  return (
    <ModulePageLayout>
      <div className="menu-module-page">
        <ModulePageHeader
          title={`${editing ? "Edit" : "Add"} ${config.title}`}
          description="Manage bilingual content, publication status, ordering, and original attachments."
          actions={
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate(`/admin/menu/${MODULES[moduleKey].menuId}`)}
              icon={<ArrowLeft size={16} aria-hidden="true" />}
            >
              Back
            </Button>
          }
        />
        {error && <div className="menu-module-alert error" role="alert">{error}</div>}
        {loading ? (
          <div className="menu-module-state" role="status">Loading {config.title}...</div>
        ) : editing && !record ? (
          <div className="menu-module-state" role="alert">
            {error || `${config.title} record #${id} could not be loaded.`}
          </div>
        ) : editing && !permissions.canEdit ? (
          <div className="menu-module-state" role="alert">
            Editing records is not available for this submodule.
          </div>
        ) : (
          <section className="menu-module-panel">
            <h2 className="menu-module-panel-title">{config.panel}</h2>
            <form className="menu-module-form" onSubmit={handleSubmit}>
              <div className="menu-module-form-grid manage-module-form-grid">
                {config.fields.map(renderInput)}
              </div>
              <div className="menu-module-form-actions">
                <Button type="button" variant="secondary" onClick={() => {
                  setForm(initialForm);
                  setFile(null);
                  setFiles({});
                  setThumbnailFile(null);
                }}>
                  Clear
                </Button>
                <Button
                  type="submit"
                  loading={saving}
                  disabled={saving || (editing ? !permissions.canEdit : !permissions.canCreate)}
                  icon={<Save size={16} aria-hidden="true" />}
                >
                  {editing ? "Update" : "Submit"}
                </Button>
              </div>
            </form>
          </section>
        )}
      </div>
    </ModulePageLayout>
  );
}
