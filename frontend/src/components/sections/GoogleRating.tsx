import { Star } from "lucide-react";
import { site, verifiedClaims } from "@/config/site";

/** Google Maps rating with a link to the profile, so visitors can check it themselves. */
export function GoogleRating({ className = "" }: { className?: string }) {
  const rating = verifiedClaims.googleRating;
  if (rating === null) return null;
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm ${className}`}>
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
      <span className="font-bold">Rating {rating.toFixed(1).replace(".", ",")} di Google Maps</span>
      <a href={site.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="link">
        Baca ulasannya
      </a>
    </p>
  );
}
