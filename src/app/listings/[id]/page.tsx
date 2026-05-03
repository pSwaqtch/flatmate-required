import React from "react";
import { ListingService } from "@/services/listing.service";
import ListingClientPage from "./listing-client-page";
import { db } from "@/lib/db";

export default async function ListingDetailPageServer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  // Fetch initial listing data on the server (unauthenticated by default)
  const listing = await ListingService.getById(id);

  if (!listing) {
    return (
      <div className="text-center py-24 space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">Listing not found</h2>
        <p className="text-slate-500">The listing you are looking for may have been removed or is no longer active.</p>
        <a href="/listings" className="inline-block px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50">
          Back to Listings
        </a>
      </div>
    );
  }

  // Increment view count asynchronously
  db.query("UPDATE listings SET views_count = views_count + 1 WHERE id = $1", [id]).catch(console.error);

  return <ListingClientPage initialListing={listing} listingId={id} />;
}
