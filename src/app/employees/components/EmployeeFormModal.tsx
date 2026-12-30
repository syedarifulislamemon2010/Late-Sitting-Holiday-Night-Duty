'use client';

import React from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Cell, Employee } from '../types';
import { STRICT_DESIGNATIONS, getDesignationDetails } from '@/constants/designations';
import { formatFileNoToBangla } from '@/lib/file-no-helper';
import { useLanguage } from '@/context/LanguageContext';

interface EmployeeFormState {
  name: string;
  nameEn: string;
  designation: string;
  designationEn: string;
  designationShort: string;
  bankId: string;
  fileNo: string;
  fileNoBn: string;
  mobile: string;
  cellId: string;
}

interface EmployeeFormModalProps {
  isOpen: boolean;
  editingEmp: Employee | null;
  empForm: EmployeeFormState;
  setEmpForm: React.Dispatch<React.SetStateAction<EmployeeFormState>>;
  formSelectableCells: Cell[];
  isSelfEditingOnly: boolean;
  isCellLocked?: boolean;
  errorMessage: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function EmployeeFormModal({
  isOpen,
  editingEmp,
  empForm,
  setEmpForm,
  formSelectableCells,
  isSelfEditingOnly,
  isCellLocked = false,
  errorMessage,
  onClose,
  onSubmit
}: EmployeeFormModalProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  if (!isOpen) return null;

  const isCellDisabled = isSelfEditingOnly || isCellLocked;

  const handleDesignationChange = (bnDesignation: string) => {
    const details = getDesignationDetails(bnDesignation);
    setEmpForm((prev) => ({
      ...prev,
      designation: bnDesignation,
      designationEn: details.en || prev.designationEn,
      designationShort: details.short || prev.designationShort,
    }));
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emp-form-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <h3 id="emp-form-title" className="font-bold text-slate-850 dark:text-slate-100 text-base">
            {editingEmp ? (isEn ? 'Edit Officer Info' : 'কর্মকর্তার তথ্য সম্পাদনা') : (isEn ? 'Add New Officer' : 'নতুন কর্মকর্তা যোগ করুন')}
          </h3>
          <button 
            type="button"
            onClick={onClose} 
            aria-label={isEn ? 'Close modal' : 'মডাল বন্ধ করুন'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-950/30 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle size={14} />
              {errorMessage}
            </div>
          )}

          {/* 1. English Name First */}
          <div className="space-y-1.5">
            <label htmlFor="emp_nameEn" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Name in English' : 'ইংরেজি নাম (Name in English)'}</label>
            <input
              id="emp_nameEn"
              type="text"
              placeholder={isEn ? 'e.g., Md. Ashraful Islam' : 'যেমন: Md. Ashraful Islam'}
              value={empForm.nameEn}
              onChange={(e) => setEmpForm({ ...empForm, nameEn: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-sans"
            />
          </div>

          {/* 2. Bangla Name Second */}
          <div className="space-y-1.5">
            <label htmlFor="emp_name" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Name in Bangla *' : 'বাংলা নাম (Name in Bangla) *'}</label>
            <input
              id="emp_name"
              type="text"
              required
              placeholder={isEn ? 'e.g., জনাব মোঃ আশরাফুল ইসলাম' : 'যেমন: জনাব মোঃ আশরাফুল ইসলাম'}
              value={empForm.name}
              onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
            />
          </div>

          {/* 3. Designation (Bangla) */}
          <div className="space-y-1.5">
            <label htmlFor="emp_designation" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Designation (Bangla) *' : 'পদবী (বাংলা) *'}</label>
            <select
              id="emp_designation"
              value={empForm.designation}
              disabled={isSelfEditingOnly}
              onChange={(e) => handleDesignationChange(e.target.value)}
              className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 ${isSelfEditingOnly ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-900/60' : ''}`}
            >
              {STRICT_DESIGNATIONS.map((desig) => (
                <option key={desig} value={desig}>
                  {isEn ? `${getDesignationDetails(desig).en} (${desig})` : desig}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Designation in English & Short Form (Auto-filled from Bangla designation) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="emp_designationEn" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Designation (English)' : 'ইংরেজি পদবী (Designation in English)'}</label>
              <input
                id="emp_designationEn"
                type="text"
                placeholder={isEn ? 'e.g., Senior Officer-IT' : 'যেমন: Senior Officer-IT'}
                value={empForm.designationEn}
                disabled={isSelfEditingOnly}
                onChange={(e) => setEmpForm({ ...empForm, designationEn: e.target.value })}
                className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-sans ${isSelfEditingOnly ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-900/60' : ''}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="emp_designationShort" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Short Form' : 'পদবী শর্ট ফর্ম'}</label>
              <input
                id="emp_designationShort"
                type="text"
                placeholder={isEn ? 'e.g., SO-IT' : 'যেমন: SO-IT'}
                value={empForm.designationShort}
                disabled={isSelfEditingOnly}
                onChange={(e) => setEmpForm({ ...empForm, designationShort: e.target.value })}
                className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm font-bold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-sans ${isSelfEditingOnly ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-900/60' : ''}`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="emp_bankId" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Bank ID *' : 'ব্যাংক আইডি *'}</label>
            <input
              id="emp_bankId"
              type="text"
              required
              disabled={isSelfEditingOnly}
              placeholder={isEn ? 'e.g., 026799' : 'যেমন: 026799'}
              value={empForm.bankId}
              onChange={(e) => setEmpForm({ ...empForm, bankId: e.target.value })}
              className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 tabular-nums ${isSelfEditingOnly ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-900/60' : ''}`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="emp_fileNo" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {isEn ? 'File No (English)' : 'নথি নম্বর (ইংরেজি)'}
              </label>
              <input
                id="emp_fileNo"
                type="text"
                disabled={isSelfEditingOnly}
                placeholder={isEn ? 'e.g., SO(Com)-026799 (Optional)' : 'যেমন: SO(Com)-026799 (ঐচ্ছিক)'}
                value={empForm.fileNo}
                onChange={(e) => {
                  const nextFileNo = e.target.value;
                  setEmpForm({
                    ...empForm,
                    fileNo: nextFileNo,
                    fileNoBn: formatFileNoToBangla(nextFileNo),
                  });
                }}
                className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-mono ${isSelfEditingOnly ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-900/60' : ''}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="emp_fileNoBn" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {isEn ? 'File No (Bangla)' : 'নথি নম্বর (বাংলা)'}
              </label>
              <input
                id="emp_fileNoBn"
                type="text"
                disabled={isSelfEditingOnly}
                placeholder="যেমন: এসও(কম)-১৪৫১৯"
                value={empForm.fileNoBn}
                onChange={(e) => setEmpForm({ ...empForm, fileNoBn: e.target.value })}
                className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-sans ${isSelfEditingOnly ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-900/60' : ''}`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="emp_mobile" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Mobile No.' : 'মোবাইল নম্বর'}</label>
            <input
              id="emp_mobile"
              type="text"
              placeholder={isEn ? 'e.g., 017XXXXXXXX' : 'যেমন: 017XXXXXXXX'}
              value={empForm.mobile || ''}
              onChange={(e) => setEmpForm({ ...empForm, mobile: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-sans tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="emp_cellId" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{isEn ? 'Select Cell *' : 'সেল সিলেক্ট করুন *'}</label>
            <select
              id="emp_cellId"
              value={empForm.cellId}
              disabled={isCellDisabled}
              onChange={(e) => setEmpForm({ ...empForm, cellId: e.target.value })}
              className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-bold ${isCellDisabled ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-900/60' : ''}`}
            >
              {formSelectableCells.map((c) => (
                <option key={c.id} value={c.id.toString()}>{c.name}</option>
              ))}
            </select>
            {isCellLocked && !isSelfEditingOnly && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {isEn ? 'You can only add officers to your own cell (cell cannot be changed).' : 'আপনি শুধুমাত্র আপনার নিজ সেলেই কর্মকর্তা যুক্ত করতে পারবেন (সেল পরিবর্তন করা যাবে না)।'}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Cancel form' : 'ফর্ম বাতিল করুন'}
              className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isEn ? 'Cancel' : 'বাতিল'}
            </button>
            <button
              type="submit"
              aria-label={isEn ? 'Save officer' : 'কর্মকর্তা সংরক্ষণ করুন'}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm shadow-indigo-500/20 cursor-pointer"
            >
              {isEn ? 'Save' : 'সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
