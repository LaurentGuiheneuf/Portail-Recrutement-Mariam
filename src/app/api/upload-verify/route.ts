import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { verifyDocumentWithAI } from '@/lib/ai/verifyDocument';
import { REQUIRED_DOCS, ContractType, DocType } from '@/lib/constants/requiredDocs';
import { notifyRecruiterComplete } from '@/lib/email/notifications';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const accessToken = formData.get('access_token') as string | null;
    const docType = formData.get('doc_type') as DocType | null;

    if (!file || !accessToken || !docType) {
      return NextResponse.json({ error: 'Fichier ou paramètres manquants.' }, { status: 400 });
    }
    const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Format de fichier non autorisé (PDF, JPG, PNG ou WebP uniquement).' },
        { status: 400 }
      );
    }

    // 1. Vérifier que le dossier candidat existe via le token
      const { data: application, error: appError } = await supabaseAdmin
        .from('applications')
        .select('id, first_name, last_name, contract_type, ai_attempts')
        .eq('access_token', accessToken)
        .single();


    if (appError || !application) {
      return NextResponse.json({ error: 'Dossier introuvable ou lien invalide.' }, { status: 404 });
    }

    if ((application.ai_attempts || 0) >= 20) {
      return NextResponse.json(
        { error: 'Nombre maximum de tentatives atteint pour ce dossier. Contactez l’agence.' },
        { status: 429 }
      );
    }

    await supabaseAdmin
      .from('applications')
      .update({ ai_attempts: (application.ai_attempts || 0) + 1 })
      .eq('id', application.id);

    // 2. Récupérer la règle métier correspondante
    const contractType = application.contract_type as ContractType;
    const requirement = REQUIRED_DOCS[contractType].find((d) => d.type === docType);

    if (!requirement) {
      return NextResponse.json({ error: 'Type de document non attendu pour ce contrat.' }, { status: 400 });
    }

    // 3. Convertir le fichier en Buffer et lancer l'analyse Gemini
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const candidateFullName = `${application.first_name} ${application.last_name}`;

    const aiResult = await verifyDocumentWithAI(buffer, file.type, requirement, candidateFullName);

    // 4. Si l'IA rejette le document, on renvoie immédiatement l'explication sans stocker le fichier
    if (!aiResult.is_valid) {
      return NextResponse.json({
        valid: false,
        reason: aiResult.rejection_reason || "Le document n'a pas pu être validé. Veuillez vérifier sa lisibilité.",
      });
    }

    // 5. Si valide : Uploader dans le bucket privé Supabase
    const fileExt = file.name.split('.').pop();
    const filePath = `${application.id}/${docType}_${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from('candidate-documents')
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      console.error('Erreur Storage:', uploadError);
      return NextResponse.json({ error: "Erreur lors de la sauvegarde sécurisée du fichier." }, { status: 500 });
    }

    // 6. Enregistrer la validation dans la table 'documents'
    const { error: dbError } = await supabaseAdmin
      .from('documents')
      .upsert(
        {
          application_id: application.id,
          doc_type: docType,
          file_path: filePath,
          file_name: file.name,
          status: 'valide',
          ai_feedback: null,
          ai_extracted_data: aiResult.extracted_data,
          uploaded_at: new Date().toISOString(),
        },
        { onConflict: 'application_id,doc_type' }
      );

    if (dbError) {
      console.error('Erreur DB documents:', dbError);
      return NextResponse.json({ error: 'Erreur lors de la mise à jour du dossier.' }, { status: 500 });
    }

    // 7. Vérifier si TOUS les documents requis sont désormais validés
    const { data: validatedDocs } = await supabaseAdmin
      .from('documents')
      .select('doc_type')
      .eq('application_id', application.id)
      .eq('status', 'valide');

    const requiredCount = REQUIRED_DOCS[contractType].length;
    const isComplete = (validatedDocs?.length || 0) >= requiredCount;

    if (isComplete) {
      await supabaseAdmin
        .from('applications')
        .update({ status: 'complet_ia', updated_at: new Date().toISOString() })
        .eq('id', application.id);

      // Envoi de l'alerte au directeur d'agence
      await notifyRecruiterComplete(candidateFullName, contractType);
    }

    return NextResponse.json({
      valid: true,
      isComplete,
      extracted_data: aiResult.extracted_data,
    });
  } catch (err: unknown) {
    console.error('Erreur upload-verify:', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Erreur technique IA : ${message}` },
      { status: 500 }
    );
  }
}
