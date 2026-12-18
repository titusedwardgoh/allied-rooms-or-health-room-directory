import { SITE_URL } from "@/lib/site";

const PUBLIC_CRAWL = {
  allow: "/",
  disallow: ["/admin/", "/api/"],
};

export default function robots() {
  return {
    rules: [
      { userAgent: "*", ...PUBLIC_CRAWL },
      { userAgent: "OAI-SearchBot", ...PUBLIC_CRAWL },
      { userAgent: "GPTBot", ...PUBLIC_CRAWL },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
