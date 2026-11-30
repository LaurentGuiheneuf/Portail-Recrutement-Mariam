import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import DashboardClient from './DashboardClient';

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  // 1. Vérifier que le recruteur est bien connecté
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/admin/login');
  }

  // 2. Charger toutes les candidatures et leurs documents via supabaseAdmin
  const { data: applications } = await supabaseAdmin
    .from('applications')
    .select(`
      id,
      first_name,
      last_name,
      email,
      phone,
      contract_type,
      status,
      created_at,
      documents (
        id,
        doc_type,
        file_path,
        file_name,
        status,
        ai_extracted_data
      )
    `)
    .order('created_at', { ascending: false });

  return <DashboardClient initialApplications={applications || []} userEmail={user.email || ''} />;
}
