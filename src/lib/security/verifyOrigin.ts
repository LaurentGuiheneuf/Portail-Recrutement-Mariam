export function isValidOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  // En production, toute requête POST doit provenir exactement de votre domaine
  if (!origin || !appUrl) return false;
  return origin === new URL(appUrl).origin;
}
