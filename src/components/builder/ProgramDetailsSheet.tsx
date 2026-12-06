"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import type { BuilderProgram } from "@/lib/types";
import { PROGRAM_CATEGORIES } from "./constants";
import EditorSheet from "./EditorSheet";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, FIELD, SECTION_LABEL } from "./sheet-styles";

/** The program's name, description and category. */
export default function ProgramDetailsSheet({
  program,
  onSave,
  onClose,
}: {
  program: BuilderProgram;
  onSave: (fields: { name: string; description: string; category: string }) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(program.name);
  const [description, setDescription] = useState(program.description ?? "");
  const [category, setCategory] = useState(program.category ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);
    await onSave({ name: name.trim(), description, category });
    setSaving(false);
  }

  return (
    <EditorSheet title="Program details" onClose={onClose}>
      <div className="space-y-5">
        <label className="block space-y-2">
          <span className={SECTION_LABEL}>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoCorrect="off" className={FIELD} />
        </label>

        <label className="block space-y-2">
          <span className={SECTION_LABEL}>Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className={`${FIELD} py-2.5 resize-none`}
          />
        </label>

        <label className="block space-y-2">
          <span className={SECTION_LABEL}>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={FIELD}>
            <option value="">— None —</option>
            {PROGRAM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button type="button" onClick={onClose} className={BUTTON_SECONDARY}>Cancel</button>
          <button type="button" onClick={handleSave} disabled={saving || !name.trim()} className={BUTTON_PRIMARY}>
            {saving ? "Saving…" : <><Check size={16} /> Save</>}
          </button>
        </div>
      </div>
    </EditorSheet>
  );
}
