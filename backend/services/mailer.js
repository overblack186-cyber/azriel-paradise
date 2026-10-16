/**
 * services/mailer.js
 * ----------------------------------------------------------------------------
 * Envoi d'e-mails (reinitialisation du mot de passe). Actif uniquement si
 * SMTP_HOST est configure. Sans SMTP, aucun e-mail n'est envoye et le lien
 * n'est JAMAIS ecrit dans les journaux : la reinitialisation passe alors par
 * l'administrateur (bouton "Générer un lien de réinitialisation").
 * ----------------------------------------------------------------------------
 */

let transporter = null;

function isConfigured() {
  return !!process.env.SMTP_HOST;
}

function getTransporter() {
  if (!transporter) {
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    });
  }
  return transporter;
}

async function sendPasswordReset(to, resetUrl) {
  if (!isConfigured()) return false;
  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || 'Azriel Paradise <no-reply@azriel-paradise.local>',
    to,
    subject: 'Réinitialisation de votre mot de passe – Azriel Paradise',
    text: `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n${resetUrl}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.\n\nAzriel Paradise`
  });
  return true;
}

module.exports = { isConfigured, sendPasswordReset };
