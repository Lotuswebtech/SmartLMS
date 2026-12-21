import Link from "next/link";
import { connection } from "next/server";
import { brandingCss } from "@/lib/domain/color";
import { getSettings } from "@/lib/settings";
import { publicFilePath } from "@/lib/storage/paths";

export async function BrandingStyle() {
  await connection();
  const settings = await getSettings();
  return <style dangerouslySetInnerHTML={{ __html: brandingCss(settings.primaryColor) }} />;
}

export async function BrandLockup() {
  await connection();
  const settings = await getSettings();
  return (
    <Link href="/" className="flex items-center gap-2 font-heading text-lg font-semibold tracking-tight">
      {settings.logoKey ? (
        // The logo is an administrator-uploaded image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={publicFilePath(settings.logoKey)} alt="" className="h-8 w-auto max-w-32 object-contain" />
      ) : (
        <span
          aria-hidden
          className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
        >
          {settings.siteName.slice(0, 1)}
        </span>
      )}
      {settings.siteName}
    </Link>
  );
}

export function BrandLockupFallback() {
  return (
    <Link href="/" className="font-heading text-lg font-semibold tracking-tight">
      SmartLMS
    </Link>
  );
}

export async function FooterText() {
  await connection();
  const settings = await getSettings();
  return <>{settings.footer}</>;
}
