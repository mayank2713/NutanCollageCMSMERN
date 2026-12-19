import { PublicSiteContext } from "./publicSiteContext";

export default function PublicSiteProvider({ value, children }) {
  return (
    <PublicSiteContext.Provider value={value}>
      {children}
    </PublicSiteContext.Provider>
  );
}
