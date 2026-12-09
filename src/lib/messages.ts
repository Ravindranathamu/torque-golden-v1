import type { JobCard, MarketingReminder, WorkshopSettings } from "../types";
import { money, publicAppUrl, shortDate } from "./utils";

export function reservationLink(settings: WorkshopSettings): string {
  const token = encodeURIComponent(settings.bookingToken ?? "");
  return `${publicAppUrl(settings)}/book?token=${token}`;
}

export function acceptanceMessage(job: JobCard, settings: WorkshopSettings): string {
  return `Hello ${job.customerName} 👋\n\nThank you for choosing ${settings.companyName}. We have safely received your vehicle ${job.vehicleNo} 🚗\n\n📋 Job Card: ${job.id}\n🔧 Repair type: ${job.repairType}\n\nOur team is inspecting it now and we will keep you updated with every important progress note.`;
}

export function checkoutMessage(
  job: JobCard,
  total: number,
  settings: WorkshopSettings,
  creditDue?: string,
): string {
  const base =
    job.paymentMethod === "Credit"
      ? `Thank you for choosing ${settings.companyName} ✅\n\nYour vehicle ${job.vehicleNo} has been repaired and released on agreed credit terms 🚗\n\n🧾 Invoice: ${job.id}\n💰 Invoice amount: ${money(total)}\n📅 Payment due: ${creditDue ? shortDate(creditDue) : "as agreed"}\n\n📄 Please find your invoice attached.`
      : `Thank you for choosing ${settings.companyName} ✅\n\nYour vehicle ${job.vehicleNo} has been serviced and is ready for collection 🚗\n\n🧾 Invoice: ${job.id}\n💰 Amount paid: ${money(total)}\n\n📄 Please find your digital receipt attached.`;
  const reviewUrl = settings.googleReviewUrl?.trim();
  const review = reviewUrl
    ? `\n\nIf you are satisfied with our service, we would appreciate a short Google review ⭐:\n${reviewUrl}`
    : "";
  return `${base}${review}`;
}

export function creditReminderMessage(
  customerName: string,
  vehicleNo: string,
  remaining: number,
  dueDate: string,
  settings: WorkshopSettings,
): string {
  return `Hello ${customerName},\n\n🔔 Friendly payment reminder from ${settings.companyName}.\n\nYour outstanding balance of ${money(remaining)} for vehicle ${vehicleNo} is due on ${shortDate(dueDate)} 📅\n\n💳 Kindly arrange settlement at your earliest convenience. If you have already paid, please ignore this message.\n\nThank you!`;
}

export function creditSettledMessage(
  customerName: string,
  vehicleNo: string,
  remaining: number,
  settings: WorkshopSettings,
): string {
  return remaining <= 0
    ? `Thank you ${customerName}! ✅\n\nYour account for vehicle ${vehicleNo} is now fully settled with ${settings.companyName} 🚗\n\nWe truly appreciate your business and look forward to serving you again 🙏`
    : `Thank you ${customerName}! ✅\n\nWe have received your payment for vehicle ${vehicleNo}.\n\n💰 Remaining outstanding balance: ${money(remaining)}\n\nPlease arrange settlement within the agreed credit period. Thank you!`;
}

export function marketingMessage(
  reminder: MarketingReminder,
  settings: WorkshopSettings,
): string {
  const booking = `\n\n📅 Reserve your next service appointment here:\n${reservationLink(settings)}`;
  if (reminder.triggerType === "Periodic Cycle") {
    const cycle = reminder.avgCycleDays ?? 90;
    return `Hello ${reminder.customerName}! 🚗\n\nWe noticed it has been about ${cycle} days since your last periodic service for ${reminder.vehicleNo} at ${settings.companyName}.\n\nBased on your vehicle's regular driving cycle, your next maintenance is approaching on ${shortDate(reminder.targetDate)} 📅\n\nReserve an early slot. See you soon! ✨${booking}`;
  }
  return `Hello ${reminder.customerName}! 🚗\n\nTwo days ago our team repaired your vehicle ${reminder.vehicleNo} at ${settings.companyName}. We hope it is driving perfectly.\n\nOur system noticed your odometer is approaching a major service interval — your vehicle is close to its ${reminder.targetMileage?.toLocaleString()} km periodic service 🔧\n\nWe welcome you back to book an early slot and keep your engine healthy and your parts warranty secure. See you soon!${booking}`;
}

