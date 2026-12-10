import Image from "next/image";
import { cn } from "cn";

/**
 * Desktop only: a QR code a visitor scans with their phone. It opens supachefs.com/download, which sends
 * iPhones to the App Store and Android phones to Google Play (app/download/route.ts).
 */
export function DownloadQr({ className }: { className?: string }) {
  return (
    <div className={cn("flex-col items-center gap-1.5", className)}>
      <Image
        src="/download-qr.svg"
        alt="QR code: scan with your phone to download the SupaChefs app"
        width={112}
        height={112}
        unoptimized
        className="rounded-[10px] border-[1.5px] border-sand-light bg-white p-1.5"
      />
      <span className="text-xs text-secondary">Scan with your phone</span>
    </div>
  );
}
