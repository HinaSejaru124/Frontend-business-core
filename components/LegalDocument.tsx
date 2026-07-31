import Container from "@/components/Container";

/**
 * Rendu d'un document juridique publié (CGU, confidentialité, cookies).
 *
 * Le contenu provient des .docx officiels fournis par Yowyob, convertis en blocs structurés dans
 * `content/legal/*.json`. On ne réécrit ni ne résume jamais ces textes : ils engagent la plateforme,
 * ils sont donc restitués intégralement et à l'identique. Les documents sont bilingues (FR / EN dans
 * le même paragraphe), tels que publiés.
 */
export type BlocLegal = { t: "h" | "p" | "li"; n?: number; x: string };

export default function LegalDocument({
  titre,
  sousTitre,
  version,
  blocs,
}: {
  titre: string;
  sousTitre?: string;
  version?: string;
  blocs: BlocLegal[];
}) {
  return (
    <Container className="py-12 md:py-16">
      <div className="mx-auto min-w-0 max-w-3xl">
        <header className="border-b border-line pb-6">
          <div className="text-[12px] font-semibold uppercase tracking-wider text-brand">
            Document juridique
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink">{titre}</h1>
          {sousTitre && <p className="mt-2 text-sm leading-relaxed text-muted">{sousTitre}</p>}
          {version && <p className="mt-3 font-mono text-[12px] text-muted">{version}</p>}
        </header>

        <article className="mt-8">
          {blocs.map((b, i) => {
            if (b.t === "h") {
              return b.n === 3 ? (
                <h3 key={i} className="mt-8 font-display text-[15px] font-bold text-ink">
                  {b.x}
                </h3>
              ) : (
                <h2 key={i} className="mt-10 font-display text-lg font-bold text-ink">
                  {b.x}
                </h2>
              );
            }
            if (b.t === "li") {
              return (
                <p key={i} className="mt-2 flex gap-2.5 text-[14px] leading-relaxed text-body">
                  <span className="mt-2 h-1 w-1 flex-none rounded-full bg-brand" aria-hidden />
                  <span>{b.x}</span>
                </p>
              );
            }
            return (
              <p key={i} className="mt-3 text-[14px] leading-relaxed text-body">
                {b.x}
              </p>
            );
          })}
        </article>

        <footer className="mt-12 border-t border-line pt-6 text-[13px] leading-relaxed text-muted">
          Questions sur ce document :{" "}
          <a href="mailto:legal@yowyob.com" className="text-brand hover:underline">
            legal@yowyob.com
          </a>{" "}
          (contractuel) ·{" "}
          <a href="mailto:privacy@yowyob.com" className="text-brand hover:underline">
            privacy@yowyob.com
          </a>{" "}
          (choix et droits) ·{" "}
          <a href="mailto:support@yowyob.com" className="text-brand hover:underline">
            support@yowyob.com
          </a>{" "}
          (technique)
        </footer>
      </div>
    </Container>
  );
}
