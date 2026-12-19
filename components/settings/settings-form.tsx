"use client";

import { useState } from "react";
import { contrastAgainstWhite } from "@/lib/domain/color";
import {
  saveBrandingAction,
  saveCertificateSettingsAction,
  saveEmailTemplatesAction,
  saveLegalSettingsAction,
  sendTestEmailAction,
} from "@/lib/admin/settings-actions";
import type { EmailTemplateKey, EmailTemplates, Settings } from "@/lib/settings-data";
import { emailTemplateKeys, emailTemplateMeta } from "@/lib/settings-data";
import { FileField } from "@/components/settings/file-field";
import { RichTextEditor } from "@/components/settings/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function SettingsForm({ settings }: { settings: Settings }) {
  return (
    <Tabs defaultValue="branding">
      <TabsList className="flex h-auto flex-wrap">
        <TabsTrigger value="branding">Branding</TabsTrigger>
        <TabsTrigger value="certificate">Certificate</TabsTrigger>
        <TabsTrigger value="emails">Emails</TabsTrigger>
        <TabsTrigger value="legal">Legal pages</TabsTrigger>
      </TabsList>
      <TabsContent value="branding">
        <BrandingTab settings={settings} />
      </TabsContent>
      <TabsContent value="certificate">
        <CertificateTab settings={settings} />
      </TabsContent>
      <TabsContent value="emails">
        <EmailsTab templates={settings.emailTemplates} />
      </TabsContent>
      <TabsContent value="legal">
        <LegalTab privacyHtml={settings.privacyHtml} termsHtml={settings.termsHtml} />
      </TabsContent>
    </Tabs>
  );
}

function BrandingTab({ settings }: { settings: Settings }) {
  const [siteName, setSiteName] = useState(settings.siteName);
  const [primaryColor, setPrimaryColor] = useState(settings.primaryColor);
  const [footer, setFooter] = useState(settings.footer);
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [logoKey, setLogoKey] = useState(settings.logoKey);
  const [faviconKey, setFaviconKey] = useState(settings.faviconKey);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const contrast = /^#[0-9a-fA-F]{6}$/.test(primaryColor) ? contrastAgainstWhite(primaryColor) : 0;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await saveBrandingAction({
      siteName,
      primaryColor,
      footer,
      contactEmail,
      logoKey,
      faviconKey,
    });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage("Branding saved.");
  }

  return (
    <form className="flex max-w-xl flex-col gap-4 py-4" onSubmit={onSubmit}>
      <Field label="Site name">
        <Input value={siteName} onChange={(event) => setSiteName(event.target.value)} />
      </Field>
      <Field label="Primary color">
        <div className="flex flex-wrap items-center gap-2">
          <input
            aria-label="Color picker"
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(primaryColor) ? primaryColor : "#2563eb"}
            onChange={(event) => setPrimaryColor(event.target.value)}
            className="h-8 w-12"
          />
          <Input value={primaryColor} onChange={(event) => setPrimaryColor(event.target.value)} className="max-w-40" />
        </div>
        {contrast > 0 && contrast < 4.5 ? (
          <p className="text-sm text-destructive">
            This color is hard to read on white. Aim for a contrast of at least 4.5:1. Current ratio: {contrast.toFixed(2)}:1.
          </p>
        ) : null}
      </Field>
      <Field label="Footer">
        <Input value={footer} onChange={(event) => setFooter(event.target.value)} />
      </Field>
      <Field label="Contact email">
        <Input type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} />
      </Field>
      <FileField kind="logo" label="Logo" value={logoKey} onChange={setLogoKey} />
      <FileField kind="favicon" label="Favicon" value={faviconKey} onChange={setFaviconKey} />
      <Status error={error} message={message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save branding"}
      </Button>
    </form>
  );
}

