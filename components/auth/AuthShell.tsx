import { Logo } from "@/components/ui/Logo";

/** Shared frame for the sign-in and register pages, so both match the site's card style. */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-16 bg-beige">
      <div className="mb-8">
        <Logo scrolled />
      </div>
      <div className="card hover:transform-none p-8 w-full max-w-md">
        <h1 className="font-playfair font-bold text-3xl text-dark-green mb-2 text-center">{title}</h1>
        <p className="text-center text-dark-green/60 font-inter mb-8">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}

export function FormMessage({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "bg-rosy-brown/10 text-dark-green border border-rosy-brown/40 p-3 rounded-xl mb-6 text-sm text-center font-inter"
          : "bg-moss-green/10 text-dark-green border border-moss-green/40 p-3 rounded-xl mb-6 text-sm text-center font-inter"
      }
    >
      {children}
    </div>
  );
}
