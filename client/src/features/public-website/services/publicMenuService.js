import {
  fetchPublicFrontMenus,
  fetchPublicPage,
  fetchPublicService,
  fetchPublicEvent,
  fetchPublicSiteData,
  fetchPublicModule,
  fetchPublicModuleRecord,
  fetchPublicRoute,
  submitPublicFeedback,
} from "../../../services/frontMenuService";

export const getPublicMenu = (location) => fetchPublicFrontMenus(location);

export const getPublicPageBySlug = (slug) => fetchPublicPage(slug);

export const getPublicServiceById = (id) => fetchPublicService(id);

export const getPublicEventById = (id) => fetchPublicEvent(id);

export const getPublicSiteData = () => fetchPublicSiteData();

export const getPublicModuleBySlug = (slug) => fetchPublicModule(slug);

export const getPublicModuleRecordById = (moduleKey, id) =>
  fetchPublicModuleRecord(moduleKey, id);

export const resolvePublicRoute = (path) => fetchPublicRoute(path);

export const submitFeedback = (data) => submitPublicFeedback(data);
