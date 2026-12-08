"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WhatsAppLink } from "./WhatsAppLink";
import { WhatsAppIcon } from "./WhatsAppIcon";

/** Sticky bottom bar on mobile: WhatsApp + price/estimate. Hidden on the estimate page itself. */
export function MobileCtaBar() {
  const pathname = usePathname();
  const onPricing = pathname === "/harga";
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 backdrop-blur sm:hidden">
      <div className="flex gap-2">
        <WhatsAppLink placement="sticky_mobile" className="btn-wa flex-1">
          <WhatsAppIcon className="h-5 w-5" />
          WhatsApp
        </WhatsAppLink>
        {!onPricing && (
          <Link href="/harga#estimasi" className="btn-outline flex-1">
            Cek Estimasi Harga
          </Link>
        )}
      </div>
    </div>
  );
}
