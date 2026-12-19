import { Suspense } from "react";
import { DeletionRequest } from "@/components/auth/deletion-request";
import { ChangePasswordForm, ProfileForm } from "@/components/auth/profile-forms";
import { requireUser } from "@/lib/auth/guards";

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="px-4 py-16">Loading your profile…</p>}>
      <ProfileBody />
    </Suspense>
  );
}

async function ProfileBody() {
  const user = await requireUser("/profile");

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-10 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
      <ProfileForm name={user.name} bio={user.bio ?? ""} showBio={user.role === "TEACHER"} />
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Change password</h2>
        <ChangePasswordForm />
      </div>
      {user.role === "ADMIN" ? null : (
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">Delete account</h2>
          <DeletionRequest requested={user.deletionRequestedAt !== null} />
        </div>
      )}
    </section>
  );
}
