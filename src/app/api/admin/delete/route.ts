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

  const { appId } = await request.json();

  const { data: docs } = await supabaseAdmin
    .from('documents')
    .select('file_path')
    .eq('application_id', appId);

  if (docs && docs.length > 0) {
    const filePaths = docs.map((d) => d.file_path);
    await supabaseAdmin.storage.from('candidate-documents').remove(filePaths);
  }

  const { error } = await supabaseAdmin
    .from('applications')
    .delete()
    .eq('id', appId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
