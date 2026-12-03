// Barrel re-export — all existing imports from '@/lib/email' continue to work
export { sendEmail } from './base'
export { referralCreatedEmail, internalNotificationEmail, clinicToLawyerReferralEmail, clinicToMedicalSpecialistReferralEmail } from './templates/referral'
export type { ReferralExtras } from './templates/referral'
export { contactFormEmail, contactConfirmationEmail } from './templates/contact'
export { directoryInquiryEmail, bodyShopInquiryEmail, proInquiryEmail } from './templates/directory'
export type { DirectoryInquiry } from './templates/directory'
export { newsletterWelcomeEmail, newsletterSubscriptionEmail } from './templates/newsletter'
export { referrerReferralNotificationEmail } from './templates/referrer'