export function afterServiceFollowUpMessage(
  reminder: MarketingReminder,
  settings: WorkshopSettings,
): string {
  const reviewUrl = settings.googleReviewUrl?.trim();
  const review = reviewUrl
    ? `\n\nIf you are happy with our service, please take 10 seconds to leave us a review ⭐:\n${reviewUrl}`
    : "";
  const booking = `\n\n📅 Reserve your next service appointment here:\n${reservationLink(settings)}`;
  return `Hello ${reminder.customerName}! 👋\n\nIt has been 2 days since we handed over your vehicle ${reminder.vehicleNo} at ${settings.companyName}. We want to make sure it is driving beautifully and performing to your complete satisfaction 🚗${review}${booking}`;
}

export function handoverMessage(job: JobCard, settings: WorkshopSettings): string {
  const reviewUrl = settings.googleReviewUrl?.trim();
  const review = reviewUrl
    ? `\n\nIf you are satisfied with our service, we would appreciate a short Google review ⭐:\n${reviewUrl}`
    : "";
  return `Dear ${job.customerName} 🎉\n\nThank you for trusting ${settings.companyName} with your repair. We are pleased to inform you that your vehicle ${job.vehicleNo} has been returned and handed over safely 🚗\n\nIf you have any questions or would like anything checked, please contact our workshop team 📞${review}\n\nWarm regards,\n${settings.companyName}`;
}

export function ownerIntakeMessage(job: JobCard, settings: WorkshopSettings): string {
  return `🔔 Owner alert · ${settings.companyName}\n\n🚗 New intake: ${job.vehicleNo} (${job.make} ${job.model})\n👤 Customer: ${job.customerName}\n🔧 Repair type: ${job.repairType}\n📥 Intake: ${job.intakeType}\n📋 Job card: ${job.id}\n\nOpen the job card to review photos, tasks and the estimate.`;
}

export function appointmentReceivedMessage(
  customerName: string,
  vehicleNo: string,
  scheduledAt: string,
  repairType: string,
  settings: WorkshopSettings,
  reference?: string,
): string {
  return `Hello ${customerName} 👋\n\nThank you for contacting ${settings.companyName}. We have received your reservation request ✅\n\n${reference ? `📋 Reference: ${reference}\n` : ""}🚗 Vehicle: ${vehicleNo}\n🔧 Repair type: ${repairType}\n📅 Preferred time: ${formatAppointment(scheduledAt)}\n\nOur workshop team will contact you to confirm availability and any next steps. Please reply here or call us if you need to change anything.`;
}

export function appointmentConfirmedMessage(
  customerName: string,
  vehicleNo: string,
  scheduledAt: string,
  settings: WorkshopSettings,
): string {
  return `Hello ${customerName} ✅\n\nWe are pleased to confirm your appointment at ${settings.companyName} for ${formatAppointment(scheduledAt)} 📅\n\n🚗 Vehicle: ${vehicleNo}\n\nPlease call us if you need to change it. We look forward to welcoming you!`;
}

export function appointmentRescheduledMessage(
  customerName: string,
  vehicleNo: string,
  scheduledAt: string,
  settings: WorkshopSettings,
): string {
  return `Hello ${customerName} 🔄\n\nYour appointment at ${settings.companyName} has been moved to ${formatAppointment(scheduledAt)} 📅\n\n🚗 Vehicle: ${vehicleNo}\n\nPlease reply here if this is not convenient, and our team will help find another time.`;
}

export function appointmentCancelledMessage(
  customerName: string,
  vehicleNo: string,
  scheduledAt: string,
  reason: string,
  settings: WorkshopSettings,
): string {
  return `Hello ${customerName} ❌\n\nWe are writing to let you know that your appointment with ${settings.companyName} for ${vehicleNo} on ${formatAppointment(scheduledAt)} has been cancelled.${reason ? `\n\n📝 Reason: ${reason}.` : ""}\n\nPlease contact us or reply here to reserve another convenient slot 📅`;
}

function formatAppointment(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
