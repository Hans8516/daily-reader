// V1.5 Delivery Service — stubs ready for Nodemailer (email) and Twilio (WhatsApp)
// Uncomment and configure when V1.5 is implemented

// const nodemailer = require('nodemailer');
// const twilio = require('twilio');

async function sendEmail({ to, subject, chunkSummary, documentTitle, chunkIndex, totalChunks }) {
  // V1.5: implement with Nodemailer
  // const transporter = nodemailer.createTransport({ ... });
  // await transporter.sendMail({ from, to, subject, html: formatEmail(chunkSummary) });
  console.log(`[delivery/email] STUB — would send to ${to}: "${subject}"`);
}

async function sendWhatsApp({ to, chunkSummary, documentTitle, chunkIndex, totalChunks }) {
  // V1.5: implement with Twilio WhatsApp API
  // const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
  // await client.messages.create({ from: 'whatsapp:+14155238886', to: `whatsapp:${to}`, body: formatWA(chunkSummary) });
  console.log(`[delivery/whatsapp] STUB — would send to ${to}`);
}

// V1.5: cron job calls this for each user with a scheduled delivery time matching now
async function deliverDailyChunk(userId) {
  // 1. Fetch user's active documents + current chunk
  // 2. Call sendEmail / sendWhatsApp based on user preferences
  // 3. Optionally auto-advance progress after delivery (or wait for "done" reply)
  console.log(`[delivery/cron] STUB — would deliver daily chunk to user ${userId}`);
}

module.exports = { sendEmail, sendWhatsApp, deliverDailyChunk };
