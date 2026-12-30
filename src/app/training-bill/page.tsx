'use client';

import { useState, useEffect, useMemo } from 'react';
import AuthGuard from '@/components/AuthGuard';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useProfile } from '@/context/ProfileContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { Holiday, isNonWorkingDay as libIsNonWorkingDay } from '@/lib/leave-calculator';
import { toBanglaDigits } from '@/lib/bengali-converter';
import {
  DEFAULT_TRAINING_DEPARTMENT,
  DEPARTMENTAL_TRAINING_PRESETS,
  TrainingDurationMode,
  TrainingExpenseType,
  TrainingLocationType,
  TrainingMode,
  TrainingScope,
  calculateTrainingBillSummary,
  countWorkingDaysInRange,
  formatApplicantCleanDesignation,
  formatApplicantDisplayName,
  formatTrainingSlashDateBn,
} from '@/lib/training-bill';
import { generateTrainingBillDocxBlob } from '@/lib/training-bill-docx';
import { formatFileNoToBangla, resolveEmployeeFileNoBn } from '@/lib/file-no-helper';
import logger from '@/lib/logger';
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Printer,
  Save,
  Trash2,
  User,
  X,
} from 'lucide-react';
import TrainingBillCalendarPicker from './components/TrainingBillCalendarPicker';
import TrainingBillPrintView from './components/TrainingBillPrintView';

interface EmployeeOption {
  id: number;
  name: string;
  designation: string;
  bankId: string | null;
  fileNo: string | null;
  fileNoBn?: string | null;
  cellId: number;
}

interface SavedTrainingBill {
  id: number;
  trainingMode: TrainingMode;
  trainingScope: TrainingScope;
  departmentName: string;
  locationType: TrainingLocationType;
  customLocation: string | null;
  trainingTopic: string;
  refNo: string;
  refDate: string;
  durationMode: TrainingDurationMode;
  startDate: string;
  endDate: string;
  workingDays: number;
  expenseType: TrainingExpenseType;
  customExpenseLabel: string | null;
  dailyRate: number;
  totalAmount: number;
  signatureDate: string;
  applicantName: string;
  applicantDesignation: string;
  applicantBankId: string;
  applicantFileNo: string | null;
  subjectLine: string;
  status: string;
  createdAt: string;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function TrainingBillPage() {
  const { currentUser } = useProfile();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'NEW' | 'ARCHIVE'>('NEW');
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [dbHolidays, setDbHolidays] = useState<Holiday[]>([]);
  const [savedBills, setSavedBills] = useState<SavedTrainingBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  // Form states
  const [trainingMode, setTrainingMode] = useState<TrainingMode>('OFFLINE');
  const [trainingScope, setTrainingScope] = useState<TrainingScope>('DEPARTMENTAL');
  const [departmentName, setDepartmentName] = useState<string>(DEFAULT_TRAINING_DEPARTMENT);
  const [locationType, setLocationType] = useState<TrainingLocationType>('HEAD_OFFICE');
  const [customLocation, setCustomLocation] = useState<string>('');
  const [trainingTopic, setTrainingTopic] = useState<string>('');
  const [refNo, setRefNo] = useState<string>('');
  const [refDate, setRefDate] = useState<string>(() => getTodayIso());

  const [durationMode, setDurationMode] = useState<TrainingDurationMode>('SINGLE');
  const [startDate, setStartDate] = useState<string>(() => getTodayIso());
  const [endDate, setEndDate] = useState<string>(() => getTodayIso());
  const [workingDays, setWorkingDays] = useState<number>(1);

  const [expenseType, setExpenseType] = useState<TrainingExpenseType>('CONVEYANCE');
  const [customExpenseLabel, setCustomExpenseLabel] = useState<string>('');
  const [dailyRate, setDailyRate] = useState<number>(400);
  const [signatureDate, setSignatureDate] = useState<string>(() => getTodayIso());

  // Applicant identity (auto-matched from logged-in user; Admin can switch employee)
  const [selectedEmpBankId, setSelectedEmpBankId] = useState<string>('');
  const [manualFileNoOverride, setManualFileNoOverride] = useState<string>('');

  const isNonWorkingDay = (dateStr: string): boolean => {
    return libIsNonWorkingDay(dateStr, dbHolidays);
  };

  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);
        const [empsRes, holidaysRes, billsRes] = await Promise.all([
          fetch('/api/employees'),
          fetch('/api/holidays'),
          fetch('/api/training-bills'),
        ]);

