import DashboardNav from '@/components/DashboardNav'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DashboardNav />
      <div className="max-w-6xl mx-auto px-4 py-8">{children}</div>
    </>
  )
}
