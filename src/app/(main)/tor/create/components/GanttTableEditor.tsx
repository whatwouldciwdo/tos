"use client";

import { WorkStagesTable, WorkStageYear, WorkStageRow } from "../types";
import { Trash2, Plus, RefreshCw, CalendarRange } from "lucide-react";

interface GanttTableEditorProps {
  data: WorkStagesTable | undefined;
  onChange: (data: WorkStagesTable) => void;
  isEditing?: boolean;
  projectStartDate?: string;
  projectEndDate?: string;
  executionYear?: number;
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const MONTH_ALIASES: Record<string, number> = {
  jan: 0,
  feb: 1,
  peb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  ags: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  nop: 10,
  des: 11,
  dec: 11,
};

function parseYearMonth(dateStr?: string): { year: number; month: number } | null {
  if (!dateStr) return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10) - 1;
  if (Number.isNaN(year) || Number.isNaN(month) || month < 0 || month > 11) {
    return null;
  }
  return { year, month };
}

function normalizeMonthKey(label: string): number | null {
  const key = label.trim().toLowerCase().slice(0, 3);
  return key in MONTH_ALIASES ? MONTH_ALIASES[key] : null;
}

function buildYearsFromPeriod(
  projectStartDate?: string,
  projectEndDate?: string,
  executionYear?: number
): WorkStageYear[] {
  const start = parseYearMonth(projectStartDate);
  const end = parseYearMonth(projectEndDate);

  if (start && end) {
    const startTotal = start.year * 12 + start.month;
    const endTotal = end.year * 12 + end.month;

    if (endTotal >= startTotal) {
      const cappedEndTotal = Math.min(endTotal, startTotal + 119);
      const yearMap = new Map<number, string[]>();

      for (let m = startTotal; m <= cappedEndTotal; m++) {
        const y = Math.floor(m / 12);
        const mo = m % 12;
        if (!yearMap.has(y)) yearMap.set(y, []);
        yearMap.get(y)!.push(MONTH_LABELS[mo]);
      }

      return Array.from(yearMap.entries()).map(([y, months]) => ({
        id: `year-${y}`,
        label: String(y),
        months,
      }));
    }
  }

  if (start) {
    const yearMap = new Map<number, string[]>();
    const startTotal = start.year * 12 + start.month;
    for (let m = startTotal; m < startTotal + 12; m++) {
      const y = Math.floor(m / 12);
      const mo = m % 12;
      if (!yearMap.has(y)) yearMap.set(y, []);
      yearMap.get(y)!.push(MONTH_LABELS[mo]);
    }
    return Array.from(yearMap.entries()).map(([y, months]) => ({
      id: `year-${y}`,
      label: String(y),
      months,
    }));
  }

  const baseYear =
    executionYear && executionYear >= 2000 && executionYear <= 2100
      ? executionYear
      : new Date().getFullYear();

  return [
    {
      id: `year-${baseYear}`,
      label: String(baseYear),
      months: [...MONTH_LABELS],
    },
  ];
}

function createDefaultTable(
  projectStartDate?: string,
  projectEndDate?: string,
  executionYear?: number
): WorkStagesTable {
  return {
    years: buildYearsFromPeriod(projectStartDate, projectEndDate, executionYear),
    rows: [],
  };
}

