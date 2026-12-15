import Image from "next/image";
import Link from "next/link";
import { homeAssets } from "@/lib/marketing/home-assets";
import { cn } from "@/lib/utils";

type LogoProps = {
  variant?: "light" | "dark";
  className?: string;
  /** Header uses compact size; footer uses larger mark from Figma */
  size?: "header" | "footer";
  /** Override home target (e.g. marketing waitlist host from auth pages). */
  href?: string;
};

export function Logo({
  variant = "dark",
  className,
  size = "header",
  href = "/",
}: LogoProps) {
  const dimensions =
    size === "footer"
      ? { width: 80, height: 80, className: "h-20 w-20" }
      : { width: 52, height: 52, className: "h-[3.25rem] w-[3.25rem]" };

  const mark = (
    <Image
      src={size === "footer" ? homeAssets.logoFooter : homeAssets.logo}
      alt="Remote Air Service"
      width={dimensions.width}
      height={dimensions.height}
      className={cn("object-contain", dimensions.className)}
      priority={size === "header"}
    />
  );

  const classNames = cn(
    "inline-flex shrink-0 items-center",
    variant === "light" ? "text-sidebar-foreground" : "text-foreground",
    className,
  );

  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} className={classNames} aria-label="Remote Air Service — home">
        {mark}
      </a>
    );
  }

  return (
    <Link
      href={href}
      className={classNames}
      aria-label="Remote Air Service — home"
    >
      {mark}
    </Link>
  );
}
