import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(request: Request) {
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
