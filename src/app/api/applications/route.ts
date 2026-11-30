import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendCandidateMagicLink } from '@/lib/email/notifications'; // <-- 1. AJOUTEZ L'IMPORT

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

    // 2. ENVOI DE L'EMAIL AU CANDIDAT
    await sendCandidateMagicLink(email, first_name, data.access_token);

    return NextResponse.json({
      success: true,
      access_token: data.access_token,
      redirectUrl: `/dossier/${data.access_token}`,
    });
  } catch (err) {
    console.error('Erreur serveur:', err);
    return NextResponse.json({ error: 'Erreur interne du serveur.' }, { status: 500 });
  }
}
