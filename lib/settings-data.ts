export const emailTemplateKeys = [
  "welcome",
  "verifyEmail",
  "passwordReset",
  "teacherInvitation",
  "coursePublished",
  "changesRequested",
  "certificateIssued",
] as const;

export type EmailTemplateKey = (typeof emailTemplateKeys)[number];

export const emailTemplateMeta: Record<EmailTemplateKey, { label: string; placeholders: string[] }> = {
  welcome: { label: "Welcome", placeholders: ["siteName", "name"] },
  verifyEmail: { label: "Verify email", placeholders: ["siteName", "name", "url"] },
  passwordReset: { label: "Password reset", placeholders: ["siteName", "url"] },
  teacherInvitation: { label: "Teacher invitation", placeholders: ["siteName", "name", "url"] },
  coursePublished: { label: "Course published", placeholders: ["siteName", "name", "courseTitle", "url"] },
  changesRequested: {
    label: "Changes requested",
    placeholders: ["siteName", "name", "courseTitle", "comment", "url"],
  },
  certificateIssued: {
    label: "Certificate issued",
    placeholders: ["siteName", "name", "courseTitle", "url"],
  },
};

export type EmailTemplate = {
  subject: string;
  body: string;
};

export type EmailTemplates = Record<EmailTemplateKey, EmailTemplate>;

export const settingDefaults = {
  siteName: "SmartLMS",
  primaryColor: "#B45309",
  certificateThresholdPercent: 75,
  certificatePageSize: "letter" as "letter" | "a4",
  footer: "© Hindu Heritage Foundation of America",
  contactEmail: "admin@smartlms.local",
  logoKey: "",
  faviconKey: "",
  signatoryName: "",
  signatoryTitle: "",
  signatureKey: "",
  privacyHtml: "<p>This privacy policy is a placeholder. The organization will replace it before launch.</p>",
  termsHtml: "<p>These terms of use are a placeholder. The organization will replace them before launch.</p>",
  emailTemplates: {
    welcome: {
      subject: "Welcome to {{siteName}}",
      body: "Hello {{name}}, your SmartLMS account is ready.",
    },
    verifyEmail: {
      subject: "Verify your email",
      body: "Hello {{name}}, confirm your email: {{url}}",
    },
    passwordReset: {
      subject: "Reset your password",
      body: "Reset your password: {{url}} This link expires in 60 minutes.",
    },
    teacherInvitation: {
      subject: "You are invited to teach on {{siteName}}",
      body: "Accept your teacher invitation: {{url}} This link expires in 7 days.",
    },
    coursePublished: {
      subject: "Your course is published",
      body: "Hello {{name}}, {{courseTitle}} is now published. {{url}}",
    },
    changesRequested: {
      subject: "Changes requested on your course",
      body: "Hello {{name}}, an administrator asked for changes on {{courseTitle}}: {{comment}} {{url}}",
    },
    certificateIssued: {
      subject: "Your certificate is ready",
      body: "Hello {{name}}, you earned a certificate for {{courseTitle}}. {{url}}",
    },
  } satisfies EmailTemplates,
};

export type Settings = typeof settingDefaults;
export type SettingKey = keyof Settings;
