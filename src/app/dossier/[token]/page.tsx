import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { REQUIRED_DOCS, ContractType } from '@/lib/constants/requiredDocs';
import DossierClientList from './DossierClientList';

export default async function DossierPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // 1. Récupérer le dossier candidat via le token
  const { data: application, error } = await supabaseAdmin
    .from('applications')
    .select('id, first_name, last_name, contract_type, status')
    .eq('access_token', token)
    .single();

  if (error || !application) {
    notFound();
  }

  // 2. Récupérer les documents déjà validés
  const { data: existingDocs } = await supabaseAdmin
    .from('documents')
    .select('doc_type, status, file_name')
    .eq('application_id', application.id);

  const contractType = application.contract_type as ContractType;
  const requirements = REQUIRED_DOCS[contractType];

  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 mb-3">
            {contractType === 'agent_commercial' ? 'Agent Commercial (RSAC)' : 'Négociateur Salarié'}
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            Bonjour {application.first_name} {application.last_name}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Déposez les {requirements.length} pièces justificatives ci-dessous (formats PDF, JPG ou PNG). Chaque document est vérifié automatiquement.
          </p>
        </div>

        <DossierClientList
          requirements={requirements}
          accessToken={token}
          existingDocs={existingDocs || []}
          initialComplete={application.status === 'complet_ia'}
        />
      </div>
    </main>
  );
}
