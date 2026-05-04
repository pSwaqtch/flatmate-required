import { FlatmateService } from "@/services/flatmate.service";
import { notFound } from "next/navigation";
import FlatmateDetailClient from "./flatmate-detail-client";

export default async function FlatmateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await FlatmateService.getById(id);
  if (!profile) notFound();
  // strip phone — client page fetches with auth to get it
  const { phone: _phone, ...safe } = profile as any;
  return <FlatmateDetailClient profile={safe} profileId={id} />;
}
