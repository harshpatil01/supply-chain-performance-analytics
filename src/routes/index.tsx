import { createFileRoute } from "@tanstack/react-router";
import { LabPage } from "@/components/lab/LabPage";

const TITLE = "Delivery Performance Analytics Lab";
const DESCRIPTION =
  "Interactive portfolio demo: Pearson correlation, OLS multiple regression and VIF multicollinearity checks on a deterministic synthetic delivery-performance dataset.";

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
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LabPage,
});
