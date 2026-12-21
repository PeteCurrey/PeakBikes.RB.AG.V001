import InfoPage from '@/views/InfoPage.jsx'

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <InfoPage pageType={slug} />
}
