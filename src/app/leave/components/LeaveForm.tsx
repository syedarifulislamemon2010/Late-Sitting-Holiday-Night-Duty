'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { User, CalendarRange, Settings, AlertCircle, FileText } from 'lucide-react';
import CalendarDatePicker from './CalendarDatePicker';
import LeaveSummaryCard from './LeaveSummaryCard';
import LeaveHistoryTable from './LeaveHistoryTable';
import { BANGLADESH_AREAS } from '../bangladesh_areas';
import { cleanDesignationForLeave } from '../hooks/useLeaveData';
import { Employee, Cell, UserSession, Leave, LeaveCategory, LeaveTypeValue } from '../types';
import {
  CASUAL_LEAVE_SUBTYPES,
  ORDINARY_LEAVE_SUBTYPES,
  getLeaveTypeShortLabel
} from '@/constants/leave';
import { LeaveDetails } from '@/lib/leave-calculator';
import { toBanglaDigits, toEnglishDigits } from '@/lib/bengali-converter';
import { useLanguage } from '@/context/LanguageContext';

interface LeaveFormProps {
  currentUser: UserSession | null;
  activeTab: 'NEW' | 'ARCHIVE' | 'CALENDAR';
  setActiveTab: (tab: 'NEW' | 'ARCHIVE' | 'CALENDAR') => void;
  isProfileUnresolved: boolean;
  cells: Cell[];
  employees: Employee[];
  selectedCellId: number | '';
  setSelectedCellId: (id: number | '') => void;
  selectedApplicantEmp: Employee | null;
  setSelectedApplicantEmp: (emp: Employee | null) => void;
  applicantName: string;
  setApplicantName: (name: string) => void;
  designation: string;
  setDesignation: (desig: string) => void;
  bankId: string;
  setBankId: (id: string) => void;
  fileNo: string;
  setFileNo: (no: string) => void;
  mobileNo: string;
  setMobileNo: (mobile: string) => void;
  cellName: string;
  setCellName: (name: string) => void;
  leaveLocation: string;
  setLeaveLocation: (loc: string) => void;
  selectedDistrict: string;
  setSelectedDistrict: (dist: string) => void;
  showValidationErrors: boolean;
  setShowValidationErrors: (show: boolean) => void;
  leaveCategory: LeaveCategory | '';
  onLeaveCategoryChange: (category: LeaveCategory | '') => void;
  leaveType: LeaveTypeValue | '';
  onLeaveTypeChange: (type: LeaveTypeValue | '') => void;
  durationMode: 'SINGLE' | 'MULTIPLE';
  setDurationMode: (mode: 'SINGLE' | 'MULTIPLE') => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  dateLimits: { min?: string; max?: string };
  isNonWorkingDay: (date: string) => boolean;
  delegateId: string;
  setDelegateId: (id: string) => void;
  eligibleCoveringOfficers: Employee[];
  isAutoBalance: boolean;
  setIsAutoBalance: (auto: boolean) => void;
  balanceLoading: boolean;
  casualTotal: number | string;
  setCasualTotal: (val: number | string) => void;
  casualUsed: number | string;
  setCasualUsed: (val: number | string) => void;
  ordinaryTotal: number | string;
  setOrdinaryTotal: (val: number | string) => void;
  ordinaryUsed: number | string;
  setOrdinaryUsed: (val: number | string) => void;
  specialTotal: number | string;
  setSpecialTotal: (val: number | string) => void;
  specialUsed: number | string;
  setSpecialUsed: (val: number | string) => void;
  leaveDetails: LeaveDetails;
  editingLeaveId: number | null;
  latestLeave: Leave | null;
  archivedLeaves: Leave[];
  onSaveToArchive: () => void;
  onLoadLeavePreview: (leave: Leave) => void;
  onEditLeave: (leave: Leave) => void;
  onDeleteLeave: (id: number) => void;
}

