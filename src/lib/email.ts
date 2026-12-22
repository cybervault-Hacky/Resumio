import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";

export const isEmailConfigured = Boolean(env.smtp.host && env.smtp.from);

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    // Refuse to send credentials over a connection that could not be upgraded to TLS.
    requireTLS: env.isProduction && env.smtp.port !== 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

interface Email {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

export async function sendEmail(email: Email): Promise<void> {
  if (!isEmailConfigured) throw new Error("Email is not configured");
  await getTransporter().sendMail({ from: env.smtp.from, ...email });
}

export function passwordResetEmail(name: string, url: string): Omit<Email, "to"> {
  return {
    subject: "Reset your Resumio password",
    text: [
      `Hi ${name},`,
      "",
      "Use this link to choose a new password. It works once and expires in one hour.",
      "",
      url,
      "",
      "If you did not ask for this, you can ignore this email. Your password has not changed.",
      "",
      "Resumio",
    ].join("\n"),
  };
}
