"use client";

import { useState, type FormEvent } from "react";
import Field from "@/components/Field";
import { Button } from "@/components/Button";
import { Banner, ChargementEnErreur, LoadingBlock } from "@/components/Feedback";
import {
  ApiError,
  formatCondition,
  parseCondition,
  CATALOGUE_DECLENCHEURS,
  CATALOGUE_EFFETS,
  AVERTISSEMENTS_EFFET,
  CATALOGUE_CONDITIONS,
  type RegleMetier,
  type RegleInput,
  type Declencheur,
  type Effet,
  type TypeCondition,
} from "@/lib/api";

/**
 * Éditeur de règle réutilisé aux deux portées (Type et Entreprise) : mêmes 6 effets, mêmes 8
 * déclencheurs, mêmes 4 types de condition, même moteur — seule la source des données change
 * (règle de Type vs règle locale), fournie par l'appelant via les callbacks CRUD.
 */
export type RegleEditorProps = {
  regles: { state: "loading" | "error" | "ok"; data: RegleMetier[] };
  onCreate: (input: RegleInput) => Promise<RegleMetier>;
  onUpdate: (id: string, input: RegleInput) => Promise<RegleMetier>;
  onDelete: (regle: RegleMetier) => Promise<void>;
  onChanged: () => void;
  emptyLabel?: string;
};

const REGLE_VIDE = {
  declencheur: "AVANT_VENTE" as Declencheur,
  typeCondition: "TOUJOURS_VRAI" as TypeCondition,
  parametre: "",
  valeur: "",
  effet: "ALERTER" as Effet,
  rolesAutorisesADeroger: "",
};

export default function RegleEditor({ regles, onCreate, onUpdate, onDelete, onChanged, emptyLabel }: RegleEditorProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(REGLE_VIDE);
  const [submitting, setSubmitting] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function commencerEdition(r: RegleMetier) {
    const { type, parametre, valeur } = parseCondition(r.condition);
    setEditingId(r.id);
    setForm({
      declencheur: r.declencheur,
      typeCondition: type,
      parametre,
      valeur,
      effet: r.effet,
      rolesAutorisesADeroger: r.rolesAutorisesADeroger.join(", "),
    });
    setErreur(null);
  }

  function annuler() {
    setEditingId(null);
    setForm(REGLE_VIDE);
    setErreur(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSubmitting(true);
    try {
      const input: RegleInput = {
        declencheur: form.declencheur,
        condition: formatCondition(form.typeCondition, form.parametre.trim(), form.valeur.trim()),
        effet: form.effet,
        rolesAutorisesADeroger: form.rolesAutorisesADeroger
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean),
      };
      if (editingId) await onUpdate(editingId, input);
      else await onCreate(input);
      annuler();
      onChanged();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Enregistrement impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onSupprimer(r: RegleMetier) {
    if (!window.confirm("Supprimer cette règle ?")) return;
    setErreur(null);
    try {
      await onDelete(r);
      onChanged();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.detail || err.title : "Suppression impossible.");
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-line bg-surface p-5">
      {regles.state === "loading" && <LoadingBlock lines={2} />}
      {regles.state === "error" && <ChargementEnErreur />}
      {regles.state === "ok" && regles.data.length === 0 && (
        <p className="mb-5 text-sm text-muted">{emptyLabel ?? "Aucune règle."}</p>
      )}
      {regles.state === "ok" && regles.data.length > 0 && (
        <ul className="mb-5 divide-y divide-line border border-line">
          {regles.data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
              <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] text-muted">{r.declencheur}</span>
              <code className="font-mono text-xs text-muted">{r.condition}</code>
              <span className="font-semibold text-ink">→ {r.effet}</span>
              <div className="ml-auto flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => commencerEdition(r)}>Modifier</Button>
                <Button size="sm" variant="secondary" onClick={() => onSupprimer(r)}>Supprimer</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Déclencheur</span>
          <select value={form.declencheur}
            onChange={(e) => setForm((f) => ({ ...f, declencheur: e.target.value as Declencheur }))}
            className="h-11 w-full border border-line bg-surface px-3 text-sm outline-none focus:border-brand">
            {CATALOGUE_DECLENCHEURS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Condition</span>
          <select value={form.typeCondition}
            onChange={(e) => setForm((f) => ({ ...f, typeCondition: e.target.value as TypeCondition }))}
            className="h-11 w-full border border-line bg-surface px-3 text-sm outline-none focus:border-brand">
            {CATALOGUE_CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        {form.typeCondition !== "TOUJOURS_VRAI" && (
          <>
            <Field label="Paramètre" id="regle-parametre" placeholder="ex. categorie" value={form.parametre}
              onChange={(e) => setForm((f) => ({ ...f, parametre: e.target.value }))} />
            <Field label="Valeur" id="regle-valeur" placeholder="ex. medicament_ordonnance" value={form.valeur}
              onChange={(e) => setForm((f) => ({ ...f, valeur: e.target.value }))} />
          </>
        )}
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Effet</span>
          <select value={form.effet}
            onChange={(e) => setForm((f) => ({ ...f, effet: e.target.value as Effet }))}
            className="h-11 w-full border border-line bg-surface px-3 text-sm outline-none focus:border-brand">
            {CATALOGUE_EFFETS.map((eff) => <option key={eff} value={eff}>{eff}</option>)}
          </select>
          {AVERTISSEMENTS_EFFET[form.effet] && (
            <span className="mt-1.5 block rounded border-l-2 border-danger/60 bg-danger/5 px-2.5 py-1.5 text-xs text-danger">
              {AVERTISSEMENTS_EFFET[form.effet]}
            </span>
          )}
        </label>
        {form.effet === "DEROGER" && (
          <Field label="Rôles autorisés à déroger (séparés par des virgules)" id="regle-roles"
            placeholder="ex. pharmacien-responsable" value={form.rolesAutorisesADeroger}
            onChange={(e) => setForm((f) => ({ ...f, rolesAutorisesADeroger: e.target.value }))} />
        )}
        <div className="sm:col-span-2 flex gap-2">
          <Button type="submit" size="sm" disabled={submitting}>
            {submitting ? "…" : editingId ? "Enregistrer" : "Déclarer la règle"}
          </Button>
          {editingId && <Button type="button" size="sm" variant="secondary" onClick={annuler}>Annuler</Button>}
        </div>
      </form>
      {erreur && <div className="mt-3"><Banner variant="error">{erreur}</Banner></div>}
    </div>
  );
}
