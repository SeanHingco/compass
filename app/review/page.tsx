import Link from "next/link";
import { getDueCards } from "@/lib/srs";
import { getCurriculum } from "@/lib/curriculum";
import { ReviewFlow } from "@/components/ReviewFlow";

export const dynamic = "force-dynamic";

export default function ReviewPage() {
  const due = getDueCards();
  const labels = Object.fromEntries(
    getCurriculum().concepts.map((c) => [c.tag, c.label])
  );

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/" className="text-sm text-neutral-500 hover:underline">
        ← All modules
      </Link>
      <h1 className="mt-3 text-xl font-bold">Review queue</h1>
      <p className="text-sm text-neutral-500 mt-1">
        Concepts resurface here on an SM-2 schedule after you complete the
        exercises that introduce them. Answer from memory — the grade sets the
        next review date.
      </p>

      {due.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-500">
          Nothing due today. Complete exercises to seed the queue, or come back
          tomorrow.
        </p>
      ) : (
        <ReviewFlow cards={due} labels={labels} />
      )}
    </main>
  );
}
