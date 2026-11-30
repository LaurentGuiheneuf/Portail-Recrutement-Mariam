export type ContractType = 'salarie' | 'agent_commercial';

export type DocType = 
  | 'cni_passeport' 
  | 'cv' 
  | 'rib' 
  | 'justificatif_domicile' 
  | 'rsac' 
  | 'rcp' 
  | 'diplome';

export interface DocRequirement {
  type: DocType;
  label: string;
  description: string;
  aiInstructions: string; // Consigne spécifique envoyée à Gemini pour ce document
}

export const REQUIRED_DOCS: Record<ContractType, DocRequirement[]> = {
  salarie: [
    {
      type: 'cni_passeport',
      label: "Pièce d'identité (CNI ou Passeport)",
      description: "Recto/verso lisible et en cours de validité.",
      aiInstructions: "Vérifie qu'il s'agit d'une carte nationale d'identité ou d'un passeport français/européen valide (date d'expiration non dépassée par rapport à aujourd'hui)."
    },
    {
      type: 'cv',
      label: "Curriculum Vitae (CV)",
      description: "Votre parcours professionnel à jour (format PDF recommandé).",
      aiInstructions: "Vérifie qu'il s'agit bien d'un CV contenant des expériences professionnelles ou formations."
    },
    {
      type: 'rib',
      label: "Relevé d'Identité Bancaire (RIB)",
      description: "Au nom et prénom du candidat.",
      aiInstructions: "Vérifie qu'il s'agit d'un RIB comportant un IBAN et un BIC lisibles."
    },
    {
      type: 'diplome',
      label: "Justificatif de diplôme (ou attestation d'expérience)",
      description: "Requis pour l'habilitation préfecture (Loi Hoguet).",
      aiInstructions: "Vérifie qu'il s'agit d'un diplôme officiel, relevé de notes ou certificat de travail."
    }
  ],
  agent_commercial: [
    {
      type: 'cni_passeport',
      label: "Pièce d'identité (CNI ou Passeport)",
      description: "Recto/verso lisible et en cours de validité.",
      aiInstructions: "Vérifie qu'il s'agit d'une carte nationale d'identité ou d'un passeport valide (date d'expiration non dépassée)."
    },
    {
      type: 'cv',
      label: "Curriculum Vitae (CV)",
      description: "Votre parcours professionnel à jour.",
      aiInstructions: "Vérifie qu'il s'agit bien d'un CV."
    },
    {
      type: 'rsac',
      label: "Attestation d'immatriculation RSAC",
      description: "Extrait d'inscription au Registre Spécial des Agents Commerciaux.",
      aiInstructions: "Vérifie qu'il s'agit d'une attestation d'inscription au RSAC (Greffe du tribunal de commerce) mentionnant un numéro d'immatriculation."
    },
    {
      type: 'rcp',
      label: "Attestation d'assurance RCP",
      description: "Responsabilité Civile Professionnelle en cours de validité.",
      aiInstructions: "Vérifie qu'il s'agit d'une attestation d'assurance Responsabilité Civile Professionnelle (RCP) non expirée."
    },
    {
      type: 'rib',
      label: "RIB Professionnel",
      description: "Compte dédié à votre activité d'agent commercial.",
      aiInstructions: "Vérifie qu'il s'agit d'un RIB comportant un IBAN et un BIC lisibles."
    }
  ]
};
