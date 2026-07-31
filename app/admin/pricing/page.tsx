"use client";

import { useEffect, useState } from "react";
import { adminPricing, adminDefinirTarif, adminDeletePlan, type AdminPricingRow } from "@/lib/api";
import { LoadingBlock } from "@/components/Feedback";
import { Panel, EmptyLine, LoadError, nf } from "@/components/admin-kit";
import { IconCrown, IconCheck, IconPlus, IconShield, IconTrash } from "@/components/icons";
import { cn } from "@/lib/cn";

/**
 * Brouillon éditable d'un forfait. quota -1 = illimité côté API.
 * `limiterApps` / `applicationsMax` : métrique hybride (limite d'applications par forfait) —
 * conservée côté UI ; sa persistance nécessite une colonne backend (chantier connexion à venir).
 */
type Draft = {
  code: string;
  libelle: string;
  prixMensuel: string;
  quotaMensuel: string;
  illimite: boolean;
  devise: string;
  limiterApps: boolean;
  applicationsMax: string;
};

function toDraft(p: AdminPricingRow): Draft {
  return {
    code: p.code,
    libelle: p.libelle ?? "",
    prixMensuel: String(p.prixMensuel),
    quotaMensuel: p.illimite ? "" : String(p.quotaMensuel),
    illimite: p.illimite,
    devise: p.devise || "XAF",
    limiterApps: !p.applicationsIllimite,
    applicationsMax: p.applicationsIllimite ? "" : String(p.applicationsMax),
  };
}

const DRAFT_VIDE: Draft = {
  code: "",
  libelle: "",
  prixMensuel: "0",
  quotaMensuel: "1000",
  illimite: false,
  devise: "XAF",
  limiterApps: false,
  applicationsMax: "",
};

const ACCENTS: Record<string, { ring: string; badge: string; bar: string }> = {
  FREE: { ring: "border-line", badge: "bg-subtle text-body", bar: "bg-muted" },
  PRO: { ring: "border-ok/30", badge: "bg-ok-strong text-white", bar: "bg-ok" },
  ENTERPRISE: { ring: "border-brand/30", badge: "bg-brand text-white", bar: "bg-brand" },
};

