import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <div className="card p-8 text-center">
        <div className="text-sm font-bold text-primary">Not found</div>
        <h1 className="mt-1 text-xl font-extrabold">This page doesn't exist</h1>
        <p className="mt-2 text-[15px] text-muted">
          It may have been deleted, or the link is wrong. Head back and find it from the menu.
        </p>
        <Link href="/" className="btn-primary mt-6 w-full">Go home</Link>
      </div>
    </main>
  );
}
