import { createFileRoute } from "@tanstack/react-router";
import { LabPage } from "@/components/lab/LabPage";

const TITLE = "Delivery Performance Analytics Lab";
const DESCRIPTION =
  "Three-question SRH business intelligence coursework scope; the interactive synthetic-data lab rebuilds Q3 with correlation, OLS regression and VIF diagnostics.";
const URL = "https://delivery-pattern-explorer.lovable.app/";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: LabPage,
});
