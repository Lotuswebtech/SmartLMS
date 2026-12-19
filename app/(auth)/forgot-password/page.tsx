import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Forgot password</h1>
      <ForgotPasswordForm />
    </section>
  );
}
