import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PublicNavigation from "../components/navigation/PublicNavigation";
import { getPublicModuleBySlug } from "../services/publicMenuService";
import usePublicSite from "../hooks/usePublicSite";
import {
  getLocalizedValue,
  getPublicAssetPath,
  getSafePublicLink,
} from "../utils/publicSiteUtils";
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
} from "../utils/publicVideoUtils";
import {
  formatStatisticValue,
  getPublicIconClass,
} from "../utils/statisticPresentation";

const uploadDirectoryByModule = {
  "photo-gallery": "uploads/gallery",
  video: "uploads/videogallery",
  events: "uploads/events",
  importantwebsites: "uploads/impweb",
  "important-websites": "uploads/impweb",
  "user-manual": "uploads/user_manual",
  usermanual: "uploads/user_manual",
  media: "uploads/media",
  "explore-departments": "uploads/exploredepartments",
};

function getRecordTitle(record, language) {
  return (
    getLocalizedValue(record, "title", language) ||
    getLocalizedValue(record, "member_name", language) ||
    getLocalizedValue(record, "name", language) ||
    getLocalizedValue(record, "cat_title", language) ||
    getLocalizedValue(record, "category", language)
  );
}


function getRecordDescription(record, language) {
  return (
    getLocalizedValue(record, "description", language) ||
    getLocalizedValue(record, "content", language) ||
    getLocalizedValue(record, "message", language) ||
    getLocalizedValue(record, "remark", language) ||
    getLocalizedValue(record, "venue", language) ||
    getLocalizedValue(record, "features", language)
  );
}

function getAttachmentHref(moduleUrl, attachment) {
  const moduleKey = moduleUrl.toLowerCase();
  const directory = uploadDirectoryByModule[moduleKey] || "uploads/files";
  return getPublicAssetPath(directory, attachment);
}

function getRecordLink(record) {
  const link = String(record.link || record.url || record.applylink || "").trim();
  return getSafePublicLink(link);
}

function getTenderDocuments(record) {
  const fields = [
    ["attachment1", "Attachment 1"],
    ["attachment2", "Attachment 2"],
    ["attachment3", "Attachment 3"],
    ["attachment4", "Attachment 4"],
    ["attachment5", "Attachment 5"],
    ["corrigendum1", "Corrigendum 1"],
    ["corrigendum2", "Corrigendum 2"],
    ["corrigendum3", "Corrigendum 3"],
    ["corrigendum4", "Corrigendum 4"],
    ["corrigendum5", "Corrigendum 5"],
  ];
  return fields
    .filter(([field]) => String(record[field] || "").trim())
    .map(([field, label]) => ({
      label,
      href: getPublicAssetPath("uploads/files", record[field]),
    }));
}

function getValidDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getSitemapHref(record, pages) {
  if (!record) return "#";
  if (Number(record.page_id) > 0) {
    const page = (pages || []).find(
      (item) => Number(item.page_id) === Number(record.page_id)
    );
    if (page?.page_url) {
      return `/page/${encodeURIComponent(page.page_url)}`;
    }
  }

  const moduleRoutes = {
    49: "/Whoswho",
    40: "/circular",
    42: "/rulesacts",
    45: "/rti",
    15: "/photo-gallery",
    21: "/sitemap",
  };
  if (moduleRoutes[Number(record.module_id)]) {
    return moduleRoutes[Number(record.module_id)];
  }

  const customUrl = String(record.custom_url || "").trim();
  if (!customUrl || customUrl === "#") return "#";
  if (/^https?:\/\//i.test(customUrl)) return customUrl;
  if (/^home$/i.test(customUrl)) return "/";
  if (/^[a-z][\w-]*$/i.test(customUrl)) return `/${customUrl}`;
  if (customUrl.startsWith("/")) return customUrl;
  return `/${customUrl}`;
}

function getContactLabels(language) {
  return language === "hi"
    ? {
        title: "कौन क्या है",
        home: "मुख पृष्ठ",
        category: "श्रेणी",
        designation: "पद",
        email: "ईमेल",
        phone: "संपर्क नंबर",
        mobile: "मोबाइल",
        address: "पता",
        location: "स्थान",
        search: "शीर्षक से खोजें",
        allCategories: "सभी श्रेणियाँ",
        allLocations: "सभी स्थान",
      }
    : {
        title: "Who's Who",
        home: "Home",
        category: "Category",
        designation: "Designation",
        email: "Email",
        phone: "Contact number",
        mobile: "Mobile",
        address: "Address",
        location: "Location",
        search: "Search by title",
        allCategories: "All categories",
        allLocations: "All locations",
      };
}

export default function PublicModulePage({ moduleSlug, initialArchive = false }) {
  const params = useParams();
  const slug = moduleSlug || params["*"] || params.slug;
  return (
    <PublicModuleView
      key={`${slug}:${initialArchive}:${params.categoryId || ""}`}
      slug={slug}
      initialArchive={initialArchive}
      initialCategoryId={params.categoryId || ""}
    />
  );
}

function PublicModuleView({ slug, initialArchive, initialCategoryId }) {
  const { language, site } = usePublicSite();
  const [module, setModule] = useState(null);
  const [error, setError] = useState("");
  const [sideMenuState, setSideMenuState] = useState({
    hasMenus: false,
    error: "",
  });
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [locationId, setLocationId] = useState("");
  const [showArchived, setShowArchived] = useState(initialArchive);
  const [page, setPage] = useState(1);
  const [activeVideoId, setActiveVideoId] = useState("");
  const [unavailableVideoIds, setUnavailableVideoIds] = useState([]);

  useEffect(() => {
    let active = true;
    getPublicModuleBySlug(slug)
      .then((response) => {
        if (active) setModule(response.data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              (language === "hi" ? "सामग्री उपलब्ध नहीं है।" : "Module not found.")
          );
        }
      });
    return () => {
      active = false;
    };
  }, [slug, language]);

  const content = module?.content || {};
  const categories = useMemo(() => content.categories || [], [content.categories]);
  const locations = content.locations || [];
  const moduleUrl = (module?.module_url || "").toLowerCase();
  const isContactDirectory = ["whoswho", "contact-us"].includes(moduleUrl);
  const isActsRules = ["rules", "rulesacts", "actsrules", "acts"].includes(moduleUrl);
  const isAdmitCard = ["admitcard", "admit-card"].includes(moduleUrl);
  const isPhotoGallery = moduleUrl === "photo-gallery";
  const isVideoGallery = ["video", "video-gallery"].includes(moduleUrl);
  const isStudentResource = [
    "student",
    "student-corner",
    "studentcorner",
    "timetable",
    "time-table",
    "syllabus",
    "results",
    "academic",
    "modelpapers",
    "model-papers",
  ].includes(moduleUrl);
  const isReports = moduleUrl === "reports";
  const isCircular = ["circular", "guidance"].includes(moduleUrl);
  const isDownloads = ["downloads", "download"].includes(moduleUrl);
  const isWhatsNew = ["whats-new", "whatsnew"].includes(moduleUrl);
  const isMessageBoard = ["message-board", "messageboard", "message"].includes(moduleUrl);
  const isUserManual = ["user-manual", "usermanual", "helpdesk"].includes(moduleUrl);
  const isImportantWebsites = ["importantwebsites", "important-websites", "impwebsites"].includes(moduleUrl);
  const isImportantLinks = ["importantlinks", "important-links", "importantlink"].includes(moduleUrl);
  const supportsNewBadge =
    isActsRules ||
    isReports ||
    (isStudentResource &&
      !["results", "academic", "modelpapers", "model-papers"].includes(moduleUrl));
  const isNoticeBoard = ["noticeboard", "notice-board", "notice_board", "notices"].includes(moduleUrl);
  const isEvents = moduleUrl === "events";
  const isNews = ["news", "newsdetails", "news-details"].includes(moduleUrl);
  const isRti = moduleUrl === "rti";
  const isTender = moduleUrl === "tender";
  const isSitemap = moduleUrl === "sitemap";
  const isExploreDepartments = ["explore-departments", "departments"].includes(moduleUrl);
  const isStatistics = moduleUrl === "statistics";
  const isExaminationServices = ["examinationservices", "examination-services"].includes(moduleUrl);
  const isImportantDates = ["importantdates", "important-dates"].includes(moduleUrl);
  const isServices = ["service", "services"].includes(moduleUrl);
  const isAcademicSection = [
    "academic",
    "student",
    "student-corner",
    "studentcorner",
    "timetable",
    "time-table",
    "syllabus",
    "results",
    "modelpapers",
    "model-papers",
  ].includes(moduleUrl);
  const isDepartmentSection = ["explore-departments", "departments"].includes(moduleUrl);
  const isMediaSection = [
    "photo-gallery",
    "video",
    "video-gallery",
  ].includes(moduleUrl);
  const selectedPhotoCategory = isPhotoGallery
    ? categories.find((category) => String(category.cat_id) === categoryId)
    : null;
  const selectedVideoCategory = isVideoGallery
    ? categories.find((category) => String(category.cat_id) === categoryId)
    : null;
  const photoGalleryHome = isPhotoGallery && !categoryId;
  const videoGalleryHome = isVideoGallery && !categoryId;
  const isArchivePage = showArchived &&
    (isEvents || isNoticeBoard || isNews || isRti || isAdmitCard || isStudentResource || isCircular || isDownloads || isWhatsNew);
  const contactLabels = getContactLabels(language);
  const aboutPageClass = isContactDirectory
    ? "public-about-page public-about-page--who"
    : isSitemap
      ? "public-about-page public-about-page--sitemap"
    : isDepartmentSection
      ? "public-about-page public-about-page--department"
    : isAcademicSection
      ? "public-about-page public-about-page--academic"
    : isMediaSection
      ? "public-about-page public-about-page--media"
    : isCircular
      ? "public-about-page public-about-page--circular"
      : isActsRules
        ? "public-about-page public-about-page--acts-rules"
        : isRti
          ? "public-about-page public-about-page--rti"
          : "";
  const pageTitle = selectedPhotoCategory
    ? getLocalizedValue(selectedPhotoCategory, "cat_title", language)
    : selectedVideoCategory
      ? getLocalizedValue(selectedVideoCategory, "cat_title", language)
    : isContactDirectory
    ? contactLabels.title
    : isSitemap
      ? language === "hi" ? "साइटमैप" : "Sitemap"
    : isWhatsNew && isArchivePage
      ? language === "hi" ? "पुरालेखित नया क्या है" : "Archived What's New"
    : isArchivePage
      ? language === "hi"
        ? isEvents
          ? "पुरालेखित कार्यक्रम"
          : isNoticeBoard
            ? "पुरालेखित सूचनाएं"
            : isAdmitCard
              ? "पुरालेखित प्रवेश पत्र"
              : moduleUrl === "student" || moduleUrl === "student-corner" || moduleUrl === "studentcorner"
                ? "अभिलेखागार: छात्र कॉर्नर"
                : moduleUrl === "timetable" || moduleUrl === "time-table"
                  ? "अभिलेखागार: समय सारणी"
                  : moduleUrl === "syllabus"
                    ? "अभिलेखागार: पाठ्यक्रम"
                    : moduleUrl === "results"
                      ? "अभिलेखागार: परीक्षा परिणाम"
                      : moduleUrl === "academic"
                        ? "अभिलेखागार: अकादमिक"
                        : ["modelpapers", "model-papers"].includes(moduleUrl)
                          ? "अभिलेखागार: मॉडल पेपर्स"
                          : isRti
                            ? "पुरालेखित RTI"
                            : isCircular
                            ? "पुरालेखित परिपत्र"
                            : isDownloads
                              ? "पुरालेखित डाउनलोड"
                              : "पुरालेख"
        : isEvents
          ? "Archived Events"
          : isNoticeBoard
            ? "Archived Notices"
            : isAdmitCard
              ? "Archived Admit Cards"
              : moduleUrl === "student" || moduleUrl === "student-corner" || moduleUrl === "studentcorner"
                ? "Archived Student Corner"
                : moduleUrl === "timetable" || moduleUrl === "time-table"
                  ? "Archived Time Table"
                  : moduleUrl === "syllabus"
                    ? "Archived Syllabus"
                    : moduleUrl === "results"
                      ? "Archived Results"
                      : moduleUrl === "academic"
                        ? "Archived Academic"
                        : ["modelpapers", "model-papers"].includes(moduleUrl)
                          ? "Archived Model Papers"
                          : isRti
                            ? "Archived RTI"
                            : isCircular
                            ? "Archived Circulars"
                            : isDownloads
                              ? "Archived Downloads"
                              : "Archive"
      : language === "hi"
        ? module?.title_hi || module?.module_name || module?.title_en || ""
        : module?.title_en || module?.module_name || module?.title_hi || "";
  const records = useMemo(
    () =>
      showArchived
        ? content.archivedRecords || []
        : content.records || [],
    [content.archivedRecords, content.records, showArchived]
  );
  const filteredRecords = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return records.filter((record) => {
      const recordCategory = String(record.cat_id ?? record.category_id ?? "");
      const recordLocation = String(record.location ?? "");
      if (categoryId && recordCategory !== categoryId) return false;
      if (isContactDirectory && locationId && recordLocation !== locationId) {
        return false;
      }
      if (!search) return true;

      const searchable = (isContactDirectory
        ? [record.title_hi, record.title_en, record.email_address]
        : [
            getRecordTitle(record, language),
            getRecordDescription(record, language),
            ...(isCircular ? [record.order_no] : []),
            record.email_address,
            record.phone_number,
          ])
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();
      return searchable.includes(search);
    });
  }, [records, query, categoryId, locationId, isContactDirectory, isCircular, language]);

  const filteredPhotoCategories = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return categories.filter((category) =>
      !search ||
      String(getLocalizedValue(category, "cat_title", language) || "")
        .toLocaleLowerCase()
        .includes(search)
    );
  }, [categories, language, query]);
  const pageSize = isPhotoGallery || isVideoGallery ? 12 : isMessageBoard ? 9 : 10;
  const resultCount = photoGalleryHome || videoGalleryHome
    ? filteredPhotoCategories.length
    : filteredRecords.length;
  const pageCount = Math.max(1, Math.ceil(resultCount / pageSize));
  const visibleRecords = filteredRecords.slice(
    (page - 1) * pageSize,
    page * pageSize
  );
  const visiblePhotoCategories = filteredPhotoCategories.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const changeQuery = (event) => {
    setQuery(event.target.value);
    setPage(1);
  };

  const changeCategory = (event) => {
    setCategoryId(event.target.value);
    setPage(1);
  };

  const changeLocation = (event) => {
    setLocationId(event.target.value);
    setPage(1);
  };

  return (
      <main
        id="main-content"
        className={`public-main public-page-main${sideMenuState.hasMenus ? "" : " without-sidebar"}${aboutPageClass ? ` ${aboutPageClass}` : ""}`}
      >
        <aside className={`public-sidebar${sideMenuState.hasMenus ? "" : " is-hidden"}`}>
          <PublicNavigation
            location={3}
            language={language}
            onMenusLoaded={setSideMenuState}
          />
        </aside>
        <article className="public-content public-page-content">
          {sideMenuState.error && (
            <p className="public-error-state" role="alert">
              {sideMenuState.error}
            </p>
          )}
          {error ? (
            <p role="alert">{error}</p>
          ) : !module ? (
            <p role="status">
              {language === "hi" ? "सामग्री लोड हो रही है..." : "Loading module..."}
            </p>
          ) : (
            <>
              {aboutPageClass ? (
                <div className="public-about-toolbar">
                  <nav className="public-breadcrumb" aria-label="Breadcrumb">
                    <Link to="/">
                      {isContactDirectory
                        ? contactLabels.home
                        : language === "hi"
                          ? "मुख पृष्ठ"
                          : "Home"}
                    </Link>
                    <span aria-hidden="true"> / </span>
                    <span>{pageTitle}</span>
                  </nav>
                  <button
                    className="public-about-print"
                    type="button"
                    onClick={() => window.print()}
                  >
                    <span className="fa fa-print" aria-hidden="true" />
                    {language === "hi" ? "प्रिंट करें" : "Print"}
                  </button>
                </div>
              ) : (
                <nav className="public-breadcrumb" aria-label="Breadcrumb">
                  <Link to="/">
                    {isContactDirectory
                      ? contactLabels.home
                      : language === "hi"
                        ? "मुख पृष्ठ"
                        : "Home"}
                  </Link>
                  <span aria-hidden="true"> / </span>
                  <span>{pageTitle}</span>
                </nav>
              )}
              <h1>{pageTitle}</h1>
              {isSitemap ? (
                <section className="public-sitemap-card">
                  <div className="public-sitemap-toolbar">
                    <nav className="public-breadcrumb" aria-label="Breadcrumb">
                      <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
                      <span aria-hidden="true"> / </span>
                      <span>{language === "hi" ? "साइटमैप" : "Sitemap"}</span>
                    </nav>
                    <button
                      type="button"
                      className="public-sitemap-print"
                      onClick={() => window.print()}
                    >
                      <i className="fa fa-print" aria-hidden="true" />
                      {language === "hi" ? "प्रिंट" : "Print"}
                    </button>
                  </div>
                  <nav className="public-sitemap-tree" aria-label={pageTitle}>
                    {content.records?.filter((record) => Number(record.parent_id) === 0).map((topRecord) => {
                      const topTitle =
                        language === "hi"
                          ? topRecord.title_hi || topRecord.title_en
                          : topRecord.title_en || topRecord.title_hi;
                      const topHref = getSitemapHref(topRecord, content.pages);
                      const children = content.records?.filter(
                        (record) => Number(record.parent_id) === Number(topRecord.id)
                      ) || [];
                      return (
                        <ul className="public-sitemap-top" key={topRecord.id}>
                          <li>
                            {topHref === "#" ? (
                              <span className="public-sitemap-parent">{topTitle}</span>
                            ) : (
                              <Link className="public-sitemap-parent" to={topHref}>
                                {topTitle}
                              </Link>
                            )}
                            {children.length > 0 && (
                              <ul>
                                {children.map((child) => {
                                  const childTitle =
                                    language === "hi"
                                      ? child.title_hi || child.title_en
                                      : child.title_en || child.title_hi;
                                  const childHref = getSitemapHref(child, content.pages);
                                  return (
                                    <li key={child.id}>
                                      {childHref === "#" ? (
                                        <span>{childTitle}</span>
                                      ) : (
                                        <Link to={childHref}>{childTitle}</Link>
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </li>
                        </ul>
                      );
                    })}
                  </nav>
                  {module?.settings?.last_updated_on && (
                    <p className="public-sitemap-updated">
                      <strong>
                        {language === "hi" ? "अंतिम अद्यतन:" : "Last Updated:"}
                      </strong>{" "}
                      {new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        timeZone: "Asia/Kolkata",
                      }).format(new Date(module.settings.last_updated_on))}
                    </p>
                  )}
                </section>
              ) : (categories.length > 0 || filteredRecords.length > 0 || isContactDirectory || isRti || isStudentResource || isActsRules || isReports || isCircular || isDownloads || isWhatsNew || isMessageBoard || isUserManual || isImportantWebsites || isImportantLinks || isPhotoGallery || isVideoGallery) && (
                <div className="public-module-controls">
                  {categories.length > 0 && !photoGalleryHome && !videoGalleryHome && (
                    <label>
                      {(isContactDirectory || isActsRules) && language === "hi"
                        ? contactLabels.category
                        : language === "hi"
                          ? "श्रेणी"
                          : "Category"}
                      <select value={categoryId} onChange={changeCategory}>
                        <option value="">
                          {isContactDirectory
                            ? contactLabels.allCategories
                            : language === "hi"
                              ? "सभी श्रेणियाँ"
                              : "All categories"}
                        </option>
                        {categories.map((category) => (
                          <option key={category.cat_id} value={category.cat_id}>
                            {getLocalizedValue(category, "category", language) ||
                              getLocalizedValue(category, "cat_title", language)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {isContactDirectory && locations.length > 0 && (
                    <label>
                      {language === "hi" ? contactLabels.location : "Location"}
                      <select value={locationId} onChange={changeLocation}>
                        <option value="">{contactLabels.allLocations}</option>
                        {locations.map((location) => (
                          <option key={location.id} value={location.id}>
                            {getLocalizedValue(location, "location_name", language)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {(isPhotoGallery || isVideoGallery || isContactDirectory || isRti || filteredRecords.length > 0 || isStudentResource || isActsRules || isReports || isCircular || isDownloads || isWhatsNew || isMessageBoard || isUserManual || isImportantWebsites || isImportantLinks) && (
                  <label>
                    {isContactDirectory && language === "hi"
                      ? contactLabels.search
                      : language === "hi"
                        ? "शीर्षक से खोजें"
                        : "Search by title"}
                    <input
                      type="search"
                      value={query}
                      onChange={changeQuery}
                      placeholder={
                        isContactDirectory
                          ? contactLabels.search
                          : isPhotoGallery || isVideoGallery
                            ? photoGalleryHome || videoGalleryHome
                              ? language === "hi" ? "श्रेणी खोजें" : "Search categories"
                              : isPhotoGallery
                                ? language === "hi" ? "तस्वीरें खोजें" : "Search photos"
                                : language === "hi" ? "वीडियो खोजें" : "Search videos"
                            : language === "hi" ? "शीर्षक से खोजें" : "Search records"
                      }
                    />
                  </label>
                  )}
                </div>
              )}
              {content.archivedRecords?.length > 0 && !isAdmitCard && (
                <div className="public-module-archive-actions">
                  <button
                    type="button"
                    className="public-archive-toggle"
                    onClick={() => {
                      setShowArchived((value) => !value);
                      setPage(1);
                    }}
                  >
                    {language === "hi"
                      ? showArchived ? "वर्तमान रिकॉर्ड दिखाएँ" : "पुरालेखित रिकॉर्ड"
                      : showArchived ? "Show current records" : "Archived records"}
                    {" "}({content.archivedRecords.length})
                  </button>
                  {(isNoticeBoard || isEvents || isNews || isRti || isStudentResource || isCircular || isDownloads || isWhatsNew || isTender) && (
                    <Link to={isWhatsNew
                      ? `/whats-new${showArchived ? "" : "/archive"}`
                      : isStudentResource
                      ? `/${moduleUrl === "student-corner" || moduleUrl === "studentcorner" ? "student" : moduleUrl === "timetable" || moduleUrl === "time-table" ? "timetable" : moduleUrl}${showArchived ? "" : "/archive"}`
                      : isTender
                        ? `/tender${showArchived ? "" : "/archive"}`
                        : isCircular
                        ? `/circular${initialArchive ? "" : "/archive"}`
                        : isDownloads
                          ? `/downloads${showArchived ? "" : "/archive"}`
                          : isEvents
                            ? "/events/archive"
                            : isNoticeBoard
                              ? "/notice-board/archive"
                              : isRti
                                ? `/rti${initialArchive ? "" : "/archive"}`
                                : "/news/archive"
                    }>
                      {isStudentResource
                        ? language === "en"
                          ? showArchived ? "Current records" : "Open archive page"
                          : showArchived ? "वर्तमान रिकॉर्ड" : "पुरालेख खोलें"
                        : (isCircular || isRti) && initialArchive
                          ? language === "en" ? "Current records" : "वर्तमान रिकॉर्ड"
                          : language === "en" ? "Open archive page" : "पुरालेख खोलें"}
                    </Link>
                  )}
                </div>
              )}
              {isAdmitCard && (
                <div className="public-module-archive-actions">
                  <Link to={showArchived ? "/admitcard" : "/admitcard/archive"}>
                    {language === "en"
                      ? showArchived ? "Current Admit Cards" : "Archived Admit Cards"
                      : showArchived ? "वर्तमान प्रवेश पत्र" : "पुरालेखित प्रवेश पत्र"}
                    {" "}({content.archivedRecords?.length || 0})
                  </Link>
                </div>
              )}
              {isSitemap ? null : (((isPhotoGallery && photoGalleryHome) || (isVideoGallery && videoGalleryHome)) ? (
                visiblePhotoCategories.length > 0 ? (
                  <div className={`public-module-records${isVideoGallery ? " public-video-gallery-records" : ""}`}>
                    {visiblePhotoCategories.map((category) => {
                      const title = getLocalizedValue(category, "cat_title", language);
                      const image = isPhotoGallery && category.attachment
                        ? getPublicAssetPath("uploads/gallery", category.attachment)
                        : "";
                        const previewVideo = isVideoGallery
                          ? content.records?.find(
                              (record) => String(record.cat_id) === String(category.cat_id)
                            )
                          : null;
                        const videoThumbnail = previewVideo && Number(previewVideo.type) === 2
                          ? getYouTubeThumbnailUrl(previewVideo.url)
                          : "";
                      return (
                        <article className="public-module-record" key={category.cat_id}>
                          {image && (
                            <img
                              className="public-module-record-image"
                              src={image}
                              alt={title}
                              loading="lazy"
                            />
                          )}
                          {isVideoGallery && videoThumbnail && (
                            <>
                              <img
                                className="public-module-record-image public-video-thumbnail"
                                src={videoThumbnail}
                                alt=""
                                loading="lazy"
                                onError={(event) => {
                                  event.currentTarget.hidden = true;
                                  event.currentTarget.nextElementSibling.hidden = false;
                                }}
                              />
                              <div className="public-video-thumbnail-fallback" hidden aria-hidden="true">
                                <span className="fa fa-video-camera" />
                              </div>
                            </>
                          )}
                          {isVideoGallery && !videoThumbnail && (
                            <div className="public-video-thumbnail-fallback" aria-hidden="true">
                              <span className="fa fa-video-camera" />
                            </div>
                          )}
                          <h2>{title}</h2>
                          <p>
                            {isPhotoGallery
                              ? `${category.total_photos || 0} ${language === "hi" ? "तस्वीरें" : Number(category.total_photos) === 1 ? "Photo" : "Photos"}`
                              : `${category.total_videos || 0} ${language === "hi" ? "वीडियो" : Number(category.total_videos) === 1 ? "Video" : "Videos"}`}
                          </p>
                          <Link
                            className="public-module-record-link"
                            to={isPhotoGallery
                              ? `/photo-gallery-view/${encodeURIComponent(category.cat_id)}`
                              : `/video-gallery-view/${encodeURIComponent(category.cat_id)}`}
                          >
                            {language === "hi"
                              ? isPhotoGallery ? "गैलरी देखें" : "वीडियो देखें"
                              : isPhotoGallery ? "View Gallery" : "View Videos"}
                          </Link>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="public-module-empty" role="status">
                    {language === "hi"
                      ? isPhotoGallery ? "कोई फोटो श्रेणी उपलब्ध नहीं है।" : "कोई वीडियो श्रेणी उपलब्ध नहीं है।"
                      : isPhotoGallery ? "No photo categories are available." : "No video categories are available."}
                  </p>
                )
              ) : visibleRecords.length > 0 ? (
                <div className={`public-module-records${isVideoGallery ? " public-video-gallery-records" : ""}`}>
                  {visibleRecords.map((record) => {
                    const title = getRecordTitle(record, language);
                    const description = getRecordDescription(record, language);
                    const attachmentStatus = record.attachment
                      ? record.attachment_available === true
                        ? "available"
                        : record.attachment_available === false
                          ? "missing"
                          : "unknown"
                      : "";
                    const requestedAttachmentHref = getAttachmentHref(
                      moduleUrl,
                      record.attachment || record.image
                    );
                    const attachmentHref = (isReports || isCircular || isDownloads || isAdmitCard) &&
                      attachmentStatus !== "available"
                      ? ""
                      : requestedAttachmentHref;
                    const thumbnailHref = record.thumbnail
                      ? getPublicAssetPath("uploads/news", record.thumbnail)
                      : "";
                    const recordLink = getRecordLink(record);
                    const tenderDocuments = isTender
                      ? getTenderDocuments(record)
                      : [];
                    const contactCategory = record.category;
                    const actsRulesCategory = record.category;
                    const designation = record.designation;
                    const location = record.location_detail;
                    const date = isWhatsNew
                      ? record.added_date
                      : record.event_start_date || record.order_date || record.publish_date || record.publishdateext;
                    const validDate = date ? getValidDate(date) : null;
                    const contactImageHref = isContactDirectory
                      ? getAttachmentHref(moduleUrl, record.attachment)
                      : "";
                    const serviceLink = isServices
                      ? (/^https?:\/\//i.test(String(record.link || "").trim())
                        ? String(record.link).trim()
                        : `/service/${encodeURIComponent(record.id)}`)
                      : recordLink;
                    const safeServiceLink = isServices
                      ? serviceLink
                      : "";
                    const videoKey = String(record.id ?? `${record.cat_id}-${title}`);
                    const videoEmbedUrl = isVideoGallery && Number(record.type) === 2
                      ? getYouTubeEmbedUrl(record.url)
                      : "";
                    const videoThumbnail = isVideoGallery && Number(record.type) === 2
                      ? getYouTubeThumbnailUrl(record.url)
                      : "";

                    return (
                      <article
                        className="public-module-record"
                        key={record.id ?? `${record.cat_id}-${title}`}
                      >
                        {(["photo-gallery", "explore-departments"].includes(
                          moduleUrl.toLowerCase()
                        ) || isImportantWebsites || isMessageBoard ||
                          (isContactDirectory && Boolean(contactImageHref))) &&
                          attachmentHref && (
                            <>
                              <img
                                className="public-module-record-image"
                                src={isContactDirectory ? contactImageHref : attachmentHref}
                                alt={title}
                                loading="lazy"
                                onError={(event) => {
                                  event.currentTarget.hidden = true;
                                  event.currentTarget.nextElementSibling.hidden = false;
                                }}
                              />
                              <p className="public-module-image-fallback" hidden>
                                {title || "Image unavailable."}
                              </p>
                            </>
                          )}
                        {isNews && thumbnailHref && (
                          <img
                            className="public-module-record-image"
                            src={thumbnailHref}
                            alt={title}
                            loading="lazy"
                          />
                        )}
                        {title && <h2>{title}</h2>}
                        {isVideoGallery && Number(record.type) === 1 && attachmentHref &&
                          (unavailableVideoIds.includes(videoKey) ? (
                            <p role="status">
                              {language === "hi" ? "वीडियो उपलब्ध नहीं है।" : "Video is unavailable."}
                            </p>
                          ) : (
                            <video
                              className="public-module-record-video"
                              controls
                              preload="metadata"
                              poster="/assets/images/video-placeholder.svg"
                              onError={() => setUnavailableVideoIds((current) =>
                                current.includes(videoKey) ? current : [...current, videoKey]
                              )}
                            >
                              <source src={attachmentHref} type="video/mp4" />
                              {language === "hi"
                                ? "आपका ब्राउज़र वीडियो चलाने का समर्थन नहीं करता।"
                                : "Your browser does not support video playback."}
                            </video>
                          ))}
                        {isVideoGallery && Number(record.type) === 1 && !attachmentHref && (
                          <p role="status">
                            {language === "hi" ? "वीडियो उपलब्ध नहीं है।" : "Video is unavailable."}
                          </p>
                        )}
                        {isVideoGallery && Number(record.type) === 2 && videoEmbedUrl && (
                          activeVideoId === videoKey ? (
                            <div className="public-video-frame">
                              <iframe
                                src={videoEmbedUrl}
                                title={title || (language === "hi" ? "वीडियो प्लेयर" : "Video player")}
                                loading="lazy"
                                referrerPolicy="strict-origin-when-cross-origin"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                              />
                            </div>
                          ) : (
                            <button
                              className="public-video-preview"
                              type="button"
                              aria-label={`${language === "hi" ? "वीडियो चलाएँ" : "Play video"}: ${title}`}
                              onClick={() => setActiveVideoId(videoKey)}
                            >
                              {videoThumbnail ? (
                                <>
                                  <img
                                    src={videoThumbnail}
                                    alt=""
                                    loading="lazy"
                                    onError={(event) => {
                                      event.currentTarget.hidden = true;
                                      event.currentTarget.nextElementSibling.hidden = false;
                                    }}
                                  />
                                  <span className="public-video-thumbnail-fallback" hidden aria-hidden="true">
                                    <span className="fa fa-video-camera" />
                                  </span>
                                </>
                              ) : (
                                <span className="public-video-thumbnail-fallback" aria-hidden="true">
                                  <span className="fa fa-video-camera" />
                                </span>
                              )}
                              <span className="public-video-play-label">
                                {language === "hi" ? "वीडियो चलाएँ" : "Play video"}
                              </span>
                            </button>
                          )
                        )}
                        {isVideoGallery && Number(record.type) === 2 && !videoEmbedUrl && recordLink && (
                          <a href={recordLink} target="_blank" rel="noopener noreferrer">
                            {language === "hi" ? "बाहरी वीडियो लिंक खोलें" : "Open external video link"}
                          </a>
                        )}
                        {(isExaminationServices || isImportantDates) &&
                          record.icon_class && (
                            <p className="public-module-icon">
                              <i
                                className={getPublicIconClass(record.icon_class)}
                                aria-hidden="true"
                              />
                            </p>
                          )}
                        {((isNews && Number(record.is_alert) === 1) ||
                          (supportsNewBadge && Number(record.is_new) === 1)) && (
                          <p className="public-module-record-badge">
                            {language === "en" ? "New" : "नया"}
                          </p>
                        )}
                        {description && (
                          isEvents || isServices || isNews ? (
                            <div
                              className="public-module-record-description"
                              dangerouslySetInnerHTML={{ __html: description }}
                            />
                          ) : (
                            <p>{description}</p>
                          )
                        )}
                        {isTender && tenderDocuments.length > 0 && (
                          <div className="public-module-tender-documents">
                            {tenderDocuments.map((document) => (
                              <a
                                key={document.label}
                                href={document.href}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {document.label}
                              </a>
                            ))}
                          </div>
                        )}
                        {isServices && record.icon_class && (
                          <p className="public-module-service-icon">
                            <i className={record.icon_class} aria-hidden="true" />
                          </p>
                        )}
                        {isStatistics && (
                          <p className="public-module-statistic-value">
                            {record.icon_class && (
                              <i
                                className={getPublicIconClass(record.icon_class)}
                                aria-hidden="true"
                              />
                            )}
                            <strong>{formatStatisticValue(record.count_value)}</strong>
                          </p>
                        )}
                        {isContactDirectory && contactCategory && (
                          <p>
                            <strong>{contactLabels.category}: </strong>
                            {getLocalizedValue(contactCategory, "category", language)}
                          </p>
                        )}
                        {(isActsRules || isReports || isCircular) && actsRulesCategory && (
                          <p>
                            <strong>{language === "hi" ? "श्रेणी: " : "Category: "}</strong>
                            {getLocalizedValue(actsRulesCategory, "cat_title", language)}
                          </p>
                        )}
                        {isContactDirectory && designation && (
                          <p>
                            <strong>{contactLabels.designation}: </strong>
                            {getLocalizedValue(designation, "designation", language)}
                          </p>
                        )}
                        {!isContactDirectory && !isActsRules && !isReports && !isCircular && contactCategory && (
                          <p>
                            {getLocalizedValue(contactCategory, "category", language)}
                            {designation &&
                              ` · ${getLocalizedValue(designation, "designation", language)}`}
                          </p>
                        )}
                        {location && (
                          <p>
                            {isContactDirectory && (
                              <strong>{contactLabels.location}: </strong>
                            )}
                            {getLocalizedValue(location, "location_name", language)}
                          </p>
                        )}
                        {record.email_address && (
                          <p>
                            {isContactDirectory && (
                              <strong>{contactLabels.email}: </strong>
                            )}
                            <a href={`mailto:${record.email_address}`}>
                              {record.email_address}
                            </a>
                          </p>
                        )}
                        {record.phone_number && (
                          <p>
                            {isContactDirectory && (
                              <strong>{contactLabels.phone}: </strong>
                            )}
                            {record.phone_number}
                          </p>
                        )}
                        {isContactDirectory && record.contact_number && (
                          <p>
                            <strong>{contactLabels.mobile}: </strong>
                            {record.contact_number}
                          </p>
                        )}
                        {isContactDirectory && record.res_phone_number && (
                          <p>
                            <strong>{contactLabels.address}: </strong>
                            {record.res_phone_number}
                          </p>
                        )}
                        {validDate && (
                          <time dateTime={validDate.toISOString()}>
                            {validDate.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", {
                              timeZone: "Asia/Kolkata",
                            })}
                          </time>
                        )}
                        {(isReports || isCircular || isDownloads || isAdmitCard) &&
                          record.attachment &&
                          attachmentStatus !== "available" && (
                            <p role="status">
                              {attachmentStatus === "missing"
                                ? language === "hi"
                                  ? "दस्तावेज़ अभी उपलब्ध नहीं है।"
                                  : "Document is currently unavailable."
                                : attachmentStatus === "unknown"
                                  ? language === "hi"
                                    ? "दस्तावेज़ की उपलब्धता जाँची नहीं जा सकी। कृपया बाद में पुनः प्रयास करें।"
                                    : "Document availability could not be verified. Please try again later."
                                  : language === "hi"
                                    ? "दस्तावेज़ की उपलब्धता जाँची जा रही है..."
                                    : "Checking document availability..."}
                            </p>
                          )}
                        {attachmentHref &&
                          !isAdmitCard &&
                          !isVideoGallery &&
                          !["photo-gallery", "explore-departments"].includes(
                            moduleUrl.toLowerCase()
                          ) && (
                          <a
                            href={attachmentHref}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {isActsRules
                              ? language === "en" ? "View or download" : "देखें या डाउनलोड करें"
                              : language === "en" ? "View or download" : "देखें या डाउनलोड करें"}
                          </a>
                        )}
                        {isAdmitCard && Number(record.link_type) === 1 && attachmentHref && (
                          <a
                            href={attachmentHref}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {language === "en"
                              ? "Click to download PDF"
                              : "पीडीएफ डाउनलोड करने के लिए क्लिक करें"}
                          </a>
                        )}
                        {isAdmitCard && Number(record.link_type) === 2 && recordLink && (
                          <a
                            href={recordLink}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {language === "en"
                              ? "Click to open URL"
                              : "यूआरएल खोलने के लिए क्लिक करें"}
                          </a>
                        )}
                        {isEvents && !showArchived && (
                          <Link
                            className="public-module-record-link"
                            to={`/events/${encodeURIComponent(record.id)}`}
                          >
                            {language === "en" ? "View event" : "कार्यक्रम देखें"}
                          </Link>
                        )}
                        {isWhatsNew && (
                          <Link
                            className="public-module-record-link"
                            to={`/whats-new/${encodeURIComponent(record.id ?? record._id)}`}
                          >
                            {language === "en" ? "View details" : "विवरण देखें"}
                          </Link>
                        )}
                        {isMessageBoard && (
                          <Link
                            className="public-module-record-link"
                            to={`/message-board/${encodeURIComponent(record.id)}`}
                          >
                            {language === "en" ? "Read message" : "संदेश पढ़ें"}
                          </Link>
                        )}
                        {isExploreDepartments && (
                          <Link
                            className="public-module-record-link"
                            to={`/explore-departments/did/${encodeURIComponent(record.id)}`}
                          >
                            {language === "en" ? "View department" : "विभाग देखें"}
                          </Link>
                        )}
                        {safeServiceLink && (
                          <Link
                            className="public-module-record-link"
                            to={safeServiceLink}
                            target={/^https?:\/\//i.test(safeServiceLink) ? "_blank" : undefined}
                            rel={/^https?:\/\//i.test(safeServiceLink) ? "noopener noreferrer" : undefined}
                          >
                            {language === "en" ? "View service" : "सेवा देखें"}
                          </Link>
                        )}
                        {!isServices && !isAdmitCard && !isVideoGallery && recordLink && (
                          <a
                            href={recordLink}
                            target={
                              isImportantLinks || isImportantWebsites || /^https?:\/\//i.test(recordLink)
                                ? "_blank"
                                : undefined
                            }
                            rel={
                              isImportantLinks || isImportantWebsites || /^https?:\/\//i.test(recordLink)
                                ? "noopener noreferrer"
                                : undefined
                            }
                          >
                            {language === "en" ? "Open" : "खोलें"}
                          </a>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="public-module-empty" role="status">
                  {showArchived
                    ? language === "hi"
                      ? "कोई पुरालेखित रिकॉर्ड उपलब्ध नहीं है।"
                      : "No archived records are available."
                    : language === "hi"
                      ? "कोई प्रकाशित रिकॉर्ड उपलब्ध नहीं है।"
                      : "No published records are available."}
                </p>
              ))}
              {isSitemap && (site?.importantWebsites || []).length > 0 && (
                <section className="public-sitemap-partners public-message-partners">
                  <div className="public-section-heading">
                    <span>{language === "en" ? "Collaborations" : "सहयोग"}</span>
                    <h2>
                      {language === "en"
                        ? "Recruiters & Academic Partners"
                        : "रिक्रूटर और शैक्षणिक भागीदार"}
                    </h2>
                    <p>
                      {language === "en"
                        ? "We collaborate with leading organizations, universities and government institutions."
                        : "हम प्रमुख संगठनों, विश्वविद्यालयों और सरकारी संस्थानों के साथ मिलकर काम करते हैं।"}
                    </p>
                  </div>
                  <div className="public-message-partner-grid">
                    {(site.importantWebsites || []).map((partner) => {
                      const partnerTitle =
                        language === "hi"
                          ? partner.title_hi || partner.title_en
                          : partner.title_en || partner.title_hi;
                      const partnerImage = partner.attachment
                        ? getPublicAssetPath("uploads/impweb", partner.attachment)
                        : "";
                      return partnerImage ? (
                        <div key={partner.id}>
                          <img src={partnerImage} alt={partnerTitle || ""} loading="lazy" />
                        </div>
                      ) : null;
                    })}
                  </div>
                </section>
              )}
              {isPhotoGallery && categoryId && (
                <div className="public-module-archive-actions">
                  <Link to="/photo-gallery">
                    {language === "hi" ? "सभी श्रेणियाँ" : "All Categories"}
                  </Link>
                </div>
              )}
              {isVideoGallery && categoryId && (
                <div className="public-module-archive-actions">
                  <Link to="/video-gallery">
                    {language === "hi" ? "सभी श्रेणियाँ" : "All Categories"}
                  </Link>
                </div>
              )}
              {!isSitemap && pageCount > 1 && (
                <div className="public-module-pagination">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    {language === "hi" ? "पिछला" : "Previous"}
                  </button>
                  <span>
                    {language === "hi"
                      ? `पृष्ठ ${page} / ${pageCount}`
                      : `Page ${page} of ${pageCount}`}
                  </span>
                  <button
                    type="button"
                    disabled={page === pageCount}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    {language === "hi" ? "अगला" : "Next"}
                  </button>
                </div>
              )}
              {!isSitemap && content.pages?.length > 0 && (
                <section className="public-module-sitemap">
                  <h2>{language === "hi" ? "पृष्ठ" : "Pages"}</h2>
                  <ul>
                    {content.pages.map((item) => (
                      <li key={item.page_id}>
                        <Link to={`/page/${encodeURIComponent(item.page_url)}`}>
                          {getLocalizedValue(item, "page_title", language)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </article>
      </main>
  );
}
