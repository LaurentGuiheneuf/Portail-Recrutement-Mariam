'use client';

import { useState } from 'react';
import imageCompression from 'browser-image-compression';
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, FileText, RefreshCw } from 'lucide-react';
import { DocRequirement } from '@/lib/constants/requiredDocs';

interface DocumentUploaderProps {
  requirement: DocRequirement;
  accessToken: string;
  initialStatus?: 'valide' | 'en_attente' | 'rejete';
  initialFileName?: string;
  onValidated: () => void;
}

export default function DocumentUploader({
  requirement,
  accessToken,
  initialStatus,
  initialFileName,
  onValidated,
}: DocumentUploaderProps) {
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'valid' | 'rejected'>(
    initialStatus === 'valide' ? 'valid' : 'idle'
  );
  const [fileName, setFileName] = useState<string | null>(initialFileName || null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setStatus('analyzing');
    setErrorMessage(null);
    setFileName(selectedFile.name);

    try {
      let fileToUpload: File = selectedFile;

      // Compression automatique si c'est une image (pour passer sous 1.5 Mo et respecter la limite Netlify)
      if (selectedFile.type.startsWith('image/')) {
        fileToUpload = await imageCompression(selectedFile, {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
        });
      } else if (selectedFile.size > 5 * 1024 * 1024) {
        throw new Error('Le fichier PDF dépasse 5 Mo. Veuillez le compresser avant envoi.');
      }

      const formData = new FormData();
      formData.append('file', fileToUpload, selectedFile.name);
      formData.append('access_token', accessToken);
      formData.append('doc_type', requirement.type);

      const response = await fetch('/api/upload-verify', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de la vérification.');
      }

      if (result.valid) {
        setStatus('valid');
        onValidated();
      } else {
        setStatus('rejected');
        setErrorMessage(result.reason);
      }

    } catch (err: unknown) {
      setStatus('rejected');
      setErrorMessage(err instanceof Error ? err.message : "Une erreur technique s'est produite.");
    } finally {
    // Réinitialise l'input pour permettre de re-sélectionner le même fichier après correction
      e.target.value = '';
    }
  };

  return (
    <div
      className={`p-5 rounded-xl border-2 transition-all bg-white ${
        status === 'valid'
          ? 'border-emerald-200 bg-emerald-50/30'
          : status === 'rejected'
          ? 'border-red-200 bg-red-50/30'
          : 'border-slate-200'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-900">{requirement.label}</h3>
            {status === 'valid' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" /> Validé par IA
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500">{requirement.description}</p>
        </div>

        {/* Bouton d'action selon l'état */}
        <div className="shrink-0">
          {status === 'analyzing' ? (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-50 text-blue-700 text-sm font-medium">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyse IA en cours...</span>
            </div>
          ) : (
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors bg-slate-900 hover:bg-slate-800 text-white">
              {status === 'valid' ? (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Remplacer</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Déposer le fichier</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      {/* Affichage du nom du fichier validé */}
      {status === 'valid' && fileName && (
        <div className="mt-3 pt-3 border-t border-emerald-200/60 flex items-center gap-2 text-xs text-emerald-700">
          <FileText className="w-4 h-4 shrink-0" />
          <span className="truncate">Fichier accepté : {fileName}</span>
        </div>
      )}

      {/* Affichage de l'alerte IA si refusé */}
      {status === 'rejected' && errorMessage && (
        <div className="mt-3 p-3 rounded-lg bg-red-100/80 border border-red-200 flex items-start gap-2.5 text-sm text-red-800">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Document refusé :</span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
