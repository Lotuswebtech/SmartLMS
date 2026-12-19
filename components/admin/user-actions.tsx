"use client";

import { useState } from "react";
import type { Role, UserStatus } from "@prisma/client";
import { changeRoleAction, completeDeletionAction, setStatusAction } from "@/lib/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const roles: Role[] = ["STUDENT", "TEACHER", "ADMIN"];

export function UserActions({
  userId,
  name,
  role,
  status,
  deletionRequested,
  isSelf,
}: {
  userId: string;
  name: string;
  role: Role;
  status: UserStatus;
  deletionRequested: boolean;
  isSelf: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [nextRole, setNextRole] = useState<Role>(role);

  async function run(task: () => Promise<{ error?: string }>) {
    setError(null);
    setPending(true);
    const result = await task();
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setRoleOpen(false);
    setDeleteOpen(false);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
        <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline" size="sm" disabled={isSelf || pending}>
              Change role
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change role</DialogTitle>
              <DialogDescription>
                Change {name} from {role.toLowerCase()} to another role. They will need to sign in again.
              </DialogDescription>
            </DialogHeader>
            <label className="flex flex-col gap-1 text-sm">
              Role
              <select
                className="h-8 rounded-lg border border-input bg-transparent px-2"
                value={nextRole}
                onChange={(event) => setNextRole(event.target.value as Role)}
              >
                {roles.map((item) => (
                  <option key={item} value={item}>
                    {item.charAt(0) + item.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
            <DialogFooter>
              <Button
                type="button"
                disabled={pending || nextRole === role}
                onClick={() => run(() => changeRoleAction({ userId, role: nextRole }))}
              >
                Confirm change
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isSelf || pending}
          onClick={() =>
            run(() =>
              setStatusAction({
                userId,
                status: status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
              }),
            )
          }
        >
          {status === "ACTIVE" ? "Suspend" : "Reactivate"}
        </Button>
        {deletionRequested ? (
          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogTrigger asChild>
              <Button type="button" variant="destructive" size="sm" disabled={pending}>
                Complete deletion
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Complete deletion</DialogTitle>
                <DialogDescription>
                  This replaces the name and email, clears the password, and suspends the account.
                  Enrollments and certificates stay for statistics.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={pending}
                  onClick={() => run(() => completeDeletionAction({ userId }))}
                >
                  Anonymize account
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>
      {isSelf ? <p className="text-xs text-muted-foreground">This is your account.</p> : null}
      {deletionRequested ? <Badge variant="destructive">Deletion requested</Badge> : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
