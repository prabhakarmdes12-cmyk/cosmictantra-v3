import { redirect } from 'next/navigation';

export default async function LegacyGranthReaderRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ book?: string }>;
}) {
  const sp = await searchParams;
  const book = sp?.book ? encodeURIComponent(sp.book) : '';
  if (book) {
    redirect(`/granth/${book}/read`);
  }
  redirect('/granth');
}
