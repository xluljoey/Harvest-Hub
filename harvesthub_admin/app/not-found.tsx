import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4">
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-100">
        <span className="text-4xl">🌾</span>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Page Not Found</h1>
      <p className="text-gray-500">
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link href="/dashboard" className="btn-primary mt-4">
        Back to Dashboard
      </Link>
    </div>
  );
}
