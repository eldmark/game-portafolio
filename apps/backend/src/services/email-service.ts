import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'delivered@resend.dev';

export type EmailDeliveryStatus = 'sent' | 'fallback';

export async function sendContactEmail(data: {
  name: string;
  email: string;
  message: string;
}): Promise<EmailDeliveryStatus> {
  if (!resend) {
    console.warn('Resend API key not configured, skipping email.');
    return 'fallback';
  }

  try {
    // the SDK reports HTTP failures (bad key, 4xx/5xx) in `error` instead of throwing
    const { error } = await resend.emails.send({
      from: 'Portfolio Contact <onboarding@resend.dev>',
      to: CONTACT_EMAIL,
      subject: `New message from ${data.name}`,
      replyTo: data.email,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${data.name}</p>
        <p><strong>Email:</strong> ${data.email}</p>
        <p><strong>Message:</strong></p>
        <p>${data.message}</p>
      `,
    });

    if (error) {
      console.error('Resend rejected the contact email:', error);
      return 'fallback';
    }

    return 'sent';
  } catch (error) {
    console.error('Failed to send email via Resend:', error);
    return 'fallback';
  }
}
