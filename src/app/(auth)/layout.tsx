import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-10 sm:justify-center sm:py-16">
      <header className="mb-8">
        <Logo />
      </header>
      <main className="w-full max-w-md rounded-xl border border-line bg-surface p-5 sm:p-8">{children}</main>
    </div>
  );
}
