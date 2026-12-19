"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function CertificateDialog({
  open,
  code,
  onOpenChange,
}: {
  open: boolean;
  code: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>You&apos;ve earned your certificate!</DialogTitle>
          <DialogDescription>The remaining lessons are still available.</DialogDescription>
        </DialogHeader>
        {code ? (
          <DialogFooter>
            <Button asChild>
              <a href={`/api/certificates/${code}/pdf`}>Download</a>
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
