import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-4 py-10 text-center sm:px-6">
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-2xl font-extrabold text-white"
        >
          M
        </div>
        <span className="text-3xl font-extrabold">Medja</span>
      </div>
      <h1 className="text-3xl font-extrabold leading-tight">
        Run your cleaning company from your phone
      </h1>
      <p className="text-base text-muted">
        Scheduling, staff, quotes, naira invoices and Paystack payments, built
        for Nigerian cleaning companies.
      </p>
      <Link href="/login" className="btn-primary w-full rounded-full">
        Get started
      </Link>
    </main>
  );
}
