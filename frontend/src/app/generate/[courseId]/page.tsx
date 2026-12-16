import { GenerationProgress } from "@/components/generation/GenerationProgress";

export default async function GeneratePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <main className="mx-auto w-full max-w-[1120px] px-5 pb-24 pt-10 sm:pt-14">
      <GenerationProgress courseId={courseId} />
    </main>
  );
}
