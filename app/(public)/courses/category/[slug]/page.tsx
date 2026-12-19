import { CatalogView } from "@/components/catalog/catalog-view";

export const instant = false;

export default function CategoryCatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
}) {
  return <CategoryCatalog params={params} searchParams={searchParams} />;
}

async function CategoryCatalog({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
}) {
  const { slug } = await params;
  return <CatalogView categorySlug={slug} searchParams={searchParams} />;
}
