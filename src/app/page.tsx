import { CatalogClient } from "@/components/CatalogClient";
import { loadCatalogFromPublicCsv } from "@/lib/catalog-server";

export default function HomePage() {
  const articles = loadCatalogFromPublicCsv();

  return <CatalogClient initialArticles={articles} />;
}
