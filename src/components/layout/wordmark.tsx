import Image from "next/image";
import Link from "next/link";

/** Orange on light backgrounds; white on dark or orange ones (guide §03). The white file ignores an admin-uploaded
 *  logo, which is the orange mark and would break that rule on a dark background. */
export function Wordmark({
  className,
  logoUrl,
  tone = "orange",
}: {
  className?: string;
  logoUrl?: string | null;
  tone?: "orange" | "white";
}) {
  const uploaded = tone === "orange" ? logoUrl : null;
  return (
    <Link
      href="/"
      aria-label="SupaChefs, home"
      className={`inline-flex min-h-11 items-center no-underline ${className ?? ""}`}
    >
      <Image
        src={
          uploaded ||
          (tone === "white"
            ? "/images/supachefs-wordmark-white.png"
            : "/images/supachefs-wordmark.png")
        }
        // shortcut: unoptimized so an admin-uploaded host outside remotePatterns cannot crash the page, optimize if logos get large.
        unoptimized={!!uploaded}
        alt=""
        width={800}
        height={182}
        // Rendered about 119px wide on phones, 132px on desktop (the guide's 120px minimum).
        sizes="(min-width: 1024px) 132px, 120px"
        priority={tone === "orange"}
        className="h-[27px] w-auto lg:h-[30px]"
      />
    </Link>
  );
}
