import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="text-3xl">We can&apos;t find that page</h1>
      <Link href="/" className="btn btn-primary mt-6">Browse items for sale</Link>
    </div>
  );
}
