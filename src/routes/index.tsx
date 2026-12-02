import { createFileRoute } from "@tanstack/react-router";
import { LabPage } from "@/components/lab/LabPage";

const TITLE = "Business Intelligence & Supply Chain Performance Analytics — interactive demo";
const DESCRIPTION =
  "Regression and multicollinearity (VIF) analysis of delivery performance: an interactive synthetic-data rebuild of Question 3 of a three-question SRH Hamburg BI coursework exam (2024).";
const URL = "https://supply-chain-performance-analytics.lovable.app/";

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
