import { Logo } from "@/components/layout/Logo";
import { marketingSiteHref } from "@/lib/marketing/site-url";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const marketingHome = marketingSiteHref("/");

  return (
    <div className="ras-auth-shell">
      <header className="ras-auth-header">
        <Logo href={marketingHome} />
      </header>
      <main className="ras-auth-main">
        <div className="w-full max-w-md">{children}</div>
      </main>
      <footer className="ras-auth-footer">
        <a href={marketingHome}>← Back to home</a>
      </footer>
    </div>
  );
}
