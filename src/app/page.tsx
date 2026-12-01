'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Briefcase, UserCheck, ArrowRight, ShieldCheck } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    contract_type: 'agent_commercial',
    rgpd_consent: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Une erreur est survenue.');
      }

      router.push(data.redirectUrl);
    
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
      setLoading(false);
    }


  };

  return (
    <main className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl mx-auto">
        {/* En-tête */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-xl text-white mb-4 shadow-sm">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Rejoignez notre agence</h1>
          <p className="mt-2 text-slate-600">
            Constituez votre dossier de candidature en ligne. Notre assistant vérifie vos pièces instantanément.
          </p>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Choix du statut (Loi Hoguet) */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-3">
              Quel statut recherchez-vous ?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, contract_type: 'agent_commercial' })}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  formData.contract_type === 'agent_commercial'
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Briefcase className={`w-5 h-5 mb-2 ${formData.contract_type === 'agent_commercial' ? 'text-blue-600' : 'text-slate-500'}`} />
                <div className="font-semibold text-slate-900 text-sm">Agent Commercial</div>
                <div className="text-xs text-slate-500 mt-0.5">Indépendant (Statut RSAC)</div>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, contract_type: 'salarie' })}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  formData.contract_type === 'salarie'
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <UserCheck className={`w-5 h-5 mb-2 ${formData.contract_type === 'salarie' ? 'text-blue-600' : 'text-slate-500'}`} />
                <div className="font-semibold text-slate-900 text-sm">Négociateur Salarié</div>
                <div className="text-xs text-slate-500 mt-0.5">CDI / VRP en agence</div>
              </button>
            </div>
          </div>

          {/* Coordonnées */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Prénom *</label>
              <input
                type="text"
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                placeholder="Jean"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nom *</label>
              <input
                type="text"
                required
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                placeholder="Dupont"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                placeholder="jean.dupont@email.fr"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Téléphone *</label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                placeholder="06 12 34 56 78"
              />
            </div>
          </div>

          {/* Consentement RGPD */}
          <div className="flex items-start gap-3 pt-2">
            <input
              id="rgpd"
              type="checkbox"
              required
              checked={formData.rgpd_consent}
              onChange={(e) => setFormData({ ...formData, rgpd_consent: e.target.checked })}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <label htmlFor="rgpd" className="text-xs text-slate-600 leading-relaxed">
              J&apos;accepte que mes données et documents soient traités dans le cadre de ma candidature. Conformément au RGPD, mes pièces justificatives seront automatiquement supprimées sous 90 jours si ma candidature n&apos;est pas retenue.
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-xl transition-colors disabled:opacity-50"
          >
            {loading ? 'Création de votre espace...' : 'Accéder au dépôt des pièces'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400 pt-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Transfert chiffré &amp; stockage sécurisé en Europe</span>
          </div>
        </form>
      </div>
    </main>
  );
}
