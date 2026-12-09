import { Reveal } from "@/components/motion/reveal";
import type { BlockData } from "@/lib/cms/schemas";
import { Eyebrow, Section, SectionHeader } from "./shared";

export function RichText({
  id,
  data,
}: {
  id: string;
  data: BlockData<"rich_text">;
}) {
  if (id === "mission") {
    return (
      <Section
        id={id}
        className="bg-orange-wash"
        inner="flex flex-col gap-4 lg:gap-6"
      >
        <Reveal className="flex max-w-3xl flex-col gap-4 lg:gap-6">
          <Eyebrow>{data.eyebrow}</Eyebrow>
          {/* Jakarta, not Lora: this is the company speaking, and Lora is kept for quoted people */}
          <h2 className="text-2xl leading-[1.3] font-bold text-balance text-primary lg:text-4xl lg:leading-[1.2] lg:tracking-[-0.5px]">
            {data.title}
          </h2>
          {data.paragraphs.map((p, idx) => (
            <p key={`${idx}-${p}`} className="text-secondary lg:text-lg">
              {p}
            </p>
          ))}
        </Reveal>
      </Section>
    );
  }
  return (
    <Section id={id} inner="flex flex-col gap-4 lg:gap-6">
      <SectionHeader eyebrow={data.eyebrow} title={data.title} />
      <Reveal className="flex max-w-2xl flex-col gap-4">
        {data.paragraphs.map((p, idx) => (
          <p key={`${idx}-${p}`} className="text-secondary lg:text-lg">
            {p}
          </p>
        ))}
      </Reveal>
    </Section>
  );
}
