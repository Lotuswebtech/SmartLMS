"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";

const links = [
  { href: "/admin/users", label: "Users" },
  { href: "/admin/invitations", label: "Invitations" },
  { href: "/admin/review", label: "Course review" },
  { href: "/admin/certificates", label: "Certificates" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/import", label: "Import" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminNav({ closeOnClick = false }: { closeOnClick?: boolean }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-3">
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        const item = (
          <Link
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-sm ${active ? "bg-muted font-medium" : "hover:bg-muted"}`}
          >
            {link.label}
          </Link>
        );
        if (!closeOnClick) {
          return <div key={link.href}>{item}</div>;
        }
        return (
          <SheetClose asChild key={link.href}>
            {item}
          </SheetClose>
        );
      })}
    </nav>
  );
}

export function AdminMobileNav() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          Menu
        </Button>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>Administration</SheetTitle>
        </SheetHeader>
        <AdminNav closeOnClick />
      </SheetContent>
    </Sheet>
  );
}