        let emps: EmployeeOption[] = [];
        if (empsRes.ok) {
          emps = await empsRes.json();
          setEmployees(Array.isArray(emps) ? emps : []);
        }
        if (holidaysRes.ok) {
          const hols = await holidaysRes.json();
          setDbHolidays(Array.isArray(hols) ? hols : []);
        }
        if (billsRes.ok) {
          const list = await billsRes.json();
          setSavedBills(Array.isArray(list) ? list : []);
        }

        if (currentUser) {
          const matched = emps.find(
            (e) => e.bankId && e.bankId.trim().toLowerCase() === currentUser.username?.trim().toLowerCase()
          );
          if (matched?.bankId) {
            setSelectedEmpBankId(matched.bankId);
          } else {
            setSelectedEmpBankId(currentUser.username || '');
          }
        }
      } catch (err) {
        logger.error('Failed to load training bill data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, [currentUser]);

  const matchedApplicantEmp = useMemo(() => {
    const target = selectedEmpBankId || currentUser?.username || '';
    if (!target) return null;
    return employees.find((e) => e.bankId && e.bankId.trim().toLowerCase() === target.trim().toLowerCase()) || null;
  }, [employees, selectedEmpBankId, currentUser]);

  const resolvedApplicantName = formatApplicantDisplayName(
    matchedApplicantEmp?.name || currentUser?.name || ''
  );
  const resolvedApplicantDesignation = formatApplicantCleanDesignation(
    matchedApplicantEmp?.designation || 'কর্মকর্তা'
  );
  const resolvedApplicantBankId = matchedApplicantEmp?.bankId || currentUser?.username || '';
  const resolvedApplicantFileNo = matchedApplicantEmp
    ? resolveEmployeeFileNoBn(matchedApplicantEmp) || formatFileNoToBangla(manualFileNoOverride)
    : formatFileNoToBangla(manualFileNoOverride);

  const isSignatureOnHoliday = isNonWorkingDay(signatureDate);

  const effectiveDays = durationMode === 'SINGLE' ? 1 : Math.max(1, workingDays || 1);
  const billSummary = calculateTrainingBillSummary(dailyRate, effectiveDays);

  const handleScopeChange = (nextScope: TrainingScope) => {
    setTrainingScope(nextScope);
    if (nextScope === 'DEPARTMENTAL') {
      if (!departmentName.trim()) {
        setDepartmentName(DEFAULT_TRAINING_DEPARTMENT);
      }
    } else {
      if (departmentName === DEFAULT_TRAINING_DEPARTMENT) {
        setDepartmentName('');
      }
    }
  };

  const handleDurationModeChange = (mode: TrainingDurationMode) => {
    setDurationMode(mode);
    if (mode === 'SINGLE') {
      setWorkingDays(1);
      setEndDate(startDate);
    } else {
      const nextEnd = endDate < startDate ? startDate : endDate;
      setEndDate(nextEnd);
      const calculated = countWorkingDaysInRange(startDate, nextEnd, dbHolidays);
      setWorkingDays(Math.max(2, calculated));
    }
  };

  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    if (durationMode === 'SINGLE') {
      setEndDate(nextStart);
    } else if (endDate < nextStart) {
      setEndDate(nextStart);
      setWorkingDays(1);
    } else {
      setWorkingDays(countWorkingDaysInRange(nextStart, endDate, dbHolidays));
    }
  };

  const handleEndDateChange = (nextEnd: string) => {
    const safeEnd = nextEnd < startDate ? startDate : nextEnd;
    setEndDate(safeEnd);
    if (durationMode === 'MULTIPLE') {
      setWorkingDays(countWorkingDaysInRange(startDate, safeEnd, dbHolidays));
    }
  };

  const validateBeforeOutput = (): string | null => {
    if (!departmentName.trim()) {
      return 'ডিপার্টমেন্ট বা প্রতিষ্ঠানের নাম লিখুন।';
    }
    if (locationType === 'OTHER' && !customLocation.trim()) {
      return 'অন্যান্য স্থান নির্বাচন করলে স্থানের নাম লিখুন।';
    }
    if (!trainingTopic.trim()) {
      return 'ট্রেইনিং-এর বিষয় লিখুন।';
    }
    if (!refNo.trim()) {
      return 'সূত্র নং লিখুন।';
    }
    if (expenseType === 'OTHER' && !customExpenseLabel.trim()) {
      return 'অন্যান্য খরচ নির্বাচন করলে খরচের বিবরণ লিখুন।';
    }
    if (dailyRate <= 0) {
      return 'দৈনিক খরচের পরিমাণ ০-এর চেয়ে বেশি হতে হবে।';
    }
    if (isSignatureOnHoliday) {
      return 'স্বাক্ষরের তারিখ হিসেবে ছুটির দিন নির্বাচন করা যাবে না। অনুগ্রহ করে অফিশিয়াল কার্যদিবস নির্বাচন করুন।';
    }
    return null;
  };

  const refreshSavedBills = async () => {
    try {
      const res = await fetch('/api/training-bills');
      if (res.ok) {
        const list = await res.json();
        setSavedBills(Array.isArray(list) ? list : []);
      }
    } catch (e) {
      logger.error('Failed to reload training bills:', e);
    }
  };

  const handleSaveRecord = async () => {
    const err = validateBeforeOutput();
    if (err) {
      showToast(err, 'warning');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/training-bills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trainingMode,
          trainingScope,
          departmentName,
          locationType,
          customLocation: locationType === 'OTHER' ? customLocation : null,
          trainingTopic,
          refNo,
          refDate,
          durationMode,
          startDate,
          endDate: durationMode === 'SINGLE' ? startDate : endDate,
          workingDays: effectiveDays,
          expenseType,
          customExpenseLabel: expenseType === 'OTHER' ? customExpenseLabel : null,
          dailyRate,
          signatureDate,
          applicantName: resolvedApplicantName,
          applicantDesignation: resolvedApplicantDesignation,
          applicantBankId: resolvedApplicantBankId,
          applicantFileNo: resolvedApplicantFileNo || null,
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(payload.message || 'ট্রেইনিং বিল সংরক্ষণ করতে সমস্যা হয়েছে।', 'error');
        return;
      }

      showToast(isEn ? 'Training bill saved successfully!' : 'ট্রেইনিং বিল আবেদন সফলভাবে সংরক্ষণ করা হয়েছে।', 'success');
      await refreshSavedBills();
    } catch (error) {
      logger.error('Error saving training bill:', error);
      showToast('সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPreview = () => {
    const err = validateBeforeOutput();
    if (err) {
      showToast(err, 'warning');
      return;
    }
    setShowPrintPreview(true);
  };

  const handlePrint = () => {
    const err = validateBeforeOutput();
    if (err) {
      showToast(err, 'warning');
      return;
    }
    window.print();
  };

  const handleDownloadDocx = async () => {
    const err = validateBeforeOutput();
    if (err) {
      showToast(err, 'warning');
      return;
    }

    setDownloadingDocx(true);
    try {
      const blob = await generateTrainingBillDocxBlob({
        trainingMode,
        trainingScope,
        departmentName,
        locationType,
        customLocation,
        trainingTopic,
        refNo,
        refDate,
        durationMode,
        startDate,
        endDate: durationMode === 'SINGLE' ? startDate : endDate,
        workingDays: effectiveDays,
        expenseType,
        customExpenseLabel,
        dailyRate,
        signatureDate,
        applicantName: resolvedApplicantName,
        applicantDesignation: resolvedApplicantDesignation,
        applicantBankId: resolvedApplicantBankId,
        applicantFileNo: resolvedApplicantFileNo || null,
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `Training_Bill_${resolvedApplicantBankId || 'Form'}_${signatureDate}.docx`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (error) {
      logger.error('Failed to generate DOCX:', error);
      showToast('Word ফাইল তৈরি করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setDownloadingDocx(false);
    }
  };

  const handleLoadSaved = (item: SavedTrainingBill) => {
    setTrainingMode(item.trainingMode);
    setTrainingScope(item.trainingScope);
    setDepartmentName(item.departmentName);
    setLocationType(item.locationType);
    setCustomLocation(item.customLocation || '');
    setTrainingTopic(item.trainingTopic);
    setRefNo(item.refNo);
    setRefDate(item.refDate);
    setDurationMode(item.durationMode);
    setStartDate(item.startDate);
    setEndDate(item.endDate);
    setWorkingDays(item.workingDays);
    setExpenseType(item.expenseType);
    setCustomExpenseLabel(item.customExpenseLabel || '');
    setDailyRate(item.dailyRate);
    setSignatureDate(item.signatureDate);
    if (item.applicantBankId) setSelectedEmpBankId(item.applicantBankId);
    if (item.applicantFileNo) setManualFileNoOverride(item.applicantFileNo);
    setActiveTab('NEW');
  };

  const handlePreviewSaved = (item: SavedTrainingBill) => {
    handleLoadSaved(item);
    setShowPrintPreview(true);
  };

  const handleDeleteSaved = async () => {
    if (!deleteTargetId) return;
    try {
      const res = await fetch(`/api/training-bills/${deleteTargetId}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(isEn ? 'Deleted successfully.' : 'রেকর্ডটি ডিলিট করা হয়েছে।', 'success');
        setSavedBills((prev) => prev.filter((b) => b.id !== deleteTargetId));
      } else {
        showToast('ডিলিট করা যায়নি।', 'error');
      }
    } catch {
      showToast('ডিলিট করার সময় ত্রুটি ঘটেছে।', 'error');
    } finally {
      setDeleteTargetId(null);
    }
  };

  return (
    <AuthGuard>
      <div className="p-4 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header Bar */}
        <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2.5 tracking-tight">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <GraduationCap size={24} />
              </div>
              {isEn ? 'Training Conveyance Bill Form' : 'ট্রেইনিং বিল ফরম (যাতায়াত ভাতা)'}
            </h1>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Generate official Bengali conveyance bill forms for departmental & external training sessions.'
                : 'ডিপার্টমেন্টাল ও নন-ডিপার্টমেন্টাল (অনলাইন/অফলাইন) ট্রেইনিং-এর যাতায়াত বিল ফরম প্রস্তুত ও প্রিন্ট করুন।'}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('NEW')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'NEW'
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {isEn ? 'New Bill Form' : 'নতুন আবেদন ফরম'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ARCHIVE')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'ARCHIVE'
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <span>{isEn ? 'Saved Bills' : 'সংরক্ষিত আবেদন'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px] font-extrabold">
                {isEn ? savedBills.length : toBanglaDigits(savedBills.length)}
              </span>
            </button>
          </div>
        </div>

        {activeTab === 'NEW' ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Form Controls */}
            <div className="no-print xl:col-span-4 space-y-4">
              <Card className="p-5 space-y-5 overflow-visible">
                {/* 1. Training Mode & Scope */}
                <div className="space-y-3">
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ১. ট্রেইনিং-এর ধরন ও মাধ্যম
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTrainingMode('OFFLINE')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        trainingMode === 'OFFLINE'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      অফলাইন ট্রেইনিং
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrainingMode('ONLINE')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        trainingMode === 'ONLINE'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      অনলাইন ট্রেইনিং
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleScopeChange('DEPARTMENTAL')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        trainingScope === 'DEPARTMENTAL'
                          ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      ডিপার্টমেন্টাল ট্রেইনিং
                    </button>
                    <button
                      type="button"
                      onClick={() => handleScopeChange('NON_DEPARTMENTAL')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        trainingScope === 'NON_DEPARTMENTAL'
                          ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      নন-ডিপার্টমেন্টাল
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                      {trainingScope === 'DEPARTMENTAL'
                        ? 'ডিপার্টমেন্টের নাম *'
                        : 'আয়োজক প্রতিষ্ঠান / ডিপার্টমেন্টের নাম *'}
                    </label>
                    <input
                      type="text"
                      value={departmentName}
                      onChange={(e) => setDepartmentName(e.target.value)}
                      placeholder={
                        trainingScope === 'DEPARTMENTAL'
                          ? DEFAULT_TRAINING_DEPARTMENT
                          : 'যেমন: বাংলাদেশ ব্যাংক ট্রেনিং একাডেমি'
                      }
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                    />
                    {trainingScope === 'DEPARTMENTAL' && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {DEPARTMENTAL_TRAINING_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDepartmentName(preset)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                              departmentName === preset
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                            }`}
                          >
                            {preset.replace(' ডিপার্টমেন্ট', '')}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Location */}
                <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ২. স্থান
                  </label>
                  <select
                    value={locationType}
                    onChange={(e) => setLocationType(e.target.value as TrainingLocationType)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="HEAD_OFFICE">জনতা ব্যাংক পিএলসি., প্রধান কার্যালয়, ঢাকা</option>
                    <option value="OTHER">অন্যান্য</option>
                  </select>

                  {locationType === 'OTHER' && (
                    <input
                      type="text"
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      placeholder="স্থানের নাম লিখুন (যেমন: বিআইবিএম, মিরপুর, ঢাকা)"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                    />
                  )}
                </div>

                {/* 3. Topic & Reference */}
                <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ৩. ট্রেইনিং-এর বিষয় ও সূত্র বিবরণ
                  </label>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                      ট্রেইনিং-এর বিষয় *
                    </label>
                    <input
                      type="text"
                      value={trainingTopic}
                      onChange={(e) => setTrainingTopic(e.target.value)}
                      placeholder="OWASP (Open Web Application Security Project) (Batch#001/26)"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                        সূত্র নং *
                      </label>
                      <input
                        type="text"
                        value={refNo}
                        onChange={(e) => setRefNo(e.target.value)}
                        placeholder="ITPSC/ADMIN/SOIT/0/001/26"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                        সূত্রের তারিখ *
                      </label>
                      <TrainingBillCalendarPicker
                        value={refDate}
                        onChange={setRefDate}
                        isNonWorkingDay={isNonWorkingDay}
                        blockHolidays={false}
                        isEn={isEn}
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Date & Working Days */}
                <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ৪. ট্রেইনিং-এর তারিখ ও কর্মদিবস
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleDurationModeChange('SINGLE')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        durationMode === 'SINGLE'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      ১ দিন (০১ কর্মদিবস)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDurationModeChange('MULTIPLE')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        durationMode === 'MULTIPLE'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      একাধিক দিন (২–৩০+ দিন)
                    </button>
                  </div>

                  {durationMode === 'SINGLE' ? (
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                        তারিখ নির্বাচন করুন *
                      </label>
                      <TrainingBillCalendarPicker
                        value={startDate}
                        onChange={handleStartDateChange}
                        isNonWorkingDay={isNonWorkingDay}
                        blockHolidays={false}
                        isEn={isEn}
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                            শুরুর তারিখ *
                          </label>
                          <TrainingBillCalendarPicker
                            value={startDate}
                            onChange={handleStartDateChange}
                            isNonWorkingDay={isNonWorkingDay}
                            blockHolidays={false}
                            isEn={isEn}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                            শেষের তারিখ *
                          </label>
                          <TrainingBillCalendarPicker
                            value={endDate}
                            onChange={handleEndDateChange}
                            isNonWorkingDay={isNonWorkingDay}
                            blockHolidays={false}
                            isEn={isEn}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                          মোট কর্মদিবস (দিন) *
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={365}
                          value={workingDays}
                          onChange={(e) => setWorkingDays(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 5. Expense Details & Rate */}
                <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ৫. খরচের বিবরণ ও পরিমাণ
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                        খরচের বিবরণ
                      </label>
                      <select
                        value={expenseType}
                        onChange={(e) => setExpenseType(e.target.value as TrainingExpenseType)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="CONVEYANCE">যাতায়াত বাবদ</option>
                        <option value="OTHER">অন্যান্য</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                        দৈনিক টাকার পরিমাণ (টাকা) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={50}
                        value={dailyRate}
                        onChange={(e) => setDailyRate(Math.max(0, parseInt(e.target.value || '0', 10) || 0))}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {expenseType === 'OTHER' && (
                    <input
                      type="text"
                      value={customExpenseLabel}
                      onChange={(e) => setCustomExpenseLabel(e.target.value)}
                      placeholder="কাস্টম খরচের বিবরণ লিখুন..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                    />
                  )}

                  <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300">মোট হিসাব:</span>
                    <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
                      {billSummary.rateBn} × {billSummary.daysBn} = {billSummary.totalBn}/- ({billSummary.totalWordsBn}) টাকা
                    </span>
                  </div>
                </div>

                {/* 6. Officer & Signature Date */}
                <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ৬. আবেদনকারীর তথ্য ও স্বাক্ষরের তারিখ
                  </label>

                  {currentUser?.role === 'ADMIN' && employees.length > 0 && (
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                        কর্মকর্তা নির্বাচন করুন (অ্যাডমিন)
                      </label>
                      <select
                        value={selectedEmpBankId}
                        onChange={(e) => setSelectedEmpBankId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        <option value={currentUser.username || ''}>
                          {currentUser.name} ({currentUser.username})
                        </option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.bankId || ''}>
                            {emp.name} ({emp.bankId || 'N/A'})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                      <User size={13} className="text-indigo-500" />
                      <span>{resolvedApplicantName}</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">
                      {resolvedApplicantDesignation} • ব্যাংক আইডি: {toBanglaDigits(resolvedApplicantBankId)}
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">
                      ব্যক্তিগত নথি নং: {resolvedApplicantFileNo || 'নির্ধারিত নেই'}
                    </div>
                  </div>

                  {!matchedApplicantEmp?.fileNo && !matchedApplicantEmp?.fileNoBn && (
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                        ব্যক্তিগত নথি নং (ঐচ্ছিক/ম্যানুয়াল বাংলা)
                      </label>
                      <input
                        type="text"
                        value={manualFileNoOverride}
                        onChange={(e) => setManualFileNoOverride(e.target.value)}
                        placeholder="যেমন: এসও(কম)-১৪৫১৯"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <CalendarCheck size={13} className="text-indigo-500" />
                      <span>স্বাক্ষরের তারিখ (অফিশিয়াল কার্যদিবস) *</span>
                    </label>
                    <TrainingBillCalendarPicker
                      value={signatureDate}
                      onChange={setSignatureDate}
                      isNonWorkingDay={isNonWorkingDay}
                      blockHolidays={true}
                      isEn={isEn}
                    />
                    {isSignatureOnHoliday && (
                      <div className="mt-1.5 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-1.5 font-semibold">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>আজ/নির্বাচিত তারিখটি ছুটির দিন। অনুগ্রহ করে ক্যালেন্ডার থেকে একটি অফিশিয়াল কার্যদিবস নির্বাচন করুন।</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleSaveRecord}
                      disabled={saving || loading}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <Save size={14} />
                      <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintPreview}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      <Eye size={14} />
                      <span>প্রিন্ট প্রিভিউ</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      <Printer size={14} />
                      <span>সরাসরি প্রিন্ট</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadDocx}
                      disabled={downloadingDocx}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <Download size={14} />
                      <span>{downloadingDocx ? 'তৈরি হচ্ছে...' : 'Word (.docx)'}</span>
                    </button>
                  </div>
                </div>
              </Card>
            </div>

            {/* Right Live Printable A4 Sheet Preview */}
            <div className={showPrintPreview ? 'xl:col-span-8 w-full no-print' : 'xl:col-span-8 w-full'}>
              <TrainingBillPrintView
                data={{
                  trainingMode,
                  trainingScope,
                  departmentName,
                  locationType,
                  customLocation,
                  trainingTopic,
                  refNo,
                  refDate,
                  durationMode,
                  startDate,
                  endDate: durationMode === 'SINGLE' ? startDate : endDate,
                  workingDays: effectiveDays,
                  expenseType,
                  customExpenseLabel,
                  dailyRate,
                  signatureDate,
                  applicantName: resolvedApplicantName,
                  applicantDesignation: resolvedApplicantDesignation,
                  applicantBankId: resolvedApplicantBankId,
                  applicantFileNo: resolvedApplicantFileNo || null,
                }}
              />
            </div>
          </div>
        ) : (
          /* Saved Archive Tab */
          <Card className="p-6">
            {savedBills.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={isEn ? 'No Saved Training Bills' : 'কোনো সংরক্ষিত ট্রেইনিং বিল পাওয়া যায়নি'}
                description={
                  isEn
                    ? 'Create and save a training bill from the form tab to view it here.'
                    : 'ফরম ট্যাব থেকে নতুন ট্রেইনিং বিল তৈরি করে সংরক্ষণ করলে এখানে দেখা যাবে।'
                }
                className="py-12"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedBills.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900/40 flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle size={12} />
                          {item.trainingMode === 'ONLINE' ? 'অনলাইন ট্রেইনিং' : 'অফলাইন ট্রেইনিং'}
                        </span>
                        <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                          মোট: {toBanglaDigits(item.totalAmount)}/- ({toBanglaDigits(item.workingDays)} দিন)
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        “{item.trainingTopic}”
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{item.subjectLine}</p>

                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div>সূত্র নং: {item.refNo}</div>
                        <div>তারিখ: {formatTrainingSlashDateBn(item.signatureDate)} ইং</div>
                        <div>আবেদনকারী: {item.applicantName}</div>
                        <div>আইডি: {toBanglaDigits(item.applicantBankId)}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLoadSaved(item)}
                          className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-xs font-bold cursor-pointer"
                        >
                          ফরম লোড করুন
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePreviewSaved(item)}
                          className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-950/70 text-sky-700 dark:text-sky-300 text-xs font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Eye size={13} />
                          <span>প্রিন্ট প্রিভিউ</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(item.id)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 cursor-pointer"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Dedicated A4 Print Preview Modal */}
        {showPrintPreview && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:static print:p-0 print:bg-transparent">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col print:border-none print:shadow-none print:max-h-none print:rounded-none">
              <div className="no-print flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 shrink-0">
                <div className="flex items-center gap-2.5">
                  <Eye className="text-sky-600 dark:text-sky-400" size={20} />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      ট্রেইনিং বিল প্রিন্ট প্রিভিউ (A4 Size)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      প্রিন্ট করার আগে পুরো ডকুমেন্টের বিন্যাস যাচাই করুন (চাইলে লেখায় ক্লিক করে এডিট করা যাবে)।
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadDocx}
                    disabled={downloadingDocx}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Download size={14} />
                    <span>Word (.docx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-sm"
                  >
                    <Printer size={14} />
                    <span>প্রিন্ট / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintPreview(false)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 cursor-pointer"
                    aria-label="Close print preview"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-auto p-6 bg-slate-100/70 dark:bg-slate-950/40 print:p-0 print:bg-white print:overflow-visible">
                <TrainingBillPrintView
                  data={{
                    trainingMode,
                    trainingScope,
                    departmentName,
                    locationType,
                    customLocation,
                    trainingTopic,
                    refNo,
                    refDate,
                    durationMode,
                    startDate,
                    endDate: durationMode === 'SINGLE' ? startDate : endDate,
                    workingDays: effectiveDays,
                    expenseType,
                    customExpenseLabel,
                    dailyRate,
                    signatureDate,
                    applicantName: resolvedApplicantName,
                    applicantDesignation: resolvedApplicantDesignation,
                    applicantBankId: resolvedApplicantBankId,
                    applicantFileNo: resolvedApplicantFileNo || null,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        <ConfirmDialog
          isOpen={deleteTargetId !== null}
          title={isEn ? 'Confirm Delete Training Bill' : 'ট্রেইনিং বিল মুছে ফেলার নিশ্চিতকরণ'}
          description={
            isEn
              ? 'Are you sure you want to delete this saved training bill record?'
              : 'আপনি কি নিশ্চিত যে এই সংরক্ষিত ট্রেইনিং বিল রেকর্ডটি মুছে ফেলতে চান?'
          }
          confirmText={isEn ? 'Yes, Delete' : 'হ্যাঁ, মুছে ফেলুন'}
          cancelText={isEn ? 'Cancel' : 'বাতিল'}
          variant="danger"
          onConfirm={handleDeleteSaved}
          onCancel={() => setDeleteTargetId(null)}
        />
      </div>
    </AuthGuard>
  );
}
