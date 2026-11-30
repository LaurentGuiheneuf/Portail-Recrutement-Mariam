'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { REQUIRED_DOCS, ContractType } from '@/lib/constants/requiredDocs';
import { LogOut, Eye, CheckCircle2, Clock, User, Phone, Mail, Trash2 } from 'lucide-react';

interface DocItem {
  id: string;
  doc_type: string;
  file_path: string;
  file_name: string;
  status: string;
  ai_extracted_data: Record<string, string> | null;
}

interface AppItem {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  contract_type: ContractType;
  status: string;
  documents: DocItem[];
}

export default function DashboardClient({
  initialApplications,
  userEmail,
}: {
  initialApplications: AppItem[];
  userEmail: string;
}) {
  const router = useRouter();
  const [apps, setApps] = useState(initialApplications);
  const [selected, setSelected] = useState<AppItem | null>(initialApplications.at(0) ?? null);
  const [loadingDoc, setLoadingDoc] = useState<string | null>(null);

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  const handleViewDoc = async (filePath: string) => {
    setLoadingDoc(filePath);
    const newWindow = window.open('', '_blank');
    try {
      const res = await fetch('/api/admin/doc-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath }),
      });
      const data = await res.json();
      if (res.ok && data.signedUrl && newWindow) {
        newWindow.location.href = data.signedUrl;
      } else {
        if (newWindow) newWindow.close();
        alert(data.error || "Erreur d'ouverture");
      }
    } finally {
      setLoadingDoc(null);
    }
  };

  const handleStatusChange = async (appId: string, status: string) => {
    const res = await fetch('/api/admin/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appId, status }),
    });
    if (res.ok) {
      setApps((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      if (selected?.id === appId) setSelected({ ...selected, status });
    }
  };

  const handleDeleteApp = async (appId: string, fullName: string) => {
    if (!confirm(`Supprimer définitivement le dossier de ${fullName} et tous ses documents ?`)) return;
    const res = await fetch('/api/admin/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appId }),
    });
    if (res.ok) {
      const remaining = apps.filter((a) => a.id !== appId);
      setApps(remaining);
      setSelected(remaining.at(0) ?? null);
    } else {
      alert('Erreur lors de la suppression.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">Back-Office Recrutement</h1>
          <p className="text-xs text-slate-400">{userEmail}</p>
        </div>
        <button onClick={handleLogout} className="inline-flex items-center gap-2 text-sm bg-slate-800 px-3.5 py-2 rounded-lg">
          <LogOut className="w-4 h-4" /> Déconnexion
        </button>
      </header>

      <main className="max-w-6xl mx-auto py-8 px-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b bg-slate-50 font-semibold">Candidatures ({apps.length})</div>
          <div className="divide-y">
            {apps.map((app) => (
              <button
                key={app.id}
                onClick={() => setSelected(app)}
                className={`w-full text-left p-4 hover:bg-slate-50 ${selected?.id === app.id ? 'bg-blue-50 border-l-4 border-blue-600' : ''}`}
              >
                <div className="font-semibold text-slate-900">{app.first_name} {app.last_name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{app.contract_type} • Statut : {app.status}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          {selected ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-600" /> {selected.first_name} {selected.last_name}
                  </h2>
                  <div className="flex gap-4 mt-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1"><Mail className="w-4 h-4" /> {selected.email}</span>
                    <span className="inline-flex items-center gap-1"><Phone className="w-4 h-4" /> {selected.phone}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={selected.status}
                    onChange={(e) => handleStatusChange(selected.id, e.target.value)}
                    className="px-3 py-2 rounded-lg border text-sm font-medium bg-white"
                  >
                    <option value="en_cours">Dossier en cours</option>
                    <option value="complet_ia">Complet (Validé IA)</option>
                    <option value="entretien">Entretien planifié</option>
                    <option value="recrute">Recruté</option>
                    <option value="refuse">Refusé (Purge RGPD)</option>
                  </select>
                  <button
                    onClick={() => handleDeleteApp(selected.id, `${selected.first_name} ${selected.last_name}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-sm font-medium"
                  >
                    <Trash2 className="w-4 h-4" /> Supprimer
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {REQUIRED_DOCS[selected.contract_type].map((req) => {
                  const doc = selected.documents.find((d) => d.doc_type === req.type);
                  return (
                    <div key={req.type} className="p-4 rounded-xl border flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 font-medium">
                          {doc?.status === 'valide' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Clock className="w-5 h-5 text-amber-500" />}
                          <span>{req.label}</span>
                        </div>
                        {doc && (
                          <p className="pl-7 text-xs text-slate-500 mt-1">
                            {doc.file_name} {doc.ai_extracted_data ? `— IA : ${JSON.stringify(doc.ai_extracted_data)}` : ''}
                          </p>
                        )}
                      </div>
                      {doc && (
                        <button
                          onClick={() => handleViewDoc(doc.file_path)}
                          disabled={loadingDoc === doc.file_path}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
                        >
                          <Eye className="w-4 h-4" />
                          {loadingDoc === doc.file_path ? '...' : 'Voir (60s)'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border p-12 text-center text-slate-500">Aucun dossier sélectionné.</div>
          )}
        </div>
      </main>
    </div>
  );
}
