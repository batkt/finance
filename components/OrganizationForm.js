"use client";
import { useState } from "react";
import ApiForm, { Field } from "./ApiForm";
import { BUSINESS_SYSTEMS, SYSTEMS } from "@/lib/finance/systems";

export default function OrganizationForm() {
  const [type, setType] = useState("business");
  return (
    <ApiForm url="/api/v1/organizations" submit="Үүсгэх" redirectTo="/dashboard" className="space-y-4">
      <Field label="Төрөл">
        <select name="type" className="field" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="business">Байгууллага</option>
          <option value="personal">Хувийн санхүү</option>
        </select>
      </Field>
      <Field label="Нэр" name="name" required />
      {type === "business" && (
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Ашигладаг системүүд</legend>
          <div className="grid grid-cols-2 gap-2">
            {BUSINESS_SYSTEMS.map((s) => (
              <label key={s} className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 has-checked:border-foreground has-checked:bg-muted">
                <input type="checkbox" name="systems" value={s} data-list="" className="accent-(--color-sage)" /> {SYSTEMS[s]}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </ApiForm>
  );
}
