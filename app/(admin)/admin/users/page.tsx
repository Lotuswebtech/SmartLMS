import Link from "next/link";
import type { Prisma, Role, UserStatus } from "@prisma/client";
import { UserActions } from "@/components/admin/user-actions";
import { LocalDate } from "@/components/local-date";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";

export const instant = false;

const pageSize = 25;
const roles = ["STUDENT", "TEACHER", "ADMIN"] as const;
const statuses = ["ACTIVE", "SUSPENDED"] as const;

function first(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() ?? "";
}

function asRole(value: string): Role | undefined {
  return roles.find((role) => role === value);
}

function asStatus(value: string): UserStatus | undefined {
  return statuses.find((status) => status === value);
}

function listHref(page: number, q: string, role: string, status: string): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (role) params.set("role", role);
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/admin/users?${search}` : "/admin/users";
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireRole(["ADMIN"], "/admin/users");
  const params = await searchParams;
  const q = first(params.q);
  const role = asRole(first(params.role));
  const status = asStatus(first(params.status));
  const requestedPage = Number(first(params.page) || "1");
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const where: Prisma.UserWhereInput = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
  };

  const total = await db.user.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pageCount);
  const users = await db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      lastLoginAt: true,
      deletionRequestedAt: true,
    },
  });

  return (
    <section className="flex flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Users</h1>
        <p className="text-sm text-muted-foreground">{total} accounts</p>
      </div>
      <form className="flex flex-wrap items-end gap-2" action="/admin/users">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm">
          Search
          <Input name="q" defaultValue={q} placeholder="Name or email" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Role
          <select
            name="role"
            defaultValue={role ?? ""}
            className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
          >
            <option value="">Any</option>
            {roles.map((item) => (
              <option key={item} value={item}>
                {item.charAt(0) + item.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Status
          <select
            name="status"
            defaultValue={status ?? ""}
            className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
          >
            <option value="">Any</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item.charAt(0) + item.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </form>
      {users.length === 0 ? (
        <p>No accounts match these filters.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Last login</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
                    {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={user.status === "SUSPENDED" ? "destructive" : "outline"}>
                    {user.status === "ACTIVE" ? "Active" : "Suspended"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <LocalDate value={user.createdAt.toISOString()} />
                </TableCell>
                <TableCell>
                  <LocalDate value={user.lastLoginAt ? user.lastLoginAt.toISOString() : null} />
                </TableCell>
                <TableCell>
                  <UserActions
                    userId={user.id}
                    name={user.name}
                    role={user.role}
                    status={user.status}
                    deletionRequested={user.deletionRequestedAt !== null}
                    isSelf={user.id === actor.id}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {pageCount > 1 ? (
        <div className="flex items-center gap-3 text-sm">
          {currentPage > 1 ? (
            <Link className="underline" href={listHref(currentPage - 1, q, role ?? "", status ?? "")}>
              Previous
            </Link>
          ) : null}
          <span>
            Page {currentPage} of {pageCount}
          </span>
          {currentPage < pageCount ? (
            <Link className="underline" href={listHref(currentPage + 1, q, role ?? "", status ?? "")}>
              Next
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
