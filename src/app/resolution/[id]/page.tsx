import { RESOLUTIONS } from "@/lib/resolutions";
import ResolutionPageClient from "./ResolutionPageClient";

// Required for static export - generate pages for all known resolution IDs
export function generateStaticParams() {
  return RESOLUTIONS.map((r) => ({ id: r.id }));
}

export default function ResolutionPage() {
  return <ResolutionPageClient />;
}
