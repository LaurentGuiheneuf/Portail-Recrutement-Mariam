import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { isValidOrigin } from '@/lib/security/verifyOrigin';

export async function POST(request: Request) {
  if (!isValidOrigin(request)) {
    return NextResponse.json({ error: 'Origine non autorisée (CSRF)' }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

  const { filePath } = await request.json();
  const { data, error } = await supabaseAdmin.storage
    .from('candidate-documents')
    .createSignedUrl(filePath, 60);

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Erreur lien signé' }, { status: 500 });
  }

  return NextResponse.json({ signedUrl: data.signedUrl });
}