function CertificateTab({ settings }: { settings: Settings }) {
  const [signatoryName, setSignatoryName] = useState(settings.signatoryName);
  const [signatoryTitle, setSignatoryTitle] = useState(settings.signatoryTitle);
  const [signatureKey, setSignatureKey] = useState(settings.signatureKey);
  const [pageSize, setPageSize] = useState(settings.certificatePageSize);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await saveCertificateSettingsAction({
      signatoryName,
      signatoryTitle,
      signatureKey,
      certificatePageSize: pageSize,
    });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage("Certificate settings saved.");
  }

  return (
    <form className="flex max-w-xl flex-col gap-4 py-4" onSubmit={onSubmit}>
      <Field label="Signatory name">
        <Input value={signatoryName} onChange={(event) => setSignatoryName(event.target.value)} />
      </Field>
      <Field label="Signatory title">
        <Input value={signatoryTitle} onChange={(event) => setSignatoryTitle(event.target.value)} />
      </Field>
      <FileField kind="signature" label="Signature image" value={signatureKey} onChange={setSignatureKey} />
      <Field label="Certificate page size">
        <select
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={pageSize}
          onChange={(event) => setPageSize(event.target.value as "letter" | "a4")}
        >
          <option value="letter">US Letter</option>
          <option value="a4">A4</option>
        </select>
      </Field>
      <p className="text-sm text-muted-foreground">
        {settings.certificateThresholdPercent}% — set by platform configuration
      </p>
      <Status error={error} message={message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save certificate settings"}
      </Button>
    </form>
  );
}

function EmailsTab({ templates }: { templates: EmailTemplates }) {
  const [draft, setDraft] = useState(templates);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(key: EmailTemplateKey, field: "subject" | "body", value: string) {
    setDraft((current) => ({ ...current, [key]: { ...current[key], [field]: value } }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await saveEmailTemplatesAction(draft);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage("Email templates saved.");
  }

  return (
    <form className="flex max-w-2xl flex-col gap-8 py-4" onSubmit={onSubmit}>
      {emailTemplateKeys.map((key) => (
        <fieldset key={key} className="flex flex-col gap-2">
          <legend className="text-base font-medium">{emailTemplateMeta[key].label}</legend>
          <p className="text-sm text-muted-foreground">
            Placeholders: {emailTemplateMeta[key].placeholders.map((item) => `{{${item}}}`).join(", ")}
          </p>
          <Field label="Subject">
            <Input value={draft[key].subject} onChange={(event) => update(key, "subject", event.target.value)} />
          </Field>
          <Field label="Body">
            <Textarea value={draft[key].body} onChange={(event) => update(key, "body", event.target.value)} />
          </Field>
          <TestEmailButton template={key} />
        </fieldset>
      ))}
      <Status error={error} message={message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save email templates"}
      </Button>
    </form>
  );
}

function TestEmailButton({ template }: { template: EmailTemplateKey }) {
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          const result = await sendTestEmailAction(template);
          setPending(false);
          setNote(result.error ?? "Test email sent. In local development it is printed in the server terminal.");
        }}
      >
        Send test to me
      </Button>
      {note ? <p className="text-sm">{note}</p> : null}
    </div>
  );
}

function LegalTab({ privacyHtml, termsHtml }: { privacyHtml: string; termsHtml: string }) {
  const [privacy, setPrivacy] = useState(privacyHtml);
  const [terms, setTerms] = useState(termsHtml);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await saveLegalSettingsAction({ privacyHtml: privacy, termsHtml: terms });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage("Legal pages saved.");
  }

  return (
    <form className="flex max-w-3xl flex-col gap-6 py-4" onSubmit={onSubmit}>
      <Field label="Privacy policy">
        <RichTextEditor value={privacy} onChange={setPrivacy} />
      </Field>
      <Field label="Terms of use">
        <RichTextEditor value={terms} onChange={setTerms} />
      </Field>
      <Status error={error} message={message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save legal pages"}
      </Button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

function Status({ error, message }: { error: string | null; message: string | null }) {
  return (
    <>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm">{message}</p> : null}
    </>
  );
}
