import { redirect } from "next/navigation";

export default async function LegacyListingsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (typeof value === "string" && value) qs.set(key, value);
  });
  if (!qs.has("mode")) qs.set("mode", "flats");
  redirect(`/browse?${qs.toString()}`);
}
