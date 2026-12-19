
import mongoose from "mongoose";

const lookupSchema = new mongoose.Schema(
  {},
  {
    strict: false,
    timestamps: false,
    versionKey: false,
  }
);

export const FrontMenuType =
  mongoose.models.FrontMenuType ||
  mongoose.model("FrontMenuType", lookupSchema, "tbl_menu_type");

export const FrontMenuPage =
  mongoose.models.FrontMenuPage ||
  mongoose.model("FrontMenuPage", lookupSchema, "tbl_pages");

export const FrontMenuModule =
  mongoose.models.FrontMenuModule ||
  mongoose.model("FrontMenuModule", lookupSchema, "tbl_menu_modules");

export const FrontPublicSettings =
  mongoose.models.FrontPublicSettings ||
  mongoose.model("FrontPublicSettings", lookupSchema, "comm_settings");

export const FrontPublicSlider =
  mongoose.models.FrontPublicSlider ||
  mongoose.model("FrontPublicSlider", lookupSchema, "tbl_sliders");

export const FrontSliderCategory =
  mongoose.models.FrontSliderCategory ||
  mongoose.model("FrontSliderCategory", lookupSchema, "tbl_slider_category");

export const FrontPublicFeedback =
  mongoose.models.FrontPublicFeedback ||
  mongoose.model("FrontPublicFeedback", lookupSchema, "comm_feedback");

export const FrontPublicService =
  mongoose.models.FrontPublicService ||
  mongoose.model("FrontPublicService", lookupSchema, "comm_services");

export const FrontPublicNews =
  mongoose.models.FrontPublicNews ||
  mongoose.model("FrontPublicNews", lookupSchema, "comm_news");

export const FrontPublicTestimonial =
  mongoose.models.FrontPublicTestimonial ||
  mongoose.model("FrontPublicTestimonial", lookupSchema, "comm_testimonials");

export const FrontCollegeStat =
  mongoose.models.FrontCollegeStat ||
  mongoose.model("FrontCollegeStat", lookupSchema, "comm_collegestats");

export const FrontPublicStatistic =
  mongoose.models.FrontPublicStatistic ||
  mongoose.model("FrontPublicStatistic", lookupSchema, "comm_statistics");

export const FrontNotice =
  mongoose.models.FrontNotice ||
  mongoose.model("FrontNotice", lookupSchema, "comm_noticeboard");

export const FrontEvent =
  mongoose.models.FrontEvent ||
  mongoose.model("FrontEvent", lookupSchema, "comm_events");

export const FrontDepartment =
  mongoose.models.FrontDepartment ||
  mongoose.model("FrontDepartment", lookupSchema, "comm_explore_departments");

export const FrontGallery =
  mongoose.models.FrontGallery ||
  mongoose.model("FrontGallery", lookupSchema, "tbl_photo_gallery");

export const FrontExcellence =
  mongoose.models.FrontExcellence ||
  mongoose.model("FrontExcellence", lookupSchema, "comm_excellence");

export const FrontHomeFeature =
  mongoose.models.FrontHomeFeature ||
  mongoose.model("FrontHomeFeature", lookupSchema, "home_features");

export const FrontPublicWhatsNew =
  mongoose.models.FrontPublicWhatsNew ||
  mongoose.model("FrontPublicWhatsNew", lookupSchema, "tbl_whats_new");

export const FrontMessage =
  mongoose.models.FrontMessage ||
  mongoose.model("FrontMessage", lookupSchema, "comm_messages");

export const FrontPublicMedia =
  mongoose.models.FrontPublicMedia ||
  mongoose.model("FrontPublicMedia", lookupSchema, "comm_media");

export const FrontPublicUserManual =
  mongoose.models.FrontPublicUserManual ||
  mongoose.model("FrontPublicUserManual", lookupSchema, "tbl_user_manual");

export const FrontAuthority =
  mongoose.models.FrontAuthority ||
  mongoose.model("FrontAuthority", lookupSchema, "comm_authority");

export const FrontPublicAcademic =
  mongoose.models.FrontPublicAcademic ||
  mongoose.model("FrontPublicAcademic", lookupSchema, "comm_academic");

export const FrontPublicModelpapers =
  mongoose.models.FrontPublicModelpapers ||
  mongoose.model("FrontPublicModelpapers", lookupSchema, "comm_modelpapers");

export const FrontPublicCircular =
  mongoose.models.FrontPublicCircular ||
  mongoose.model("FrontPublicCircular", lookupSchema, "comm_circulars");

export const FrontPublicCircularCategory =
  mongoose.models.FrontPublicCircularCategory ||
  mongoose.model("FrontPublicCircularCategory", lookupSchema, "comm_circular_category");

