import { useContext } from "react";
import { PublicSiteContext } from "../context/publicSiteContext";

export default function usePublicSite() {
  const context = useContext(PublicSiteContext);
  if (!context) {
    throw new Error("usePublicSite must be used within PublicLayout.");
  }
  return context;
}
