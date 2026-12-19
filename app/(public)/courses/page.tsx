import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog/catalog-view";

export const instant = false;

export const metadata: Metadata = {
  title: "Courses",
};

export default function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string; page?: string }>;
}) {
  return <CatalogView searchParams={searchParams} />;
}
