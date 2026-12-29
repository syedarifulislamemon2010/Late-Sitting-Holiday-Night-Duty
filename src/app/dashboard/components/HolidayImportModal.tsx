'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Calendar, Download, Plus, Trash2, Upload, AlertTriangle, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { useLanguage } from '@/context/LanguageContext';
import { Holiday } from '../types';

interface HolidayDraftRow {
  localId: string;
  date: string;
  name: string;
  isWorkingDay: boolean;
}

interface HolidayImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedYear: number;
  existingHolidays: Holiday[];
  onSaved: () => Promise<void> | void;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeDateInput(raw: unknown): string {
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(raw ?? '').trim();
  if (!str) return '';
  if (ISO_DATE_RE.test(str)) return str;

  // Support DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }

  // Fallback for full ISO timestamp
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return str;
}

function parseBoolCell(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  const val = String(raw ?? '').trim().toLowerCase();
  return val === 'true' || val === '1' || val === 'yes' || val === 'working' || val === 'কর্মদিবস' || val === 'হ্যাঁ';
}

function splitCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function HolidayImportModal({
  isOpen,
  onClose,
  selectedYear,
  existingHolidays,
  onSaved,
}: HolidayImportModalProps) {
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'UPLOAD' | 'SAVED'>('UPLOAD');
  const [rows, setRows] = useState<HolidayDraftRow[]>([
    { localId: 'init-1', date: `${selectedYear}-02-21`, name: '', isWorkingDay: false },
  ]);
  const [fileName, setFileName] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [deletingDate, setDeletingDate] = useState<string | null>(null);

  // Only DB-persisted holidays (id > 0) can be deleted/managed from DB
  const savedDbHolidays = useMemo(() => {
    return existingHolidays
      .filter((h) => typeof h.id === 'number' && h.id > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [existingHolidays]);

  const validatedRows = useMemo(() => {
    const dateCounts = new Map<string, number>();
    rows.forEach((r) => {
      const d = r.date.trim();
      if (ISO_DATE_RE.test(d)) {
        dateCounts.set(d, (dateCounts.get(d) || 0) + 1);
      }
    });

    return rows.map((r) => {
      const dateOk = ISO_DATE_RE.test(r.date.trim());
      const nameOk = r.name.trim().length > 0;
      const isDuplicate = dateOk && (dateCounts.get(r.date.trim()) || 0) > 1;
      return {
        ...r,
        dateOk,
        nameOk,
        isDuplicate,
        isValid: dateOk && nameOk,
      };
    });
  }, [rows]);

  const validCount = validatedRows.filter((r) => r.isValid).length;
  const hasDuplicates = validatedRows.some((r) => r.isDuplicate);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    try {
      const parsed: HolidayDraftRow[] = [];
      const lower = file.name.toLowerCase();

      if (lower.endsWith('.csv')) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        lines.forEach((line, idx) => {
          const cols = splitCsvRow(line);
          if (idx === 0 && /date|তারিখ/i.test(cols[0] || '')) return;
          const dateVal = normalizeDateInput(cols[0]);
          const nameVal = (cols[1] || '').trim();
          const workingVal = parseBoolCell(cols[2]);
          if (dateVal || nameVal) {
            parsed.push({
              localId: `csv-${idx}-${Date.now()}`,
              date: dateVal,
              name: nameVal,
              isWorkingDay: workingVal,
            });
          }
        });
      } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const ExcelJS = (await import('exceljs')).default;
        const workbook = new ExcelJS.Workbook();
        const buffer = await file.arrayBuffer();
        await workbook.xlsx.load(buffer);
        const sheet = workbook.worksheets[0];
        if (sheet) {
          sheet.eachRow((row, rowNumber) => {
            const c1 = row.getCell(1).value;
            const c2 = row.getCell(2).value;
            const c3 = row.getCell(3).value;
            if (rowNumber === 1 && /date|তারিখ/i.test(String(c1 ?? ''))) return;
            const dateVal = normalizeDateInput(c1);
            const nameVal = String(c2 ?? '').trim();
            const workingVal = parseBoolCell(c3);
            if (dateVal || nameVal) {
              parsed.push({
                localId: `xlsx-${rowNumber}-${Date.now()}`,
                date: dateVal,
                name: nameVal,
                isWorkingDay: workingVal,
              });
            }
          });
        }
      } else {
        showToast('শুধুমাত্র .csv অথবা .xlsx ফাইল আপলোড করা যাবে।', 'error');
        return;
      }

      if (parsed.length === 0) {
        showToast('ফাইলে কোনো ছুটির তথ্য পাওয়া যায়নি। কলাম ফরম্যাট যাচাই করুন।', 'error');
        return;
      }

      setRows(parsed);
      showToast(`${toBanglaDigits(parsed.length)}টি সারি ফাইল থেকে লোড করা হয়েছে।`, 'success');
    } catch {
      showToast('ফাইল পড়তে সমস্যা হয়েছে। সঠিক CSV বা XLSX ফাইল দিন।', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadSampleCsv = () => {
    const sampleYear = selectedYear >= 2026 ? selectedYear : new Date().getFullYear() + 1;
    const lines = [
      'date,name,isWorkingDay',
      `${sampleYear}-02-21,শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস,false`,
      `${sampleYear}-03-26,স্বাধীনতা ও জাতীয় দিবস,false`,
      `${sampleYear}-04-14,বাংলা নববর্ষ (পহেলা বৈশাখ),false`,
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `holidays-sample-${sampleYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      { localId: `manual-${Date.now()}-${prev.length}`, date: `${selectedYear}-01-01`, name: '', isWorkingDay: false },
    ]);
  };

  const handleUpdateRow = (localId: string, patch: Partial<HolidayDraftRow>) => {
    setRows((prev) => prev.map((r) => (r.localId === localId ? { ...r, ...patch } : r)));
  };

  const handleRemoveRow = (localId: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.localId !== localId) : prev));
  };

  const handleSave = async () => {
    const payloadHolidays = validatedRows
      .filter((r) => r.isValid)
      .map((r) => ({
        date: r.date.trim(),
        name: r.name.trim(),
        isWorkingDay: r.isWorkingDay,
      }));

    if (payloadHolidays.length === 0) {
      showToast('সংরক্ষণের জন্য কমপক্ষে একটি বৈধ তারিখ ও ছুটির নাম দিন।', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/holidays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holidays: payloadHolidays }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'ছুটির তালিকা সংরক্ষণ ব্যর্থ হয়েছে।');
      }
      showToast(`${toBanglaDigits(data.count ?? payloadHolidays.length)}টি ছুটি সফলভাবে ডাটাবেসে সংরক্ষিত হয়েছে!`, 'success');
      await onSaved();
      onClose();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'সংরক্ষণ করা সম্ভব হয়নি।', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDbHoliday = async (date: string) => {
    setDeletingDate(date);
    try {
      const res = await fetch(`/api/holidays?date=${encodeURIComponent(date)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'ছুটি মুছে ফেলা সম্ভব হয়নি।');
      }
      showToast(`${date} তারিখের কাস্টম ছুটি ডাটাবেস থেকে মুছে ফেলা হয়েছে।`, 'success');
      await onSaved();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'মুছে ফেলতে সমস্যা হয়েছে।', 'error');
    } finally {
      setDeletingDate(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="3xl"
      title={
        <span className="flex items-center gap-2">
          <Calendar size={18} className="text-primary-600" />
          {isEn ? 'Future Year Holiday Upload & Management (Admin)' : 'ভবিষ্যৎ বছরের ছুটির তালিকা আপলোড ও ব্যবস্থাপনা (Admin)'}
        </span>
      }
      footer={
        activeTab === 'UPLOAD' ? (
          <div className="flex items-center justify-between w-full gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? 'Valid entries:' : 'বৈধ এন্ট্রি:'} <strong>{isEn ? formatNumber(validCount) : `${toBanglaDigits(validCount)}টি`}</strong>
            </span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={onClose}>
                {isEn ? 'Cancel' : 'বাতিল'}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSave}
                disabled={saving || validCount === 0}
              >
                {saving ? (isEn ? 'Saving...' : 'সংরক্ষণ হচ্ছে...') : (isEn ? 'Save to Database' : 'ডাটাবেসে সংরক্ষণ করুন')}
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            {isEn ? 'Close' : 'বন্ধ করুন'}
          </Button>
        )
      }
    >
      <div className="space-y-4 font-sans">
        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('UPLOAD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'UPLOAD'
                ? 'bg-primary-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {isEn ? 'New Upload / Entry' : 'নতুন আপলোড / এন্ট্রি'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('SAVED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'SAVED'
                ? 'bg-primary-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {isEn ? `Saved Custom Holidays (${formatNumber(savedDbHolidays.length)})` : `ডাটাবেসে সংরক্ষিত কাস্টম ছুটি (${toBanglaDigits(savedDbHolidays.length)})`}
          </button>
        </div>

        {activeTab === 'UPLOAD' ? (
          <div className="space-y-4">
            {/* Upload & Sample Row */}
            <div className="p-4 rounded-2xl border border-dashed border-primary-300 dark:border-primary-800 bg-primary-50/40 dark:bg-primary-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <FileSpreadsheet size={15} className="text-primary-600" />
                  {isEn ? 'Upload CSV or XLSX file (columns: date, name, isWorkingDay)' : 'CSV অথবা XLSX ফাইল আপলোড করুন (কলাম: তারিখ, ছুটির নাম, কর্মদিবস কি না)'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {fileName
                    ? (isEn ? `Selected file: ${fileName}` : `নির্বাচিত ফাইল: ${fileName}`)
                    : (isEn ? 'Default 2026 & 2027 holidays remain intact; only added or updated dates are saved.' : '২০২৬ ও ২০২৭ সালের ডিফল্ট ছুটি অক্ষত থাকবে; কেবল নতুন/সংশোধিত তারিখ যোগ বা আপডেট হবে।')}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label={isEn ? 'Select holiday CSV or XLSX file' : 'ছুটির তালিকা CSV বা XLSX ফাইল নির্বাচন করুন'}
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleDownloadSampleCsv}>
                  <Download size={13} className="mr-1 inline" /> {isEn ? 'Sample CSV' : 'নমুনা CSV'}
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={13} className="mr-1 inline" /> {isEn ? 'Choose File' : 'ফাইল বাছাই'}
                </Button>
              </div>
            </div>

            {hasDuplicates && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2 font-semibold">
                <AlertTriangle size={14} className="shrink-0" />
                {isEn ? 'Duplicate dates detected; the last entry for each date will take effect on save.' : 'তালিকায় একই তারিখ একাধিকবার রয়েছে; সংরক্ষণের সময় শেষ এন্ট্রিটি কার্যকর হবে।'}
              </div>
            )}

            {/* Editable Preview List */}
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {validatedRows.map((row, idx) => (
                <div
                  key={row.localId}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                >
                  <div className="sm:col-span-3">
                    <label className="sr-only" htmlFor={`hol-date-${row.localId}`}>{isEn ? 'Date' : 'তারিখ'}</label>
                    <input
                      id={`hol-date-${row.localId}`}
                      type="date"
                      value={row.dateOk ? row.date : ''}
                      onChange={(e) => handleUpdateRow(row.localId, { date: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                    />
                    {!row.dateOk && (
                      <span className="text-xs text-rose-600 block mt-0.5">{isEn ? `Valid date required (${row.date || 'empty'})` : `সঠিক তারিখ দিন (${row.date || 'খালি'})`}</span>
                    )}
                  </div>

                  <div className="sm:col-span-5">
                    <label className="sr-only" htmlFor={`hol-name-${row.localId}`}>{isEn ? 'Holiday Name' : 'ছুটির নাম'}</label>
                    <input
                      id={`hol-name-${row.localId}`}
                      type="text"
                      value={row.name}
                      placeholder={isEn ? `Holiday title #${formatNumber(idx + 1)}` : `ছুটির বিবরণ #${toBanglaDigits(idx + 1)}`}
                      onChange={(e) => handleUpdateRow(row.localId, { name: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3 flex items-center gap-1.5">
                    <input
                      id={`hol-work-${row.localId}`}
                      type="checkbox"
                      checked={row.isWorkingDay}
                      onChange={(e) => handleUpdateRow(row.localId, { isWorkingDay: e.target.checked })}
                      className="rounded border-slate-300 cursor-pointer"
                    />
                    <label htmlFor={`hol-work-${row.localId}`} className="text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                      {isEn ? 'Special Working Day' : 'বিশেষ কর্মদিবস'}
                    </label>
                  </div>

                  <div className="sm:col-span-1 flex items-center justify-end gap-1">
                    {row.isValid ? (
                      <CheckCircle2 size={14} className="text-emerald-500 shrink-0" aria-label={isEn ? 'Valid' : 'বৈধ'} />
                    ) : (
                      <AlertTriangle size={14} className="text-amber-500 shrink-0" aria-label={isEn ? 'Incomplete' : 'অসম্পূর্ণ'} />
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.localId)}
                      aria-label={isEn ? 'Remove row' : 'সারি সরান'}
                      className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <Button type="button" variant="secondary" size="sm" onClick={handleAddRow}>
              <Plus size={13} className="mr-1 inline" /> {isEn ? 'Add Another Date' : 'আরেকটি তারিখ যোগ করুন'}
            </Button>
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {savedDbHolidays.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                {isEn
                  ? 'No custom holidays or working-day overrides saved yet (default 2026–2027 calendar is active).'
                  : 'ডাটাবেসে এখনো কোনো কাস্টম ছুটি বা কর্মদিবস ওভাররাইড সংরক্ষিত নেই (ডিফল্ট ২০২৬–২০২৭ তালিকা স্বয়ংক্রিয়ভাবে সক্রিয় রয়েছে)।'}
              </p>
            ) : (
              savedDbHolidays.map((h) => (
                <div
                  key={`${h.id}-${h.date}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary-700 dark:text-sky-400">{h.date}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          h.isWorkingDay
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                        }`}
                      >
                        {h.isWorkingDay ? (isEn ? 'Special Working Day' : 'বিশেষ কর্মদিবস') : (isEn ? 'Public Holiday' : 'সরকারি ছুটি')}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-1 truncate">{h.name}</p>
                  </div>
                  <button
                    type="button"
                    disabled={deletingDate === h.date}
                    onClick={() => handleDeleteDbHoliday(h.date)}
                    aria-label={isEn ? `Delete ${h.date}` : `${h.date} মুছে ফেলুন`}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 size={12} /> {isEn ? 'Delete' : 'মুছুন'}
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