export const FrontPublicCircularSection =
  mongoose.models.FrontPublicCircularSection ||
  mongoose.model("FrontPublicCircularSection", lookupSchema, "comm_circular_section");

export const FrontPublicReports =
  mongoose.models.FrontPublicReports ||
  mongoose.model("FrontPublicReports", lookupSchema, "comm_reports");

export const FrontPublicReportsCategory =
  mongoose.models.FrontPublicReportsCategory ||
  mongoose.model("FrontPublicReportsCategory", lookupSchema, "comm_reports_category");

export const FrontPublicDownloads =
  mongoose.models.FrontPublicDownloads ||
  mongoose.model("FrontPublicDownloads", lookupSchema, "comm_forms_download");

export const FrontPublicContact =
  mongoose.models.FrontPublicContact ||
  mongoose.model("FrontPublicContact", lookupSchema, "comm_contact");

export const FrontPublicContactCategory =
  mongoose.models.FrontPublicContactCategory ||
  mongoose.model("FrontPublicContactCategory", lookupSchema, "comm_contact_category");

export const FrontPublicContactDesignation =
  mongoose.models.FrontPublicContactDesignation ||
  mongoose.model("FrontPublicContactDesignation", lookupSchema, "comm_contact_designation");

export const FrontPublicLocation =
  mongoose.models.FrontPublicLocation ||
  mongoose.model("FrontPublicLocation", lookupSchema, "comm_location");

export const FrontPublicRTI =
  mongoose.models.FrontPublicRTI ||
  mongoose.model("FrontPublicRTI", lookupSchema, "comm_rti");

export const FrontPublicRulesActs =
  mongoose.models.FrontPublicRulesActs ||
  mongoose.model("FrontPublicRulesActs", lookupSchema, "comm_rules_acts");

export const FrontPublicRulesActsCategory =
  mongoose.models.FrontPublicRulesActsCategory ||
  mongoose.model("FrontPublicRulesActsCategory", lookupSchema, "comm_rules_acts_category");

export const FrontPublicAdmitCard =
  mongoose.models.FrontPublicAdmitCard ||
  mongoose.model("FrontPublicAdmitCard", lookupSchema, "comm_admitcard");

export const FrontPublicStudent =
  mongoose.models.FrontPublicStudent ||
  mongoose.model("FrontPublicStudent", lookupSchema, "comm_student");

export const FrontPublicTimetable =
  mongoose.models.FrontPublicTimetable ||
  mongoose.model("FrontPublicTimetable", lookupSchema, "comm_timetable");

export const FrontPublicSyllabus =
  mongoose.models.FrontPublicSyllabus ||
  mongoose.model("FrontPublicSyllabus", lookupSchema, "comm_syllabus");

export const FrontPublicResults =
  mongoose.models.FrontPublicResults ||
  mongoose.model("FrontPublicResults", lookupSchema, "comm_results");

export const FrontPublicPhotoCategory =
  mongoose.models.FrontPublicPhotoCategory ||
  mongoose.model("FrontPublicPhotoCategory", lookupSchema, "tbl_photo_gallery_category");

export const FrontPublicImportantLink =
  mongoose.models.FrontPublicImportantLink ||
  mongoose.model("FrontPublicImportantLink", lookupSchema, "comm_important_links");

export const FrontPublicImportantWebsite =
  mongoose.models.FrontPublicImportantWebsite ||
  mongoose.model("FrontPublicImportantWebsite", lookupSchema, "comm_important_website");

export const FrontPublicSocial =
  mongoose.models.FrontPublicSocial ||
  mongoose.model("FrontPublicSocial", lookupSchema, "comm_social");

export const FrontPublicTender =
  mongoose.models.FrontPublicTender ||
  mongoose.model("FrontPublicTender", lookupSchema, "comm_tender");

export const FrontPublicVideo =
  mongoose.models.FrontPublicVideo ||
  mongoose.model("FrontPublicVideo", lookupSchema, "comm_video_gallery");

export const FrontPublicVideoCategory =
  mongoose.models.FrontPublicVideoCategory ||
  mongoose.model("FrontPublicVideoCategory", lookupSchema, "comm_video_gallery_category");

export const FrontPublicSpecialProject =
  mongoose.models.FrontPublicSpecialProject ||
  mongoose.model("FrontPublicSpecialProject", lookupSchema, "comm_splproject");

export const FrontPublicSpecialProjectCategory =
  mongoose.models.FrontPublicSpecialProjectCategory ||
  mongoose.model("FrontPublicSpecialProjectCategory", lookupSchema, "comm_splproject_category");
