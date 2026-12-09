"use client";

import { useState } from "react";

type CompType = "fixed_per_job" | "hourly" | "daily" | "percentage";

const rateLabel: Record<Exclude<CompType, "percentage">, string> = {
  fixed_per_job: "Upah per petugas (Rp)",
  hourly: "Upah per jam (Rp)",
  daily: "Upah per hari (Rp)",
};

const formula: Record<CompType, string> = {
  fixed_per_job: "Upah × jumlah petugas.",
  hourly: "Upah per jam × jam × jumlah petugas.",
  daily: "Upah per hari × hari × jumlah petugas.",
  percentage: "Persen dari total akhir yang disepakati.",
};

/** Team-pay inputs for the HPP form: only the fields the chosen scheme uses are shown (and submitted). */
export function CompensationFields({
  type,
  rate,
  workers,
  duration,
  pct,
}: {
  type: CompType;
  rate: number | "";
  workers: number;
  duration: number | "";
  pct: number | "";
}) {
  const [scheme, setScheme] = useState<CompType>(type);
  return (
    <fieldset>
      <legend className="text-sm font-bold">Upah petugas</legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-sm font-medium">
          <span className="block truncate">Skema</span>
          <select name="comp_type" value={scheme} onChange={(e) => setScheme(e.target.value as CompType)} className="input mt-1">
            <option value="fixed_per_job">Per pekerjaan</option>
            <option value="hourly">Per jam</option>
            <option value="daily">Per hari</option>
            <option value="percentage">Komisi % dari total</option>
          </select>
        </label>
        {scheme === "percentage" ? (
          <label className="block text-sm font-medium">
            <span className="block truncate">Komisi (%)</span>
            <input name="comp_pct" inputMode="decimal" required defaultValue={pct} className="input num mt-1 text-right" />
          </label>
        ) : (
          <>
            <label className="block text-sm font-medium">
              <span className="block truncate">{rateLabel[scheme]}</span>
              <input name="comp_rate" inputMode="numeric" required defaultValue={rate} className="input num mt-1 text-right" />
            </label>
            {scheme !== "fixed_per_job" && (
              <label className="block text-sm font-medium">
                <span className="block truncate">{scheme === "hourly" ? "Jumlah jam" : "Jumlah hari"}</span>
                <input name="comp_duration" inputMode="decimal" required defaultValue={duration} className="input num mt-1 text-right" />
              </label>
            )}
            <label className="block text-sm font-medium">
              <span className="block truncate">Jumlah petugas</span>
              <input name="comp_workers" inputMode="numeric" required defaultValue={workers} className="input num mt-1 text-right" />
            </label>
          </>
        )}
      </div>
      <p className="mt-2 text-xs text-ink-muted">{formula[scheme]}</p>
    </fieldset>
  );
}
