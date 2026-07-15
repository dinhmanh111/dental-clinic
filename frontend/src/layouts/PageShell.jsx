import Sidebar from '../components/layout/Sidebar'
import TopNavbar from '../components/layout/TopNavbar'

const PageShell = ({ children }) => (
  <div className="min-h-screen pb-20 lg:pb-0">
    <Sidebar />
    <TopNavbar />
    <main className="mx-auto max-w-max-content-width animate-fade-in p-4 sm:p-page-padding lg:ml-sidebar-width">{children}</main>
  </div>
)

export default PageShell