export default function AdminPricing() {
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [origine, setOrigine] = useState<Record<string, Draft>>({});
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, { ok: boolean; texte: string } | undefined>>({});
  const [aSupprimer, setASupprimer] = useState<Draft | null>(null);
  const [suppBusy, setSuppBusy] = useState(false);
  const [suppErr, setSuppErr] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState<Draft | null>(null);
  const [creerBusy, setCreerBusy] = useState(false);
  const [creerErr, setCreerErr] = useState<string | null>(null);

  useEffect(() => {
    adminPricing()
      .then((rows) => {
        const ds = rows.map(toDraft);
        setDrafts(ds);
        setOrigine(Object.fromEntries(ds.map((d) => [d.code, { ...d }])));
      })
      .catch(() => setErr(true));
  }, []);

  function patch(code: string, champ: Partial<Draft>) {
    setDrafts((ds) => ds?.map((d) => (d.code === code ? { ...d, ...champ } : d)) ?? null);
    setMsg((m) => ({ ...m, [code]: undefined }));
  }

  function valider(d: Draft): string | null {
    const prix = Number(d.prixMensuel);
    if (!Number.isFinite(prix) || prix < 0) return "Prix invalide.";
    if (prix > 0 && prix < 100) return "Le prix doit être 0 (gratuit) ou ≥ 100 FCFA.";
    if (!d.illimite) {
      const q = Number(d.quotaMensuel);
      if (!Number.isInteger(q) || q <= 0) return "Le quota doit être un entier positif (ou illimité).";
    }
    if (d.limiterApps) {
      const n = Number(d.applicationsMax);
      if (!Number.isInteger(n) || n <= 0) return "Le nombre d'applications doit être un entier positif.";
    }
    if (!d.devise.trim()) return "Devise requise.";
    return null;
  }

  const modifie = (d: Draft) => JSON.stringify(d) !== JSON.stringify(origine[d.code]);

  async function enregistrer(d: Draft) {
    const erreur = valider(d);
    if (erreur) {
      setMsg((m) => ({ ...m, [d.code]: { ok: false, texte: erreur } }));
      return;
    }
    setBusy(d.code);
    try {
      const quota = d.illimite ? -1 : Number(d.quotaMensuel);
      const appsMax = d.limiterApps ? Number(d.applicationsMax) : -1;
      await adminDefinirTarif(d.code, quota, Number(d.prixMensuel), d.devise.trim(), appsMax, d.libelle.trim() || null);
      setOrigine((o) => ({ ...o, [d.code]: { ...d } }));
      setMsg((m) => ({ ...m, [d.code]: { ok: true, texte: "Tarif enregistré." } }));
    } catch {
      setMsg((m) => ({ ...m, [d.code]: { ok: false, texte: "Échec de l'enregistrement." } }));
    } finally {
      setBusy(null);
    }
  }

  function patchNouveau(champ: Partial<Draft>) {
    setNouveau((n) => (n ? { ...n, ...champ } : n));
    setCreerErr(null);
  }

  async function creerForfait() {
    if (!nouveau) return;
    const code = nouveau.code.trim().toUpperCase();
    if (!/^[A-Z0-9_]{2,32}$/.test(code)) {
      setCreerErr("Code invalide : 2 à 32 caractères, lettres/chiffres/underscore uniquement.");
      return;
    }
    if (drafts?.some((d) => d.code === code)) {
      setCreerErr("Un forfait avec ce code existe déjà.");
      return;
    }
    const err = valider({ ...nouveau, code });
    if (err) {
      setCreerErr(err);
      return;
    }
    setCreerBusy(true);
    setCreerErr(null);
    try {
      const quota = nouveau.illimite ? -1 : Number(nouveau.quotaMensuel);
      const appsMax = nouveau.limiterApps ? Number(nouveau.applicationsMax) : -1;
      await adminDefinirTarif(code, quota, Number(nouveau.prixMensuel), nouveau.devise.trim(), appsMax, nouveau.libelle.trim() || null);
      const cree: Draft = { ...nouveau, code };
      setDrafts((ds) => [...(ds ?? []), cree]);
      setOrigine((o) => ({ ...o, [code]: { ...cree } }));
      setNouveau(null);
    } catch (e) {
      setCreerErr(e instanceof Error ? e.message : "Création impossible.");
    } finally {
      setCreerBusy(false);
    }
  }

  async function confirmerSuppression() {
    if (!aSupprimer) return;
    setSuppBusy(true);
    setSuppErr(null);
    try {
      await adminDeletePlan(aSupprimer.code);
      const code = aSupprimer.code;
      setDrafts((ds) => ds?.filter((d) => d.code !== code) ?? null);
      setOrigine((o) => {
        const n = { ...o };
        delete n[code];
        return n;
      });
      setASupprimer(null);
    } catch (e) {
      setSuppErr(e instanceof Error ? e.message : "Suppression impossible.");
    } finally {
      setSuppBusy(false);
    }
  }

  if (err) return <LoadError>Impossible de charger la tarification.</LoadError>;
  if (!drafts)
    return (
      <div className="rounded-xl border border-line bg-white p-6">
        <LoadingBlock lines={4} />
      </div>
    );

  return (
    <div className="mx-auto max-w-[1200px] space-y-5">
      {/* Bandeau d'intro */}
      <div className="flex items-start gap-3 rounded-xl border border-brand/15 bg-tint px-5 py-4">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-brand text-white shadow-sm [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:stroke-[2]">
          <IconCrown />
        </span>
        <div>
          <h1 className="text-[15px] font-semibold text-ink">Grille tarifaire de la plateforme</h1>
          <p className="mt-0.5 text-[12.5px] text-muted">
            Prix, quota, devise et limite d&apos;applications sont <b>persistés</b> et s&apos;appliquent immédiatement —
            aux nouveaux calculs de facturation, au montant débité au paiement et à la création d&apos;applications.
            Prix en FCFA : 0 (gratuit) ou ≥ 100.
          </p>
        </div>
      </div>

      {/* Cartes de forfaits éditables */}
      <div className="grid gap-5 lg:grid-cols-3">
        {drafts.map((d) => {
          const acc = ACCENTS[d.code] ?? ACCENTS.FREE;
          const info = msg[d.code];
          const dirty = modifie(d);
          return (
            <section key={d.code} className={cn("flex flex-col rounded-xl border bg-white shadow-card", acc.ring)}>
              <header className="flex items-center justify-between gap-2 border-b border-line px-5 py-3.5">
                <div className="min-w-0">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-wide", acc.badge)}>{d.code}</span>
                  {d.libelle.trim() && <div className="mt-1 truncate text-[13px] font-semibold text-ink">{d.libelle.trim()}</div>}
                </div>
                <div className="flex items-center gap-2">
                  {dirty && <span className="text-[11px] font-medium text-[#B45309]">● non enregistré</span>}
                  <button
                    onClick={() => { setSuppErr(null); setASupprimer(d); }}
                    title="Supprimer ce forfait"
                    className="grid h-7 w-7 place-items-center rounded-lg text-danger transition-colors hover:bg-danger/10 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-2"
                  >
                    <IconTrash />
                  </button>
                </div>
              </header>

              <div className="flex-1 space-y-4 p-5">
                <Champ label="Nom du forfait (affiché au développeur)">
                  <input
                    value={d.libelle}
                    placeholder={`ex. ${d.code === "PRO" ? "Professionnel" : d.code === "ENTERPRISE" ? "Entreprise" : "Gratuit"}`}
                    onChange={(e) => patch(d.code, { libelle: e.target.value })}
                    className="h-9 w-full rounded-lg border border-line px-3 text-[14px] text-ink outline-none focus:border-brand"
                  />
                </Champ>

                <Champ label="Prix mensuel">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      value={d.prixMensuel}
                      onChange={(e) => patch(d.code, { prixMensuel: e.target.value })}
                      className="h-9 w-full rounded-lg border border-line px-3 text-[14px] tabular-nums text-ink outline-none focus:border-brand"
                    />
                    <input
                      value={d.devise}
                      onChange={(e) => patch(d.code, { devise: e.target.value.toUpperCase() })}
                      className="h-9 w-20 rounded-lg border border-line px-3 text-center text-[13px] font-medium text-muted outline-none focus:border-brand"
                    />
                  </div>
                </Champ>

                <Champ label="Quota mensuel (requêtes)">
                  <input
                    type="number"
                    min={1}
                    disabled={d.illimite}
                    value={d.illimite ? "" : d.quotaMensuel}
                    placeholder={d.illimite ? "Illimité" : ""}
                    onChange={(e) => patch(d.code, { quotaMensuel: e.target.value })}
                    className="h-9 w-full rounded-lg border border-line px-3 text-[14px] tabular-nums text-ink outline-none focus:border-brand disabled:bg-subtle disabled:text-muted"
                  />
                  <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12.5px] text-body">
                    <input type="checkbox" checked={d.illimite} onChange={(e) => patch(d.code, { illimite: e.target.checked })} className="h-4 w-4 accent-brand" />
                    Quota illimité
                  </label>
                </Champ>

                {/* Métrique hybride : limite d'applications */}
                <div className="rounded-lg border border-line bg-subtle/40 p-3">
                  <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-body">
                    <input type="checkbox" checked={d.limiterApps} onChange={(e) => patch(d.code, { limiterApps: e.target.checked })} className="h-4 w-4 accent-ok-strong" />
                    Fixer le nombre d&apos;applications
                  </label>
                  {d.limiterApps && (
                    <div className="mt-2.5">
                      <input
                        type="number"
                        min={1}
                        value={d.applicationsMax}
                        placeholder="ex. 5 applications autorisées"
                        onChange={(e) => patch(d.code, { applicationsMax: e.target.value })}
                        className="h-9 w-full rounded-lg border border-line px-3 text-[14px] tabular-nums text-ink outline-none focus:border-ok-strong"
                      />
                      <p className="mt-1.5 text-[11.5px] text-muted">Le développeur ne pourra pas dépasser ce nombre d&apos;applications sur ce forfait.</p>
                    </div>
                  )}
                </div>

                {info && (
                  <div className={cn("flex items-start gap-2 rounded-lg px-3 py-2 text-[12.5px]", info.ok ? "bg-ok-tint text-ok-strong" : "bg-danger/5 text-danger")}>
                    <span className="mt-0.5 flex-none [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-2">{info.ok ? <IconCheck /> : <IconShield />}</span>
                    {info.texte}
                  </div>
                )}
              </div>

              <div className="border-t border-line p-4">
                <button
                  onClick={() => enregistrer(d)}
                  disabled={busy === d.code || !dirty}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-ok-strong py-2.5 text-[13px] font-semibold text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-2"
                >
                  <IconCheck />
                  {busy === d.code ? "Enregistrement…" : "Enregistrer"}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Ajouter un forfait */}
      <button
        onClick={() => { setCreerErr(null); setNouveau({ ...DRAFT_VIDE }); }}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand/40 bg-tint py-4 text-[13px] font-semibold text-brand transition-colors hover:bg-brand/10 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-2"
      >
        <IconPlus /> Ajouter un forfait
      </button>

      {/* Aperçu côté développeur */}
      <Panel title="Aperçu — tel que le développeur le verra" subtitle="Rendu de la grille sur la page publique de tarifs">
        <div className="grid gap-4 sm:grid-cols-3">
          {drafts.map((d) => {
            const acc = ACCENTS[d.code] ?? ACCENTS.FREE;
            const prix = Number(d.prixMensuel) || 0;
            return (
              <div key={d.code} className="rounded-xl border border-line p-5">
                <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase", acc.badge)}>{d.code}</span>
                <div className="mt-2 text-[15px] font-semibold text-ink">{d.libelle.trim() || d.code}</div>
                <div className="mt-2 text-[26px] font-bold text-ink tabular-nums">
                  {prix === 0 ? "Gratuit" : nf(prix)}
                  {prix > 0 && <span className="ml-1 text-[13px] font-medium text-muted">{d.devise}/mois</span>}
                </div>
                <ul className="mt-4 space-y-2 text-[13px] text-body">
                  <li className="flex items-center gap-2">
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-ok-strong text-white [&_svg]:h-2.5 [&_svg]:w-2.5 [&_svg]:stroke-[3]"><IconCheck /></span>
                    {d.illimite ? "Requêtes illimitées" : `${nf(Number(d.quotaMensuel) || 0)} requêtes / mois`}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-ok-strong text-white [&_svg]:h-2.5 [&_svg]:w-2.5 [&_svg]:stroke-[3]"><IconCheck /></span>
                    {d.limiterApps && Number(d.applicationsMax) > 0 ? `${nf(Number(d.applicationsMax))} application(s) max` : "Applications illimitées"}
                  </li>
                </ul>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Modale de confirmation de suppression */}
      {aSupprimer && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={() => !suppBusy && setASupprimer(null)}>
          <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-glow" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-danger text-white shadow-sm [&_svg]:h-5 [&_svg]:w-5 [&_svg]:stroke-2">
                <IconTrash />
              </span>
              <div>
                <h3 className="text-[16px] font-bold text-ink">Supprimer le forfait {aSupprimer.code} ?</h3>
                <p className="mt-0.5 text-[12.5px] text-muted">Cette action est définitive. Refusée si des développeurs y sont encore abonnés.</p>
              </div>
            </div>
            {suppErr && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-danger/5 px-3 py-2 text-[12.5px] text-danger">
                <span className="mt-0.5 flex-none [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-2"><IconShield /></span>
                {suppErr}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button disabled={suppBusy} onClick={() => setASupprimer(null)} className="rounded-lg border border-line px-4 py-2 text-[13px] font-medium text-body hover:bg-subtle disabled:opacity-50">
                Annuler
              </button>
              <button disabled={suppBusy} onClick={confirmerSuppression} className="rounded-lg bg-danger px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50">
                {suppBusy ? "Suppression…" : "Oui, supprimer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale de création d'un forfait */}
      {nouveau && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={() => !creerBusy && setNouveau(null)}>
          <div className="w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-glow" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-brand text-white shadow-sm [&_svg]:h-5 [&_svg]:w-5 [&_svg]:stroke-2">
                <IconPlus />
              </span>
              <h3 className="text-[16px] font-bold text-ink">Créer un forfait</h3>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Champ label="Code (identifiant technique)">
                <input
                  value={nouveau.code}
                  placeholder="ex. STARTER"
                  onChange={(e) => patchNouveau({ code: e.target.value.toUpperCase() })}
                  className="h-9 w-full rounded-lg border border-line px-3 text-[14px] font-mono uppercase text-ink outline-none focus:border-brand"
                />
              </Champ>
              <Champ label="Nom affiché">
                <input
                  value={nouveau.libelle}
                  placeholder="ex. Démarrage"
                  onChange={(e) => patchNouveau({ libelle: e.target.value })}
                  className="h-9 w-full rounded-lg border border-line px-3 text-[14px] text-ink outline-none focus:border-brand"
                />
              </Champ>
              <Champ label="Prix mensuel">
                <div className="flex items-center gap-2">
                  <input type="number" min={0} value={nouveau.prixMensuel} onChange={(e) => patchNouveau({ prixMensuel: e.target.value })}
                    className="h-9 w-full rounded-lg border border-line px-3 text-[14px] tabular-nums text-ink outline-none focus:border-brand" />
                  <input value={nouveau.devise} onChange={(e) => patchNouveau({ devise: e.target.value.toUpperCase() })}
                    className="h-9 w-20 rounded-lg border border-line px-3 text-center text-[13px] font-medium text-muted outline-none focus:border-brand" />
                </div>
              </Champ>
              <Champ label="Quota mensuel (requêtes)">
                <input type="number" min={1} disabled={nouveau.illimite} value={nouveau.illimite ? "" : nouveau.quotaMensuel}
                  placeholder={nouveau.illimite ? "Illimité" : ""} onChange={(e) => patchNouveau({ quotaMensuel: e.target.value })}
                  className="h-9 w-full rounded-lg border border-line px-3 text-[14px] tabular-nums text-ink outline-none focus:border-brand disabled:bg-subtle disabled:text-muted" />
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12.5px] text-body">
                  <input type="checkbox" checked={nouveau.illimite} onChange={(e) => patchNouveau({ illimite: e.target.checked })} className="h-4 w-4 accent-brand" />
                  Quota illimité
                </label>
              </Champ>
            </div>

            <div className="mt-4 rounded-lg border border-line bg-subtle/40 p-3">
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-body">
                <input type="checkbox" checked={nouveau.limiterApps} onChange={(e) => patchNouveau({ limiterApps: e.target.checked })} className="h-4 w-4 accent-ok-strong" />
                Fixer le nombre d&apos;applications
              </label>
              {nouveau.limiterApps && (
                <input type="number" min={1} value={nouveau.applicationsMax} placeholder="ex. 5"
                  onChange={(e) => patchNouveau({ applicationsMax: e.target.value })}
                  className="mt-2.5 h-9 w-full rounded-lg border border-line px-3 text-[14px] tabular-nums text-ink outline-none focus:border-ok-strong" />
              )}
            </div>

            {creerErr && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-danger/5 px-3 py-2 text-[12.5px] text-danger">
                <span className="mt-0.5 flex-none [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-2"><IconShield /></span>
                {creerErr}
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button disabled={creerBusy} onClick={() => setNouveau(null)} className="rounded-lg border border-line px-4 py-2 text-[13px] font-medium text-body hover:bg-subtle disabled:opacity-50">
                Annuler
              </button>
              <button disabled={creerBusy} onClick={creerForfait} className="inline-flex items-center gap-2 rounded-lg bg-ok-strong px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-2">
                <IconCheck /> {creerBusy ? "Création…" : "Créer le forfait"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Champ({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[12.5px] font-medium text-muted">{label}</label>
      {children}
    </div>
  );
}
