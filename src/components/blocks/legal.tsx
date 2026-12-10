import { getLegal, getSettings } from "@/lib/cms";
import type { LegalPage } from "@/lib/cms/schemas";
import { paragraphs } from "./shared";

export async function LegalDocument({ page }: { page: LegalPage }) {
  const [doc, { contact }] = await Promise.all([getLegal(page), getSettings()]);
  const updated =
    doc.content && doc.updated_at
      ? new Date(doc.updated_at).toLocaleDateString("en-PH", {
          year: "numeric",
          month: "long",
          day: "numeric",
          timeZone: "Asia/Manila",
        })
      : null;
  return (
    <article className="container-page max-w-3xl py-12 lg:py-20">
      <h1 className="text-[36px] leading-[1.1] font-extrabold tracking-[-0.025em] text-primary lg:text-5xl">
        {doc.title}
      </h1>
      {updated && (
        <p className="mt-2 text-sm text-secondary">Last updated {updated}</p>
      )}
      <div className="mt-8 flex flex-col gap-4 text-secondary lg:text-lg">
        {doc.content ? (
          paragraphs(doc.content).map((p, idx) => (
            <p key={`${idx}-${p}`} className="whitespace-pre-line">
              {p}
            </p>
          ))
        ) : (
          // Not written in the admin yet: never a heading over nothing.
          <p>
            This page is being updated.
            {contact.email && (
              <>
                {" "}
                Questions? Email{" "}
                <a
                  href={`mailto:${contact.email}`}
                  className="font-semibold text-orange-dark underline"
                >
                  {contact.email}
                </a>
                .
              </>
            )}
          </p>
        )}
      </div>
    </article>
  );
}