function yearsMatch(a: WorkStageYear[], b: WorkStageYear[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((yr, idx) => {
    const target = b[idx];
    if (yr.label.trim() !== target.label.trim()) return false;
    if (yr.months.length !== target.months.length) return false;
    return yr.months.every((m, mIdx) => {
      const mNorm = normalizeMonthKey(m);
      const tNorm = normalizeMonthKey(target.months[mIdx]);
      return mNorm !== null && tNorm !== null ? mNorm === tNorm : m.trim() === target.months[mIdx].trim();
    });
  });
}

function syncTableWithYears(table: WorkStagesTable, newYears: WorkStageYear[]): WorkStagesTable {
  // Build lookup: "yearLabel:monthNum" -> { yearId, monthIdx }
  const targetLookup = new Map<string, { yearId: string; monthIdx: number }>();
  for (const ny of newYears) {
    ny.months.forEach((mLabel, mIdx) => {
      const mNorm = normalizeMonthKey(mLabel);
      if (mNorm !== null) {
        targetLookup.set(`${ny.label.trim()}:${mNorm}`, {
          yearId: ny.id,
          monthIdx: mIdx,
        });
      }
    });
  }

  const syncedRows: WorkStageRow[] = table.rows.map((row) => {
    const nextSchedule: Record<string, Record<number, boolean>> = {};

    for (const oldYear of table.years) {
      const oldYearSchedule = row.schedule[oldYear.id];
      if (!oldYearSchedule) continue;

      Object.entries(oldYearSchedule).forEach(([idxStr, isActive]) => {
        if (!isActive) return;
        const oldIdx = parseInt(idxStr, 10);
        const oldMonthLabel = oldYear.months[oldIdx];
        if (!oldMonthLabel) return;
        const mNorm = normalizeMonthKey(oldMonthLabel);
        if (mNorm === null) return;

        const mapped = targetLookup.get(`${oldYear.label.trim()}:${mNorm}`);
        if (mapped) {
          if (!nextSchedule[mapped.yearId]) nextSchedule[mapped.yearId] = {};
          nextSchedule[mapped.yearId][mapped.monthIdx] = true;
        }
      });
    }

    return { ...row, schedule: nextSchedule };
  });

  return {
    years: newYears,
    rows: syncedRows,
  };
}

export default function GanttTableEditor({
  data,
  onChange,
  isEditing = false,
  projectStartDate,
  projectEndDate,
  executionYear,
}: GanttTableEditorProps) {
  const periodYears = buildYearsFromPeriod(projectStartDate, projectEndDate, executionYear);
  const table =
    data && Array.isArray(data.years) && data.years.length > 0
      ? data
      : createDefaultTable(projectStartDate, projectEndDate, executionYear);

  const parsedStart = parseYearMonth(projectStartDate);
  const parsedEnd = parseYearMonth(projectEndDate);
  const hasValidPeriod = Boolean(
    parsedStart &&
      parsedEnd &&
      parsedEnd.year * 12 + parsedEnd.month >= parsedStart.year * 12 + parsedStart.month
  );
  const periodLabel = hasValidPeriod
    ? `${MONTH_LABELS[parsedStart!.month]} ${parsedStart!.year} – ${MONTH_LABELS[parsedEnd!.month]} ${parsedEnd!.year}`
    : null;
  const isOutOfSync = hasValidPeriod && !yearsMatch(table.years, periodYears);

  const handleSyncWithPeriod = () => {
    onChange(syncTableWithYears(table, periodYears));
  };

  const handleAddRow = () => {
    const newRow: WorkStageRow = {
      id: `row-${Date.now()}`,
      no: table.rows.length + 1,
      description: "",
      schedule: {},
    };
    onChange({ ...table, rows: [...table.rows, newRow] });
  };

  const handleDeleteRow = (rowId: string) => {
    const updatedRows = table.rows
      .filter((r) => r.id !== rowId)
      .map((r, idx) => ({ ...r, no: idx + 1 }));
    onChange({ ...table, rows: updatedRows });
  };

  const handleDescriptionChange = (rowId: string, description: string) => {
    const updatedRows = table.rows.map((r) =>
      r.id === rowId ? { ...r, description } : r
    );
    onChange({ ...table, rows: updatedRows });
  };

  const handleCellToggle = (rowId: string, yearId: string, monthIndex: number) => {
    if (!isEditing) return;

    const updatedRows = table.rows.map((r) => {
      if (r.id === rowId) {
        const yearSchedule = r.schedule[yearId] || {};
        const newYearSchedule = {
          ...yearSchedule,
          [monthIndex]: !yearSchedule[monthIndex],
        };
        return {
          ...r,
          schedule: { ...r.schedule, [yearId]: newYearSchedule },
        };
      }
      return r;
    });
    onChange({ ...table, rows: updatedRows });
  };

  const handleYearLabelChange = (yearId: string, label: string) => {
    const updatedYears = table.years.map((y) =>
      y.id === yearId ? { ...y, label } : y
    );
    onChange({ ...table, years: updatedYears });
  };

  const handleAddYear = () => {
    const lastYear = table.years[table.years.length - 1];
    const parsedLast = lastYear ? parseInt(lastYear.label, 10) : NaN;
    const nextYearNum = Number.isNaN(parsedLast)
      ? new Date().getFullYear()
      : parsedLast + 1;
    const newYear: WorkStageYear = {
      id: `year-${nextYearNum}-${Date.now()}`,
      label: String(nextYearNum),
      months: [...MONTH_LABELS],
    };
    onChange({ ...table, years: [...table.years, newYear] });
  };

  const handleDeleteYear = (yearId: string) => {
    if (table.years.length <= 1) return;
    const updatedYears = table.years.filter((y) => y.id !== yearId);
    const updatedRows = table.rows.map((r) => {
      const nextSchedule = { ...r.schedule };
      delete nextSchedule[yearId];
      return { ...r, schedule: nextSchedule };
    });
    onChange({ years: updatedYears, rows: updatedRows });
  };

  const handleMonthChange = (yearId: string, monthIndex: number, value: string) => {
    const updatedYears = table.years.map((y) => {
      if (y.id === yearId) {
        const newMonths = [...y.months];
        newMonths[monthIndex] = value;
        return { ...y, months: newMonths };
      }
      return y;
    });
    onChange({ ...table, years: updatedYears });
  };

  const handleAddMonth = (yearId: string) => {
    const updatedYears = table.years.map((y) => {
      if (y.id === yearId) {
        const lastMonth = y.months[y.months.length - 1];
        const lastIdx = lastMonth ? normalizeMonthKey(lastMonth) : null;
        const nextLabel =
          lastIdx !== null ? MONTH_LABELS[(lastIdx + 1) % 12] : MONTH_LABELS[0];
        return { ...y, months: [...y.months, nextLabel] };
      }
      return y;
    });
    onChange({ ...table, years: updatedYears });
  };

  const handleDeleteMonth = (yearId: string, monthIndex: number) => {
    const updatedYears = table.years.map((y) => {
      if (y.id === yearId) {
        const newMonths = y.months.filter((_, idx) => idx !== monthIndex);
        return { ...y, months: newMonths };
      }
      return y;
    });

    const updatedRows = table.rows.map((r) => {
      const yearSchedule = r.schedule[yearId];
      if (!yearSchedule) return r;

      const newYearSchedule: Record<number, boolean> = {};
      Object.entries(yearSchedule).forEach(([key, val]) => {
        const idx = parseInt(key, 10);
        if (idx < monthIndex) {
          newYearSchedule[idx] = val;
        } else if (idx > monthIndex) {
          newYearSchedule[idx - 1] = val;
        }
      });

      return {
        ...r,
        schedule: { ...r.schedule, [yearId]: newYearSchedule },
      };
    });

    onChange({ years: updatedYears, rows: updatedRows });
  };

  return (
    <div className="space-y-4">
      {isEditing && hasValidPeriod && isOutOfSync && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 border border-amber-300 rounded-lg px-4 py-3 text-sm text-amber-900">
          <div className="flex items-center gap-2">
            <CalendarRange size={16} className="text-amber-700 shrink-0" />
            <span>
              Kolom tahun/bulan belum sesuai dengan Periode Proyek di Tab 1 (
              <strong>{periodLabel}</strong>).
            </span>
          </div>
          <button
            type="button"
            onClick={handleSyncWithPeriod}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white rounded-md hover:bg-amber-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw size={13} />
            Sinkronkan dengan Periode Proyek
          </button>
        </div>
      )}

      <div className="overflow-x-auto border border-gray-300 rounded-lg">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="bg-cyan-400">
              <th
                rowSpan={2}
                className="border border-gray-400 px-2 py-2 text-center font-bold text-sm w-12 !text-black"
                style={{ color: "black" }}
              >
                No
              </th>
              <th
                rowSpan={2}
                className="border border-gray-400 px-4 py-2 text-center font-bold text-sm min-w-[200px] !text-black"
                style={{ color: "black" }}
              >
                Deskripsi
              </th>
              {table.years.map((year) => {
                const isNarrowYear = year.months.length <= 2;
                return (
                  <th
                    key={year.id}
                    colSpan={Math.max(1, year.months.length)}
                    className="border border-gray-400 px-1 py-1.5 text-center font-bold text-sm !text-black relative group align-middle"
                    style={{ color: "black" }}
                  >
                    {isEditing ? (
                      <div
                        className={`flex items-center justify-center ${
                          isNarrowYear ? "flex-col gap-0.5" : "flex-row gap-1"
                        }`}
                      >
                        <input
                          type="text"
                          value={year.label}
                          onChange={(e) => handleYearLabelChange(year.id, e.target.value)}
                          className={`${
                            isNarrowYear ? "w-11 text-xs" : "w-14 text-sm"
                          } text-center bg-transparent border-b border-gray-600 focus:outline-none focus:border-gray-800 !text-black placeholder-gray-600`}
                          style={{ color: "black" }}
                        />
                        <div className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => handleAddMonth(year.id)}
                            className="p-0.5 hover:bg-cyan-500 rounded !text-black cursor-pointer"
                            style={{ color: "black" }}
                            title="Tambah Bulan"
                          >
                            <Plus size={isNarrowYear ? 11 : 13} />
                          </button>
                          {table.years.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteYear(year.id)}
                              className="p-0.5 hover:bg-red-500 hover:text-white rounded !text-red-800 cursor-pointer"
                              title="Hapus Tahun"
                            >
                              <Trash2 size={isNarrowYear ? 11 : 12} />
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      year.label
                    )}
                  </th>
                );
              })}
            </tr>

            <tr className="bg-cyan-400">
              {table.years.map((year) =>
                year.months.map((month, idx) => (
                  <th
                    key={`${year.id}-month-${idx}`}
                    className="border border-gray-400 px-1 py-1 text-center text-xs font-semibold w-12 min-w-[48px] max-w-[56px] !text-black relative group"
                    style={{ color: "black" }}
                  >
                    {isEditing ? (
                      <div className="flex flex-col items-center">
                        <input
                          type="text"
                          value={month}
                          onChange={(e) => handleMonthChange(year.id, idx, e.target.value)}
                          className="w-full text-center bg-transparent text-xs focus:outline-none focus:bg-white focus:bg-opacity-20 !text-black"
                          style={{ color: "black" }}
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteMonth(year.id, idx)}
                          className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 bg-red-500 text-white rounded-full p-0.5 w-4 h-4 flex items-center justify-center cursor-pointer"
                          title="Hapus Bulan"
                        >
                          <span className="text-[10px] leading-none">×</span>
                        </button>
                      </div>
                    ) : (
                      month
                    )}
                  </th>
                ))
              )}
            </tr>
          </thead>

          <tbody>
            {table.rows.map((row) => (
              <tr key={row.id} className="hover:bg-gray-50">
                <td
                  className="border border-gray-400 px-2 py-2 text-center text-sm !text-black"
                  style={{ color: "black" }}
                >
                  {row.no}
                </td>

                <td
                  className="border border-gray-400 px-2 py-2 text-sm !text-black"
                  style={{ color: "black" }}
                >
                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <input
                        type="text"
                        value={row.description}
                        onChange={(e) => handleDescriptionChange(row.id, e.target.value)}
                        placeholder="Deskripsi tahapan..."
                        className="flex-1 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm !text-black"
                        style={{ color: "black" }}
                      />
                    ) : (
                      <span className="flex-1 !text-black" style={{ color: "black" }}>
                        {row.description}
                      </span>
                    )}
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                        title="Hapus baris"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </td>

                {table.years.map((year) =>
                  year.months.map((_, monthIdx) => {
                    const isActive = row.schedule[year.id]?.[monthIdx] || false;
                    return (
                      <td
                        key={`${row.id}-${year.id}-${monthIdx}`}
                        onClick={() => handleCellToggle(row.id, year.id, monthIdx)}
                        className={`border border-gray-400 p-0 w-12 min-w-[48px] max-w-[56px] h-10 cursor-pointer transition-colors ${
                          isActive ? "bg-green-500 hover:bg-green-600" : "bg-white hover:bg-gray-100"
                        } ${!isEditing ? "cursor-default" : ""}`}
                        title={isEditing ? "Klik untuk toggle" : ""}
                      />
                    );
                  })
                )}
              </tr>
            ))}

            {table.rows.length === 0 && (
              <tr>
                <td
                  colSpan={2 + table.years.reduce((acc, y) => acc + y.months.length, 0)}
                  className="border border-gray-400 px-4 py-8 text-center text-gray-500 text-sm"
                >
                  {isEditing
                    ? "Klik tombol 'Tambah Baris' untuk menambahkan tahapan pekerjaan"
                    : "Tidak ada data tahapan pekerjaan"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isEditing && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleAddRow}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium cursor-pointer"
          >
            <Plus size={16} />
            Tambah Baris
          </button>

          <button
            type="button"
            onClick={handleAddYear}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-medium cursor-pointer"
          >
            <Plus size={16} />
            Tambah Tahun
          </button>

          {hasValidPeriod && !isOutOfSync && (
            <span className="text-xs text-gray-500 ml-1">
              Sesuai Periode Proyek Tab 1 ({periodLabel})
            </span>
          )}
        </div>
      )}

      {isEditing && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-semibold mb-1">Cara Menggunakan:</p>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Kolom tahun dan bulan otomatis mengikuti Periode Proyek di Tab 1 (Informasi Umum)</li>
            <li>Klik label tahun atau bulan untuk mengedit manual, atau gunakan tombol (+) untuk menambah bulan/tahun</li>
            <li>Hover pada bulan dan klik (×) untuk menghapus bulan</li>
            <li>Klik kotak putih untuk menandai jadwal (hijau), klik lagi untuk menghapus tanda</li>
          </ul>
        </div>
      )}
    </div>
  );
}
