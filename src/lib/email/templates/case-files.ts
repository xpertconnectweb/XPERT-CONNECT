import { COMPANY_DOMAIN } from '@/lib/constants'
import {
  sendEmail, escapeHtml, formatDateTime, INTERNAL_EMAIL,
  wrapInLayout, logoBar, headerBanner, headerBannerWithBadge,
  footer, detailsCard, ctaButton,
} from '../base'

/**
 * Notices about case reports and messages.
 *
 * NONE of these carry the patient's name, the file name or any of the text.
 * Email is not a private channel, and the internal notice goes to the people
 * who, by design, may not see the content.
 */

const NAVY = 'linear-gradient(135deg,#1a2a4a 0%,#2a3f6a 100%)'

function caseLink(referralId: string): string {
  return `${COMPANY_DOMAIN}/professionals/referrals?case=${encodeURIComponent(referralId)}`
}

function partyEmail(opts: {
  to: string
  subject: string
  title: string
  subtitle: string
  icon: string
  recipientName: string
  bodyHtml: string
  cta: string
  referralId: string
}) {
  return sendEmail({
    to: opts.to,
    subject: opts.subject,
    html: wrapInLayout(`
      ${logoBar()}
      ${headerBanner(opts.title, opts.subtitle, NAVY, opts.icon)}

      <div style="padding:36px 32px;">
        <p style="font-size:16px;color:#1f2937;line-height:1.7;margin:0 0 8px 0;">
          Dear <strong>${escapeHtml(opts.recipientName)}</strong>,
        </p>
        <p style="font-size:15px;color:#4b5563;line-height:1.7;margin:0;">
          ${opts.bodyHtml}
        </p>

        ${ctaButton(opts.cta, caseLink(opts.referralId), NAVY, 'rgba(26,42,74,0.35)')}

        <p style="font-size:13px;color:#6b7280;line-height:1.7;margin:0;">
          For privacy, this email does not include patient details. Sign in to the portal to see the case.
        </p>
      </div>

      ${footer('This is an automated notification. Please do not reply directly to this email.')}
    `),
  })
}

/** To the firm, when the clinic sends one of the three reports. */
export function caseReportEmail(to: string, firmName: string, clinicName: string, reportLabel: string, referralId: string) {
  return partyEmail({
    to,
    subject: `${reportLabel} ready to download | Xpert Connect`,
    title: 'New Report',
    subtitle: 'A clinic sent you a report for one of your referrals',
    icon: '&#128196;',
    recipientName: firmName,
    bodyHtml: `<strong style="color:#1f2937;">${escapeHtml(clinicName)}</strong> sent you the <strong style="color:#1f2937;">${escapeHtml(reportLabel)}</strong> for one of your referrals. It is ready to download in the portal.`,
    cta: 'Open the Report',
    referralId,
  })
}

/** To the other side, when a message is written in a case. */
export function caseMessageEmail(to: string, recipientName: string, senderName: string, referralId: string) {
  return partyEmail({
    to,
    subject: 'New message about a referral | Xpert Connect',
    title: 'New Message',
    subtitle: 'You have a new message about one of your referrals',
    icon: '&#128172;',
    recipientName,
    bodyHtml: `<strong style="color:#1f2937;">${escapeHtml(senderName)}</strong> wrote to you about one of your referrals. Sign in to read it and reply.`,
    cta: 'Read the Message',
    referralId,
  })
}

/** To Xpert Connect: that something was sent, and nothing about what it says. */
export function caseInternalEmail(opts: {
  what: string
  from: string
  to: string
  sentAt: string
  /** Things the team has to act on, such as a firm without a login. */
  notices?: string[]
}) {
  const notices = (opts.notices ?? [])
    .map(
      (n) =>
        `<p style="font-size:14px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;line-height:1.6;margin:0 0 16px 0;padding:12px 16px;">${escapeHtml(n)}</p>`
    )
    .join('')

  return sendEmail({
    to: INTERNAL_EMAIL,
    subject: `[Internal] ${opts.what} sent: ${opts.from} → ${opts.to}`,
    html: wrapInLayout(`
      ${logoBar()}
      ${headerBannerWithBadge(`${escapeHtml(opts.what)} Sent`, 'This is only a notice. The content is private between the clinic and the attorney.', NAVY, 'Internal')}

      <div style="padding:36px 32px;">
        ${detailsCard('Notice', NAVY, [
          { label: 'Sent', value: escapeHtml(opts.what) },
          { label: 'From', value: escapeHtml(opts.from) },
          { label: 'To', value: escapeHtml(opts.to) },
          { label: 'Date', value: `${formatDateTime(opts.sentAt)} (ET)` },
        ])}
        ${notices}
      </div>

      ${footer('Internal automated notification. Confidential.')}
    `),
  })
}
