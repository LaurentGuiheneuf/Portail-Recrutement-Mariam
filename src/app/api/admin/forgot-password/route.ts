import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { Resend } from 'resend';
import { isValidOrigin } from '@/lib/security/verifyOrigin';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  if (!isValidOrigin(request)) {
    return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 });
  }

  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: 'Veuillez saisir votre adresse e-mail.' }, { status: 400 });
    }

    // 1. Vérifier que l'utilisateur est bien un recruteur enregistré
    const { data: recruiter } = await supabaseAdmin
      .from('recruiters')
      .select('id, full_name')
      .eq('email', email)
      .single();

    if (recruiter) {
      // 2. Générer un lien officiel de réinitialisation Supabase
      const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
        type: 'recovery',
        email,
        options: {
          redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/admin/reset-password`,
        },
      });

      if (!linkError && linkData?.properties?.action_link && process.env.RESEND_API_KEY) {
        // 3. Envoyer le lien via Resend
        await resend.emails.send({
          from: 'Portail Recrutement <onboarding@resend.dev>',
          to: email,
          subject: 'Réinitialisation de votre mot de passe — Back-Office',
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
              <h2>Bonjour ${recruiter.full_name},</h2>
              <p>Vous avez demandé la réinitialisation de votre mot de passe pour accéder à l'espace recruteur.</p>
              <p style="margin: 24px 0;">
                <a href="${linkData.properties.action_link}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                  Choisir un nouveau mot de passe
                </a>
              </p>
              <p style="font-size: 12px; color: #64748b;">Ce lien est à usage unique. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p>
            </div>
          `,
        });
      }
    }

    // Toujours renvoyer un succès générique (empêche l'énumération d'e-mails)
    return NextResponse.json({
      success: true,
      message: 'Si cette adresse correspond à un compte recruteur, un e-mail de réinitialisation vient d’être envoyé.',
    });
  } catch (err) {
    console.error('Erreur forgot-password:', err);
    return NextResponse.json({ error: 'Erreur lors de la demande.' }, { status: 500 });
  }
}
