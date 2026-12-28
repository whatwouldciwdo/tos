"use client";

import { useEffect, useState } from "react";
import { TabProps } from "./types";
import { FieldWithComment } from "./components/FieldCommentWrapper";

function formatBudgetNumber(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "";
  const [intPart, decPart] = String(value).split(".");
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decPart !== undefined ? `${formattedInt},${decPart}` : formattedInt;
}

export default function Tab1InformasiUmum({
  formData,
  onChange,
  isEditing = false,
  bidangOptions = [],
  canSelectBidang = false,
}: TabProps) {
  const [budgetInput, setBudgetInput] = useState<string>(() =>
    formatBudgetNumber(formData.budgetAmount)
  );

  useEffect(() => {
    setBudgetInput((prev) => {
      const normalizedPrev = prev.replace(/\./g, "").replace(",", ".");
      const currentNum =
        formData.budgetAmount === null || formData.budgetAmount === undefined
          ? null
          : Number(formData.budgetAmount);
      const prevNum = normalizedPrev === "" ? null : Number(normalizedPrev);
      if (currentNum === prevNum) return prev;
      return formatBudgetNumber(currentNum);
    });
  }, [formData.budgetAmount]);

  const handleInputChange = (field: string, value: any) => {
    if (!isEditing) return;
    onChange({ [field]: value });
  };

  const handleBudgetChange = (raw: string) => {
    if (!isEditing) return;
    // Strip everything except digits and comma (decimal separator)
    const cleaned = raw.replace(/[^0-9,]/g, "");
    if (!cleaned) {
      setBudgetInput("");
      onChange({ budgetAmount: null });
      return;
    }

    const commaIndex = cleaned.indexOf(",");
    const rawInt =
      commaIndex >= 0 ? cleaned.slice(0, commaIndex) : cleaned;
    const rawDec =
      commaIndex >= 0
        ? cleaned.slice(commaIndex + 1).replace(/,/g, "").slice(0, 2)
        : undefined;

    const trimmedInt = rawInt.replace(/^0+(?=\d)/, "");
    const formattedInt = (trimmedInt || (rawDec !== undefined ? "0" : "")).replace(
      /\B(?=(\d{3})+(?!\d))/g,
      "."
    );
    const displayValue =
      rawDec !== undefined ? `${formattedInt},${rawDec}` : formattedInt;

    setBudgetInput(displayValue);

    const numericStr =
      rawDec !== undefined
        ? `${trimmedInt || "0"}.${rawDec}`
        : trimmedInt || "0";
    const parsed = parseFloat(numericStr);
    onChange({ budgetAmount: Number.isFinite(parsed) ? parsed : null });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900 bg-blue-100 px-4 py-2 rounded">
        Informasi Umum
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bidangOptions.length > 0 && (canSelectBidang || !formData.bidangId) && (
          <FieldWithComment fieldKey="bidangId" fieldLabel="Bidang" className="md:col-span-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bidang <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.bidangId ?? ""}
                onChange={(e) =>
                  handleInputChange("bidangId", e.target.value ? Number(e.target.value) : undefined)
                }
                disabled={!isEditing || !canSelectBidang}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
              >
                <option value="">Pilih Bidang</option>
                {bidangOptions.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                    {b.code ? ` (${b.code})` : ""}
                  </option>
                ))}
              </select>
              {!formData.bidangId && (
                <p className="text-xs text-red-500 mt-1">
                  Akun Anda tidak terikat ke bidang tertentu. Wajib pilih bidang sebelum menyimpan TOR.
                </p>
              )}
            </div>
          </FieldWithComment>
        )}

        <FieldWithComment fieldKey="creationDate" fieldLabel="Tanggal Pembuatan">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tanggal Pembuatan
            </label>
            <input
              type="date"
              value={formData.creationDate || ""}
              onChange={(e) => handleInputChange("creationDate", e.target.value)}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
            />
          </div>
        </FieldWithComment>

        <FieldWithComment fieldKey="creationYear" fieldLabel="Tahun Pembuatan">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tahun Pembuatan
            </label>
            <input
              type="number"
              value={formData.creationYear || ""}
              onChange={(e) => handleInputChange("creationYear", parseInt(e.target.value))}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
            />
          </div>
        </FieldWithComment>

        <FieldWithComment fieldKey="budgetType" fieldLabel="Jenis Anggaran">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Jenis Anggaran
            </label>
            <select
              value={formData.budgetType || ""}
              onChange={(e) => handleInputChange("budgetType", e.target.value)}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
            >
              <option value="">Pilih Jenis Anggaran</option>
              <option value="Anggaran Investasi">Anggaran Investasi</option>
              <option value="Anggaran Operasional">Anggaran Operasional</option>
            </select>
          </div>
        </FieldWithComment>

        <FieldWithComment fieldKey="workType" fieldLabel="Jenis Pekerjaan">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Jenis Pekerjaan
            </label>
            <select
              value={formData.workType || ""}
              onChange={(e) => handleInputChange("workType", e.target.value)}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
            >
              <option value="">Pilih Jenis Pekerjaan</option>
              <option value="Jasa dan Material">Jasa dan Material</option>
              <option value="Jasa">Jasa</option>
              <option value="Material">Material</option>
            </select>
          </div>
        </FieldWithComment>

        <FieldWithComment
          fieldKey="program"
          fieldLabel="Program (Judul TOR)"
          className="md:col-span-2"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Program (Judul TOR)
            </label>
            <input
              type="text"
              value={formData.program || ""}
              onChange={(e) => handleInputChange("program", e.target.value)}
              placeholder="Masukkan program/judul TOR"
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
            />
          </div>
        </FieldWithComment>

        <FieldWithComment fieldKey="rkaYear" fieldLabel="Tahun RKA">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tahun RKA
            </label>
            <input
              type="number"
              value={formData.rkaYear || ""}
              onChange={(e) => handleInputChange("rkaYear", parseInt(e.target.value))}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
            />
          </div>
        </FieldWithComment>

        <FieldWithComment
          fieldKey="projectPeriod"
          fieldLabel="Periode Proyek"
          className="md:col-span-2"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Periode Proyek
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <input
                  type="date"
                  value={formData.projectStartDate || ""}
                  onChange={(e) => handleInputChange("projectStartDate", e.target.value)}
                  placeholder="Tanggal Mulai"
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <input
                  type="date"
                  value={formData.projectEndDate || ""}
                  onChange={(e) => handleInputChange("projectEndDate", e.target.value)}
                  placeholder="Tanggal Selesai"
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        </FieldWithComment>

        <FieldWithComment fieldKey="executionYear" fieldLabel="Pelaksanaan (Tahun)">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Pelaksanaan (Tahun)
            </label>
            <input
              type="number"
              value={formData.executionYear || ""}
              onChange={(e) => handleInputChange("executionYear", parseInt(e.target.value))}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
            />
          </div>
        </FieldWithComment>

        <FieldWithComment
          fieldKey="budgetAmount"
          fieldLabel="Nilai Anggaran"
          className="md:col-span-2"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nilai Anggaran
            </label>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Mata Uang</label>
                <select
                  value={formData.budgetCurrency || "IDR"}
                  onChange={(e) => handleInputChange("budgetCurrency", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
                >
                  <option value="IDR">IDR (Rupiah)</option>
                  <option value="USD">USD (Dollar)</option>
                  <option value="EUR">EUR (Euro)</option>
                  <option value="JPY">JPY (Yen)</option>
                  <option value="CNY">CNY (Yuan)</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-gray-600 mb-1">Jumlah Nilai</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={budgetInput}
                  onChange={(e) => handleBudgetChange(e.target.value)}
                  placeholder="Contoh: 1.500.000.000"
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 tabular-nums disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        </FieldWithComment>
      </div>
    </div>
  );
}
