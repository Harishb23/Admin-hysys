const nodemailer = require('nodemailer');

// Initialize Transporter
function getTransporter() {
  const isEnabled = process.env.SMTP_ENABLED === 'true';
  if (!isEnabled) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'mail.hysys.com',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: process.env.SMTP_SECURE !== 'false',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

/**
 * Send New Job Application Notification to HR
 */
async function sendApplicationNotification(application, jobTitle = null) {
  try {
    const transporter = getTransporter();
    const recipient = process.env.HR_NOTIFICATION_EMAIL || 'careers@hysys.com';
    const fromName = process.env.EMAIL_FROM_NAME || 'Hysys Careers Portal';
    const fromAddress = process.env.SMTP_USER || 'no-reply@hysys.com';

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #0f172a; padding: 24px; color: #ffffff; text-align: center;">
          <h2 style="margin: 0; font-size: 20px; letter-spacing: 0.5px;">HYSYS TECHNOLOGIES</h2>
          <p style="margin: 5px 0 0; color: #94a3b8; font-size: 14px;">New Candidate Application Received</p>
        </div>
        <div style="padding: 24px; color: #334155;">
          <p style="font-size: 16px; margin-top: 0;">A new candidate has submitted their resume for consideration:</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold; width: 40%;">Candidate Name:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${application.full_name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Email:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;"><a href="mailto:${application.email}" style="color: #2563eb;">${application.email}</a></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Phone Number:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${application.phone_number || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Position Applied:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${jobTitle || application.area_of_interest || 'General Consideration'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Experience Level:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${application.experience_level || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Location Preference:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${application.location_preference || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Portfolio URL:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${application.portfolio_url ? `<a href="${application.portfolio_url}" target="_blank" style="color: #2563eb;">${application.portfolio_url}</a>` : 'N/A'}</td>
            </tr>
          </table>

          ${application.cover_note ? `
            <div style="margin-top: 20px; background-color: #f8fafc; padding: 16px; border-radius: 6px; border-left: 4px solid #2563eb;">
              <strong style="display: block; margin-bottom: 6px; font-size: 13px; color: #475569; text-transform: uppercase;">Cover Note:</strong>
              <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #1e293b;">${application.cover_note.replace(/\n/g, '<br/>')}</p>
            </div>
          ` : ''}

          <div style="margin-top: 24px; text-align: center;">
            <p style="font-size: 13px; color: #64748b;">Log in to the Hysys Admin Panel to view candidate profile & download resume.</p>
          </div>
        </div>
        <div style="background-color: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
          Hysys Technologies CMS &copy; ${new Date().getFullYear()}
        </div>
      </div>
    `;

    if (!transporter) {
      console.log(`[EMAIL NOTICE] SMTP disabled. New Application from ${application.full_name} (${application.email}) logged successfully.`);
      return true;
    }

    await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to: recipient,
      subject: `[New Career Application] ${application.full_name} - ${jobTitle || application.area_of_interest || 'General Application'}`,
      html: htmlContent
    });

    console.log(`[EMAIL SENT] Application notification dispatched to ${recipient}`);
    return true;
  } catch (error) {
    console.error('[EMAIL ERROR] Failed to send application notification:', error.message);
    return false;
  }
}

/**
 * Send Contact Inquiry Notification to Sales / Support
 */
async function sendInquiryNotification(inquiry) {
  try {
    const transporter = getTransporter();
    const recipient = process.env.INQUIRIES_NOTIFICATION_EMAIL || 'info@hysys.com';
    const fromName = process.env.EMAIL_FROM_NAME || 'Hysys Website Inquiries';
    const fromAddress = process.env.SMTP_USER || 'no-reply@hysys.com';

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #0f172a; padding: 24px; color: #ffffff; text-align: center;">
          <h2 style="margin: 0; font-size: 20px; letter-spacing: 0.5px;">HYSYS TECHNOLOGIES</h2>
          <p style="margin: 5px 0 0; color: #94a3b8; font-size: 14px;">New Client / Project Inquiry</p>
        </div>
        <div style="padding: 24px; color: #334155;">
          <table style="width: 100%; border-collapse: collapse; margin-top: 8px;">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold; width: 35%;">Client Name:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${inquiry.name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Email:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;"><a href="mailto:${inquiry.email}" style="color: #2563eb;">${inquiry.email}</a></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Phone:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${inquiry.phone || 'Not provided'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Service Interest:</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9;">${inquiry.service || 'General Inquiry'}</td>
            </tr>
          </table>

          <div style="margin-top: 20px; background-color: #f8fafc; padding: 16px; border-radius: 6px; border-left: 4px solid #0ea5e9;">
            <strong style="display: block; margin-bottom: 6px; font-size: 13px; color: #475569; text-transform: uppercase;">Message:</strong>
            <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #1e293b;">${inquiry.message.replace(/\n/g, '<br/>')}</p>
          </div>
        </div>
        <div style="background-color: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
          Hysys Technologies CMS &copy; ${new Date().getFullYear()}
        </div>
      </div>
    `;

    if (!transporter) {
      console.log(`[EMAIL NOTICE] SMTP disabled. New Inquiry from ${inquiry.name} (${inquiry.email}) logged successfully.`);
      return true;
    }

    await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to: recipient,
      subject: `[New Website Lead] ${inquiry.name} - ${inquiry.service || 'Inquiry'}`,
      html: htmlContent
    });

    console.log(`[EMAIL SENT] Inquiry notification dispatched to ${recipient}`);
    return true;
  } catch (error) {
    console.error('[EMAIL ERROR] Failed to send inquiry notification:', error.message);
    return false;
  }
}

module.exports = {
  sendApplicationNotification,
  sendInquiryNotification
};
