import { Sidebar } from './Sidebar';
export function AppShell({ children, contentClassName }) {
  return (
    <div className="min-h-screen bg-[#f7f8f2]">
      <Sidebar />
      <main className="flex min-w-0 flex-col lg:ml-[244px]">
        <div className={contentClassName || 'flex-1'}>{children}</div>
      </main>
    </div>
  );
}
