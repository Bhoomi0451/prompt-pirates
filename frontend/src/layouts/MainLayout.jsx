import Navbar from '../components/Navbar';

export default function MainLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#08090e] text-slate-100">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}