export default function LeaveForm({
  currentUser,
  activeTab,
  setActiveTab,
  isProfileUnresolved,
  cells,
  employees,
  selectedCellId,
  setSelectedCellId,
  selectedApplicantEmp,
  setSelectedApplicantEmp,
  applicantName,
  setApplicantName,
  designation,
  setDesignation,
  bankId,
  setBankId,
  fileNo,
  setFileNo,
  mobileNo,
  setMobileNo,
  cellName,
  setCellName,
  selectedDistrict,
  setSelectedDistrict,
  showValidationErrors,
  setShowValidationErrors,
  leaveCategory,
  onLeaveCategoryChange,
  leaveType,
  onLeaveTypeChange,
  durationMode,
  setDurationMode,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  dateLimits,
  isNonWorkingDay,
  delegateId,
  setDelegateId,
  eligibleCoveringOfficers,
  isAutoBalance,
  setIsAutoBalance,
  balanceLoading,
  casualTotal,
  setCasualTotal,
  casualUsed,
  setCasualUsed,
  ordinaryTotal,
  setOrdinaryTotal,
  ordinaryUsed,
  setOrdinaryUsed,
  specialTotal,
  setSpecialTotal,
  specialUsed,
  setSpecialUsed,
  leaveDetails,
  editingLeaveId,
  latestLeave,
  archivedLeaves,
  onSaveToArchive,
  onLoadLeavePreview,
  onEditLeave,
  onDeleteLeave,
}: LeaveFormProps) {
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';

  const toDisplayDateStr = (dateStr: string): string => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const day = parts[2].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[0];
    return `${toBanglaDigits(day)}-${toBanglaDigits(month)}-${toBanglaDigits(year)}`;
  };

  const validateAndSetTotal = (
    value: string,
    setter: (val: number | string) => void,
    currentUsed: number | string,
    setUsed: (val: number | string) => void
  ) => {
    const enVal = toEnglishDigits(value);
    const cleaned = enVal.replace(/\D/g, '');
    if (cleaned === '') {
      setter('');
      return;
    }
    const num = Math.max(0, parseInt(cleaned, 10));
    setter(num);

    const usedValStr = toEnglishDigits(String(currentUsed)).trim();
    if (usedValStr !== '-' && usedValStr !== '') {
      const usedNum = parseInt(usedValStr, 10);
      if (!isNaN(usedNum) && usedNum > num) {
        setUsed(num);
      }
    }
  };

  const validateAndSetUsed = (
    value: string,
    setter: (val: number | string) => void,
    total: number | string
  ) => {
    const enVal = toEnglishDigits(value);
    const cleaned = enVal.replace(/\D/g, '');
    if (cleaned === '') {
      setter('');
      return;
    }
    const num = Math.max(0, parseInt(cleaned, 10));

    const totalValStr = toEnglishDigits(String(total)).trim();
    if (totalValStr !== '-' && totalValStr !== '') {
      const totalNum = parseInt(totalValStr, 10);
      if (!isNaN(totalNum)) {
        if (num > totalNum) {
          setter(totalNum);
          return;
        }
      }
    }
    setter(num);
  };

  return (
    <div className="no-print xl:col-span-4 space-y-6">
      {activeTab === 'NEW' ? (
        <div className="space-y-6">
          {isProfileUnresolved && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs font-bold rounded-xl flex items-center gap-3 shadow-sm animate-pulse">
              <AlertCircle size={18} className="text-rose-600 shrink-0" />
              <p>{isEn ? 'Your officer profile was not found in the system. Please contact the system admin.' : 'আপনার কর্মকর্তা প্রোফাইল সিস্টেমে খুঁজে পাওয়া যায়নি। অনুগ্রহ করে সিস্টেম অ্যাডমিনের সাথে যোগাযোগ করুন।'}</p>
            </div>
          )}
          
          {/* Box 1: Applicant information */}
          <Card
            className="overflow-visible relative z-20"
            title={
              <span className="flex items-center gap-2">
                <User size={16} className="text-indigo-600 dark:text-indigo-400" />
                {isEn ? 'Applicant Information' : 'আবেদনকারীর তথ্য'}
              </span>
            }
          >
            <div className="space-y-3.5 text-xs font-sans">
              {currentUser?.role === 'ADMIN' && (
                <>
                  <div className="space-y-1.5 pb-2">
                    <label htmlFor="selectedCellId" className="font-bold text-indigo-700 dark:text-indigo-400 block">{isEn ? 'Select Cell / Unit:' : 'শাখা/সেল নির্বাচন করুন:'}</label>
                    <select
                      id="selectedCellId"
                      value={selectedCellId}
                      onChange={(e) => {
                        const val = e.target.value ? parseInt(e.target.value, 10) : '';
                        setSelectedCellId(val);
                        setSelectedApplicantEmp(null);
                        setApplicantName('');
                        setDesignation('');
                        setBankId('');
                        setFileNo('');
                        setMobileNo('');
                        setCellName('');
                        setDelegateId('');
                      }}
                      className="w-full px-3 py-2 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 rounded-xl outline-none focus:border-indigo-500 font-bold cursor-pointer text-indigo-900 dark:text-indigo-300"
                    >
                      <option value="">{isEn ? 'Select Cell / Unit...' : 'শাখা/সেল নির্বাচন করুন...'}</option>
                      {cells.map(cell => (
                        <option key={cell.id} value={cell.id}>{cell.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5 pb-2 border-b border-dashed border-indigo-100 dark:border-indigo-950">
                    <label htmlFor="selectedEmployeeId" className="font-bold text-indigo-700 dark:text-indigo-400 block">{isEn ? 'Select Applicant Officer:' : 'আবেদনকারী কর্মকর্তা নির্বাচন:'}</label>
                    <select
                      id="selectedEmployeeId"
                      value={selectedApplicantEmp?.id || ''}
                      disabled={!selectedCellId}
                      onChange={(e) => {
                        const empId = e.target.value;
                        const emp = employees.find(emp => String(emp.id) === empId);
                        if (emp) {
                          setSelectedApplicantEmp(emp);
                          setApplicantName((emp.name || '').replace(/^জনাব\s+/, ''));
                          setDesignation(cleanDesignationForLeave(emp.designation));
                          setBankId(emp.bankId || '');
                          setFileNo(emp.fileNo || '');
                          setMobileNo(emp.mobile || '');
                          if (emp.cell && emp.cell.name) {
                            setCellName(emp.cell.name);
                          }
                          setDelegateId('');
                        } else {
                          setSelectedApplicantEmp(null);
                          setApplicantName('');
                          setDesignation('');
                          setBankId('');
                          setFileNo('');
                          setMobileNo('');
                          setCellName('');
                          setDelegateId('');
                        }
                      }}
                      className="w-full px-3 py-2 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 rounded-xl outline-none focus:border-indigo-500 font-bold cursor-pointer text-indigo-900 dark:text-indigo-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="">{isEn ? 'Select Officer...' : 'কর্মকর্তা নির্বাচন করুন...'}</option>
                      {employees
                        .filter(emp => selectedCellId ? emp.cellId === selectedCellId : true)
                        .map(emp => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} ({cleanDesignationForLeave(emp.designation)})
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              )}

              {/* Readonly/Editable fields */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="applicantName" className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Name:' : 'নাম:'}</label>
                  <input
                    id="applicantName"
                    type="text"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="আবেদনকারীর নাম"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="designation" className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Designation:' : 'পদবী:'}</label>
                  <input
                    id="designation"
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="পদবী"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="bankId" className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Bank ID:' : 'ব্যাংক আইডি:'}</label>
                  <input
                    id="bankId"
                    type="text"
                    value={bankId}
                    onChange={(e) => setBankId(e.target.value)}
                    placeholder="ব্যাংক আইডি"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="fileNo" className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'File No:' : 'নথি নম্বর (File No):'}</label>
                  <input
                    id="fileNo"
                    type="text"
                    value={fileNo}
                    onChange={(e) => setFileNo(e.target.value)}
                    placeholder="নথি নম্বর"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="cellName" className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Cell / Unit:' : 'শাখা/সেল:'}</label>
                  <input
                    id="cellName"
                    type="text"
                    value={cellName}
                    onChange={(e) => setCellName(e.target.value)}
                    placeholder="শাখা/সেল"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="mobileNo" className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Mobile No:' : 'মোবাইল নম্বর:'}</label>
                  <input
                    id="mobileNo"
                    type="text"
                    value={mobileNo}
                    onChange={(e) => setMobileNo(e.target.value)}
                    placeholder="০১XXXXXXXXX"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none focus:border-indigo-500 font-semibold font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="selectedDistrict" className="font-bold text-slate-700 dark:text-slate-300 block">{isEn ? 'Stay Location During Leave (District):' : 'ছুটিতে থাকাকালীন অবস্থান (জেলা):'}</label>
                <select
                  id="selectedDistrict"
                  value={selectedDistrict}
                  onChange={(e) => {
                    setSelectedDistrict(e.target.value);
                    if (e.target.value) {
                      setShowValidationErrors(false);
                    }
                  }}
                  className={`w-full px-3 py-2 border rounded-xl outline-none font-bold cursor-pointer transition-all ${
                    !selectedDistrict && showValidationErrors
                      ? 'border-red-500 focus:border-red-500 bg-red-50/50 dark:bg-red-950/20 text-red-900 dark:text-red-300'
                      : 'border-slate-200 dark:border-slate-800 focus:border-indigo-500 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <option value="">{isEn ? 'Select District...' : 'জেলা নির্বাচন করুন...'}</option>
                  {Object.entries(BANGLADESH_AREAS).map(([division, { districts }]) => (
                    <optgroup key={division} label={division}>
                      {Object.keys(districts).map(districtName => (
                        <option key={districtName} value={districtName}>{districtName}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          {/* Box 2: Leave dates and details */}
          <Card
            className="overflow-visible relative z-30"
            title={
              <span className="flex items-center gap-2">
                <CalendarRange size={16} className="text-indigo-600 dark:text-indigo-400" />
                {isEn ? 'Leave Duration & Type' : 'ছুটির সময়কাল ও ধরণ'}
              </span>
            }
          >
            <div className="space-y-3.5 text-xs font-sans">
              <div className="space-y-1">
                <label htmlFor="leaveCategory" className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Leave Category:' : 'ছুটির ধরণ:'}</label>
                <select
                  id="leaveCategory"
                  value={leaveCategory}
                  onChange={(e) => onLeaveCategoryChange(e.target.value as LeaveCategory | '')}
                  className={`w-full px-3 py-2 border rounded-xl outline-none font-bold cursor-pointer transition-all ${
                    !leaveCategory && showValidationErrors
                      ? 'border-red-500 focus:border-red-500 bg-red-50/50 dark:bg-red-950/20 text-red-900 dark:text-red-300'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 focus:border-indigo-500'
                  }`}
                >
                  <option value="">{isEn ? 'Select Leave Category...' : 'ছুটির ধরণ নির্বাচন করুন...'}</option>
                  <option value="CL">{isEn ? 'Casual Leave (C/L)' : 'নৈমিত্তিক ছুটি (C/L)'}</option>
                  <option value="OL">{isEn ? 'Ordinary Leave (O/L)' : 'সাধারণ ছুটি (O/L)'}</option>
                </select>
              </div>

              {leaveCategory && (
                <div className="space-y-1">
                  <label htmlFor="leaveType" className="font-bold text-slate-700 dark:text-slate-300">
                    {leaveCategory === 'CL' ? (isEn ? 'Casual Leave Type:' : 'নৈমিত্তিক ছুটির ধরণ:') : (isEn ? 'Ordinary Leave Type:' : 'সাধারণ ছুটির ধরণ:')}
                  </label>
                  <select
                    id="leaveType"
                    value={leaveType}
                    onChange={(e) => onLeaveTypeChange(e.target.value as LeaveTypeValue | '')}
                    className={`w-full px-3 py-2 border rounded-xl outline-none font-bold cursor-pointer transition-all ${
                      !leaveType && showValidationErrors
                        ? 'border-red-500 focus:border-red-500 bg-red-50/50 dark:bg-red-950/20 text-red-900 dark:text-red-300'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 focus:border-indigo-500'
                    }`}
                  >
                    <option value="">
                      {leaveCategory === 'CL' ? (isEn ? 'Select Casual Leave Type...' : 'নৈমিত্তিক ছুটির উপ-ধরণ নির্বাচন করুন...') : (isEn ? 'Select Ordinary Leave Type...' : 'সাধারণ ছুটির উপ-ধরণ নির্বাচন করুন...')}
                    </option>
                    {(leaveCategory === 'CL' ? CASUAL_LEAVE_SUBTYPES : ORDINARY_LEAVE_SUBTYPES).map((opt) => (
                      <option key={opt.value} value={opt.value}>{isEn ? getLeaveTypeShortLabel(opt.value, 'en') : opt.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Duration Mode Radio Toggle */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 block">{isEn ? 'Leave Duration Mode:' : 'ছুটির ব্যপ্তিকাল:'}</label>
                <div className="flex gap-4 p-1 bg-slate-100 dark:bg-slate-900/60 rounded-xl p-1.5 border border-slate-200/60 dark:border-slate-800">
                  <label className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg cursor-pointer text-xs font-bold transition-all ${
                    durationMode === 'SINGLE' 
                      ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs' 
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}>
                    <input 
                      type="radio" 
                      name="durationMode" 
                      value="SINGLE" 
                      checked={durationMode === 'SINGLE'} 
                      onChange={() => {
                        setDurationMode('SINGLE');
                        setEndDate(startDate);
                      }} 
                      className="hidden" 
                    />
                    <span>{isEn ? 'Single Day (1 Day)' : '১ দিন (Single Day)'}</span>
                  </label>
                  
                  <label className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg cursor-pointer text-xs font-bold transition-all ${
                    durationMode === 'MULTIPLE' 
                      ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs' 
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}>
                    <input 
                      type="radio" 
                      name="durationMode" 
                      value="MULTIPLE" 
                      checked={durationMode === 'MULTIPLE'} 
                      onChange={() => setDurationMode('MULTIPLE')} 
                      className="hidden" 
                    />
                    <span>{isEn ? 'Multiple Days' : 'একাধিক দিন (Multiple Days)'}</span>
                  </label>
                </div>
              </div>

              {/* Date Pickers */}
              {durationMode === 'SINGLE' ? (
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Leave Date:' : 'ছুটির তারিখ:'}</label>
                  <CalendarDatePicker 
                    value={startDate}
                    onChange={(d) => {
                      setStartDate(d);
                      setEndDate(d);
                    }}
                    isNonWorkingDay={isNonWorkingDay}
                    toBanglaDigits={toBanglaDigits}
                    minDate={dateLimits.min}
                    maxDate={dateLimits.max}
                    placeholder={isEn ? 'Select leave date...' : 'ছুটির তারিখ নির্বাচন...'}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Start Date:' : 'শুরুর তারিখ:'}</label>
                    <CalendarDatePicker 
                      value={startDate}
                      onChange={setStartDate}
                      isNonWorkingDay={isNonWorkingDay}
                      toBanglaDigits={toBanglaDigits}
                      minDate={dateLimits.min}
                      maxDate={dateLimits.max}
                      placeholder={isEn ? 'Select start date...' : 'শুরুর তারিখ নির্বাচন...'}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'End Date:' : 'শেষের তারিখ:'}</label>
                    <CalendarDatePicker 
                      value={endDate}
                      onChange={setEndDate}
                      isNonWorkingDay={isNonWorkingDay}
                      toBanglaDigits={toBanglaDigits}
                      minDate={startDate || dateLimits.min}
                      maxDate={dateLimits.max}
                      disabled={!startDate}
                      placeholder={isEn ? 'Select end date...' : 'শেষের তারিখ নির্বাচন...'}
                    />
                  </div>
                </div>
              )}

              {/* Delegate Officer dropdown */}
              <div className="space-y-1">
                <label htmlFor="delegateId" className="font-bold text-slate-700 dark:text-slate-300">{isEn ? 'Covering / Relieving Officer:' : 'ছুটিতে দায়িত্ব পালনকারী কর্মকর্তা:'}</label>
                <select
                  id="delegateId"
                  value={delegateId}
                  onChange={(e) => {
                    setDelegateId(e.target.value);
                    if (e.target.value) {
                      setShowValidationErrors(false);
                    }
                  }}
                  className={`w-full px-3 py-2 border rounded-xl outline-none font-bold cursor-pointer transition-all ${
                    eligibleCoveringOfficers.length > 0 && !delegateId && showValidationErrors
                      ? 'border-red-500 focus:border-red-500 bg-red-50/50 dark:bg-red-950/20 text-red-900 dark:text-red-300'
                      : 'border-slate-200 dark:border-slate-800 focus:border-indigo-500 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <option value="">{isEn ? 'Select Covering Officer...' : 'দায়িত্বপ্রাপ্ত কর্মকর্তা নির্বাচন করুন...'}</option>
                  {eligibleCoveringOfficers.map((emp: Employee) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({cleanDesignationForLeave(emp.designation)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          {/* Box 3: editable balance grid */}
          <Card
            className="overflow-visible relative z-10"
            title={
              <span className="flex items-center gap-2">
                <Settings size={16} className="text-indigo-600 dark:text-indigo-400" />
                {isEn ? 'Leave Balance Sheet Editor' : 'ছুটির ব্যালেন্স শিট এডিটর'}
              </span>
            }
          >
            <div className="space-y-3.5 text-xs font-sans">
              <div className="bg-gradient-to-r from-indigo-50/40 to-teal-50/40 dark:from-indigo-950/20 dark:to-teal-950/20 border border-indigo-100/50 dark:border-indigo-900/30 rounded-xl p-3 flex flex-col gap-2 transition-all">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">🔄</span>
                    <h4 className="font-bold text-indigo-900 dark:text-indigo-300 text-sm">{isEn ? 'Auto Balance Tracking' : 'অটো ব্যালেন্স ট্র্যাকিং'}</h4>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsAutoBalance(!isAutoBalance)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${isAutoBalance ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isAutoBalance ? 'translate-x-4.5' : 'translate-x-1'}`} style={{ transform: isAutoBalance ? 'translateX(18px)' : 'translateX(4px)' }} />
                  </button>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">{isEn ? 'Leave balance is automatically calculated using the applicant Bank ID.' : 'আবেদনকারীর ব্যাংক আইডি অনুযায়ী স্বয়ংক্রিয়ভাবে ভোগকৃত ছুটি হিসাব করা হয়েছে'}</p>
                {balanceLoading && (
                  <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                    <div className="h-full bg-indigo-500 w-1/3 rounded animate-pulse" />
                  </div>
                )}
              </div>

              {/* Row 1 Casual leaves config */}
              <div className="p-3 bg-indigo-50/20 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-extrabold text-indigo-900 dark:text-indigo-400">{isEn ? 'Casual Leave (C/L) Balance:' : 'নৈমিত্তিক ছুটি ব্যালেন্স:'}</p>
                  {(() => {
                    const tNum = parseInt(toEnglishDigits(String(casualTotal ?? '')), 10);
                    const uNum = parseInt(toEnglishDigits(String(casualUsed ?? '')), 10);
                    const rem = isNaN(tNum) || isNaN(uNum) ? '-' : Math.max(0, tNum - uNum);
                    return (
                      <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                        rem === 0
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      }`}>
                        {isEn ? `Remaining: ${rem === '-' ? '-' : rem} day(s)` : `অবশিষ্ট: ${rem === '-' ? '-' : toBanglaDigits(rem)} দিন`}
                      </span>
                    );
                  })()}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="casualTotal" className="text-xs text-slate-500 dark:text-slate-300 font-bold">{isEn ? 'Entitled:' : 'প্রাপ্তব্য:'}</label>
                    <input 
                      id="casualTotal"
                      type="text" 
                      value={casualTotal}
                      onChange={(e) => validateAndSetTotal(e.target.value, setCasualTotal, casualUsed, setCasualUsed)}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded outline-none font-bold focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="casualUsed" className="text-xs text-slate-500 dark:text-slate-300 font-bold">{isEn ? 'Used (Previous):' : 'ভোগকৃত (আগের):'}</label>
                    <input 
                      id="casualUsed"
                      type="text" 
                      value={casualUsed}
                      onChange={(e) => validateAndSetUsed(e.target.value, setCasualUsed, casualTotal)}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded outline-none font-bold focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2 Earned leaves config */}
              <div className="p-3 bg-teal-50/20 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/50 rounded-xl space-y-2">
                <p className="font-extrabold text-teal-900 dark:text-teal-400">{isEn ? 'Ordinary Leave (O/L) Balance:' : 'সাধারণ ছুটি ব্যালেন্স:'}</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="ordinaryTotal" className="text-xs text-slate-500 dark:text-slate-300 font-bold">{isEn ? 'Entitled:' : 'প্রাপ্তব্য:'}</label>
                    <input 
                      id="ordinaryTotal"
                      type="text" 
                      value={ordinaryTotal}
                      onChange={(e) => validateAndSetTotal(e.target.value, setOrdinaryTotal, ordinaryUsed, setOrdinaryUsed)}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded outline-none font-bold focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ordinaryUsed" className="text-xs text-slate-500 dark:text-slate-300 font-bold">{isEn ? 'Used:' : 'ভোগকৃত:'}</label>
                    <input 
                      id="ordinaryUsed"
                      type="text" 
                      value={ordinaryUsed}
                      onChange={(e) => validateAndSetUsed(e.target.value, setOrdinaryUsed, ordinaryTotal)}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded outline-none font-bold focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Row 3 Special leaves config */}
              <div className="p-3 bg-purple-50/20 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/50 rounded-xl space-y-2">
                <p className="font-extrabold text-purple-900 dark:text-purple-400">{isEn ? 'Special Leave Balance:' : 'বিশেষ ছুটি ব্যালেন্স:'}</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="specialTotal" className="text-xs text-slate-500 dark:text-slate-300 font-bold">{isEn ? 'Entitled:' : 'প্রাপ্তব্য:'}</label>
                    <input 
                      id="specialTotal"
                      type="text" 
                      value={specialTotal}
                      onChange={(e) => validateAndSetTotal(e.target.value, setSpecialTotal, specialUsed, setSpecialUsed)}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded outline-none font-bold focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="specialUsed" className="text-xs text-slate-500 dark:text-slate-300 font-bold">{isEn ? 'Used:' : 'ভোগকৃত:'}</label>
                    <input 
                      id="specialUsed"
                      type="text" 
                      value={specialUsed}
                      onChange={(e) => validateAndSetUsed(e.target.value, setSpecialUsed, specialTotal)}
                      className="w-full px-2 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded outline-none font-bold focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Box 4: Sandwich leave details display */}
          <LeaveSummaryCard 
            leaveDetails={leaveDetails} 
            leaveType={leaveType} 
            toBanglaDigits={toBanglaDigits} 
          />

          {/* Save or Update Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={onSaveToArchive}
              disabled={isProfileUnresolved}
              className={`w-full py-3.5 px-4 rounded-xl text-xs font-bold text-white transition-all shadow-md text-center hover:scale-[1.01] active:scale-[0.99] ${
                isProfileUnresolved
                  ? 'bg-slate-400 cursor-not-allowed shadow-none hover:scale-100'
                  : editingLeaveId 
                    ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/10 hover:shadow-amber-500/20 cursor-pointer' 
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/10 hover:shadow-indigo-500/20 cursor-pointer'
              }`}
            >
              {editingLeaveId ? (isEn ? 'Update Archive' : 'আর্কাইভ আপডেট করুন (Update)') : (isEn ? 'Save to Archive' : 'আর্কাইভে সংরক্ষণ করুন (Save)')}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Latest Application Box */}
          {latestLeave ? (
            <div className="glass-card p-4 rounded-2xl border border-indigo-150 dark:border-indigo-950 bg-indigo-50/5">
              <div className="flex justify-between items-center mb-2.5 border-b border-indigo-100/50 dark:border-indigo-950/50 pb-2">
                <h4 className="font-extrabold text-indigo-950 dark:text-indigo-400 text-xs flex items-center gap-1.5">
                  <FileText size={14} className="text-indigo-600" />
                  {isEn ? 'Latest Leave Application' : 'লাস্ট বা লেটেস্ট এপ্লিকেশন (সর্বশেষ আবেদন)'}
                </h4>
                <span className="text-xs bg-indigo-100 dark:bg-indigo-950 text-indigo-850 dark:text-indigo-300 px-2 py-0.5 rounded-full font-bold">
                  {toDisplayDateStr(latestLeave.applicationDate)}
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 space-y-1.5 mb-3 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <p>{isEn ? 'Leave Type:' : 'ছুটির ধরণ:'} <span className="font-bold text-slate-900 dark:text-slate-100">
                  {getLeaveTypeShortLabel(latestLeave.leaveType, lang)}
                </span></p>
                <p>{isEn ? 'Duration:' : 'সময়কাল:'} <span className="font-bold text-slate-900 dark:text-slate-100">{isEn ? `${latestLeave.startDate} to ${latestLeave.endDate}` : `${toDisplayDateStr(latestLeave.startDate)} হতে ${toDisplayDateStr(latestLeave.endDate)}`}</span></p>
                <p>{isEn ? 'Leave Days:' : 'ভোগকৃত ছুটি দিন:'} <span className="font-bold text-slate-900 dark:text-slate-100">{formatNumber(
                  latestLeave.startDate === latestLeave.endDate ? 1 : 
                  Math.round((new Date(latestLeave.endDate).getTime() - new Date(latestLeave.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
                )} {isEn ? 'day(s)' : 'দিন'}</span></p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onLoadLeavePreview(latestLeave)}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all text-center cursor-pointer shadow-sm shadow-indigo-500/10 hover:shadow-md hover:scale-[1.02] active:scale-[0.98]"
                >
                  {isEn ? 'Preview from Archive' : 'আর্কাইভ থেকে প্রিভিউ দেখুন'}
                </button>
                <button
                  type="button"
                  onClick={() => onEditLeave(latestLeave)}
                  className="py-2 px-4 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold transition-all text-center cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-[0.98]"
                >
                  {isEn ? 'Edit' : 'এডিট করুন'}
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-card p-6 text-center rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50">
              <p className="text-xs text-slate-500 font-bold">{isEn ? 'No previous application found.' : 'কোনো পূর্ববর্তী আবেদন পাওয়া যায়নি।'}</p>
            </div>
          )}

          {/* Past Applications List */}
          <LeaveHistoryTable 
            archivedLeaves={archivedLeaves} 
            toBanglaDigits={toBanglaDigits}
            toDisplayDateStr={toDisplayDateStr}
            handleLoadLeavePreview={onLoadLeavePreview}
            handleEditLeave={onEditLeave}
            handleDeleteLeave={onDeleteLeave}
          />
        </div>
      )}
    </div>
  );
}
