import { SettingsForm } from "@/components/settings/settings-form";
import { getSettings } from "@/lib/settings";

export const instant = false;

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <section className="flex flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <SettingsForm settings={settings} />
    </section>
  );
}
