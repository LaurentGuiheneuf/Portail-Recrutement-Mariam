import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendCandidateMagicLink } from '@/lib/email/notifications';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { first_name, last_name, email, phone, contract_type, rgpd_consent } = body;

    if (!first_name || !last_name || !email || !phone || !contract_type || !rgpd_consent) {
      return NextResponse.json(
        { error: 'Tous les champs obligatoires et le consentement RGPD sont requis.' },
        { status: 400 }
      );
    }

    // 1. Limitation anti-spam : maximum 3 dossiers par adresse e-mail sur les dernières 24h
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await supabaseAdmin
      .from('applications')
      .select('*', { count: 'exact', head: true })
      .eq('email', email)
      .gte('created_at', yesterday);

    if ((count || 0) >= 3) {
      return NextResponse.json(
        { error: 'Vous avez déjà créé plusieurs dossiers récemment. Vérifiez vos e-mails pour reprendre votre candidature.' },
        { status: 429 }
      );
    }

    // 2. Création du dossier candidat dans Supabase
    const { data, error } = await supabaseAdmin
      .from('applications')
      .insert({
        first_name,
        last_name,
        email,
        phone,
        contract_type,
        rgpd_consent,
      })
      .select('id, access_token')
      .single();

    if (error) {
      console.error('Erreur Supabase:', error);
      return NextResponse.json({ error: `Erreur Supabase : ${error.message}` }, { status: 500 });
    }

    // 3. Envoi de l'e-mail avec le lien personnel sécurisé au candidat
    await sendCandidateMagicLink(email, first_name, data.access_token);

    return NextResponse.json({
      success: true,
      access_token: data.access_token,
      redirectUrl: `/dossier/${data.access_token}`,
    });
  } catch (err: unknown) {
    console.error('Erreur serveur:', err);
    return NextResponse.json({ error: 'Erreur interne du serveur.' }, { status: 500 });
  }
}
