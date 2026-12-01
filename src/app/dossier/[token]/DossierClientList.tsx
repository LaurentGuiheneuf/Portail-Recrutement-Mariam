'use client';

import { useState, type ComponentProps } from 'react';
import { PartyPopper } from 'lucide-react';
import { DocRequirement } from '@/lib/constants/requiredDocs';
import DocumentUploader from '@/components/candidate/DocumentUploader';

type DocumentStatus = NonNullable<ComponentProps<typeof DocumentUploader>['initialStatus']>;

interface DossierClientListProps {
  requirements: DocRequirement[];
  accessToken: string;
  existingDocs: { doc_type: string; status: DocumentStatus; file_name: string }[];
  initialComplete: boolean;
}

export default function DossierClientList({
  requirements,
  accessToken,
  existingDocs,
  initialComplete,
}: DossierClientListProps) {
  const [validatedTypes, setValidatedTypes] = useState<Set<string>>(
    new Set(existingDocs.filter((d) => d.status === 'valide').map((d) => d.doc_type))
  );

  const handleDocValidated = (docType: string) => {
    setValidatedTypes((prev) => new Set(prev).add(docType));
  };

  const isAllComplete = initialComplete || validatedTypes.size >= requirements.length;

  return (
    <div className="space-y-4">
      {isAllComplete && (
        <div className="p-6 rounded-2xl bg-emerald-600 text-white shadow-md flex items-start gap-4">
          <PartyPopper className="w-8 h-8 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold">Votre dossier est 100 % complet !</h2>
            <p className="text-emerald-50 text-sm mt-1">
              Toutes vos pièces ont été vérifiées et validées. Le directeur d&apos;agence vient d&apos;être notifié et vous recontactera très rapidement pour planifier un entretien.
            </p>
          </div>
        </div>
      )}

      {requirements.map((req) => {
        const existing = existingDocs.find((d) => d.doc_type === req.type);
        return (
          <DocumentUploader
            key={req.type}
            requirement={req}
            accessToken={accessToken}
            initialStatus={existing?.status}
            initialFileName={existing?.file_name}
            onValidated={() => handleDocValidated(req.type)}
          />
        );
      })}
    </div>
  );
}
