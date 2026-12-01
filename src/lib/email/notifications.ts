import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

// Fonction d'échappement anti-injection HTML / XSS
function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function sendCandidateMagicLink(email: string, firstName: string, token: string) {
  if (!process.env.RESEND_API_KEY) return;

  const safeFirstName = escapeHtml(firstName);
  const link = `${process.env.NEXT_PUBLIC_APP_URL}/dossier/${encodeURIComponent(token)}`;

  try {
    await resend.emails.send({
      from: 'Recrutement Agence <onboarding@resend.dev>',
      to: email,
      subject: 'Votre espace candidat — Dépôt des pièces justificatives',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
          <h2>Bonjour ${safeFirstName},</h2>
          <p>Votre dossier de candidature a bien été créé.</p>
          <p>Vous pouvez déposer ou compléter vos pièces justificatives à tout moment via votre lien personnel sécurisé :</p>
          <p style="margin: 24px 0;">
            <a href="${link}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              Accéder à mon dossier
            </a>
          </p>
          <p style="font-size: 12px; color: #64748b;">Conservez cet e-mail précieusement pour reprendre votre candidature si besoin.</p>
        </div>
      `,
    });
  } catch (error) {
    console.error('Erreur envoi email candidat:', error);
  }
}

export async function notifyRecruiterComplete(candidateName: string, contractType: string) {
  if (!process.env.RESEND_API_KEY || !process.env.RECRUITER_NOTIFICATION_EMAIL) return;

  const safeCandidateName = escapeHtml(candidateName);
  const dashboardLink = `${process.env.NEXT_PUBLIC_APP_URL}/admin/dashboard`;
  const roleLabel = contractType === 'agent_commercial' ? 'Agent Commercial (RSAC)' : 'Négociateur Salarié';

  try {
    await resend.emails.send({
      from: 'Portail Recrutement <onboarding@resend.dev>',
      to: process.env.RECRUITER_NOTIFICATION_EMAIL,
      subject: `✅ Dossier complet (Validé par IA) : ${safeCandidateName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
          <h2>Nouveau dossier prêt pour entretien</h2>
          <p>Le candidat <strong>${safeCandidateName}</strong> (${roleLabel}) vient de déposer l'ensemble de ses pièces justificatives.</p>
          <p>Toutes les pièces ont été vérifiées et validées par l'Intelligence Artificielle.</p>
          <p style="margin: 24px 0;">
            <a href="${dashboardLink}" style="background-color: #0f172a; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              Consulter le dossier dans le Back-Office
            </a>
          </p>
        </div>
      `,
    });
  } catch (error) {
    console.error('Erreur envoi email recruteur:', error);
  }
}