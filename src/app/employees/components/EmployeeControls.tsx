'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Users, 
  Building2, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Printer, 
  Plus, 
  Loader2,
  CheckSquare,
  Square,
  ChevronDown,
  X
} from 'lucide-react';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { useLanguage } from '@/context/LanguageContext';
import { Cell } from '../types';

interface EmployeeControlsProps {
  activeTab: 'employees' | 'cells';
  setActiveTab: (tab: 'employees' | 'cells') => void;
  isAdminOrAdminCell: boolean;
  canMultiSelectCells: boolean;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  cellFilter: string;
  setCellFilter: (filter: string) => void;
  selectedCellIds: number[];
  toggleCellSelection: (cellId: number) => void;
  selectAllCellsForPrint: () => void;
  clearMultiCellSelection: () => void;
  cells: Cell[];
  showAdvancedFilters: boolean;
  setShowAdvancedFilters: (show: boolean) => void;
  filterDesignation: string;
  filterPhoneStatus: string;
  filterBankIdStatus: string;
  filterFileNoStatus: string;
  generating: boolean;
  exportEmployeesToCSV: () => void;
  handlePrintPreview: () => void;
  handleDirectPrint: () => void;
  onOpenBulkEmpModal: () => void;
  onOpenNewEmpModal: () => void;
  canCreateEmployee: boolean;
  canBulkImport?: boolean;
}

export default function EmployeeControls({
  activeTab,
  setActiveTab,
  isAdminOrAdminCell,
  canMultiSelectCells,
  searchQuery,
  setSearchQuery,
  cellFilter,
  setCellFilter,
  selectedCellIds,
  toggleCellSelection,
  selectAllCellsForPrint,
  clearMultiCellSelection,
  cells,
  showAdvancedFilters,
  setShowAdvancedFilters,
  filterDesignation,
  filterPhoneStatus,
  filterBankIdStatus,
  filterFileNoStatus,
  generating,
  exportEmployeesToCSV,
  handlePrintPreview,
  handleDirectPrint,
  onOpenBulkEmpModal,
  onOpenNewEmpModal,
  canCreateEmployee,
  canBulkImport = true
}: EmployeeControlsProps) {
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';
  const [isMultiCellOpen, setIsMultiCellOpen] = useState(false);
  const multiCellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (multiCellRef.current && !multiCellRef.current.contains(e.target as Node)) {
        setIsMultiCellOpen(false);
      }
    };
    if (isMultiCellOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMultiCellOpen]);

  const isPrintDisabled =
    cellFilter === 'select' || (cellFilter === 'multi' && selectedCellIds.length === 0);

  const hasActiveFilters = 
    filterDesignation !== 'ALL' || 
    filterPhoneStatus !== 'ALL' || 
    filterBankIdStatus !== 'ALL' || 
    filterFileNoStatus !== 'ALL';

  return (
    <div className="space-y-4">
      {/* Page Title & Tabs Toggler */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="app-page-title text-slate-800 dark:text-slate-100 font-sans tracking-wide">{isEn ? 'Employee & Cell Directory' : 'কর্মকর্তা ও সেল ডিরেক্টরি'}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">{isEn ? 'Officers and Cell Management Panel.' : 'কর্মকর্তাবৃন্দ এবং সেল (Cell) ম্যানেজমেন্ট প্যানেল।'}</p>
        </div>
        
        {isAdminOrAdminCell && (
          <div className="flex bg-slate-200/60 dark:bg-slate-800/60 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800/80 self-start md:self-auto shadow-inner">
            <button
              type="button"
              onClick={() => setActiveTab('employees')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'employees' 
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Users size={14} />
              {isEn ? 'Employees' : 'কর্মকর্তাবৃন্দ'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cells')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'cells' 
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Building2 size={14} />
              {isEn ? 'Cells' : 'সেলসমূহ'}
            </button>
          </div>
        )}
      </div>

      {activeTab === 'employees' && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-4 rounded-2xl">
          <div className="flex flex-1 flex-col sm:flex-row gap-3">
            {/* Search Bar */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                placeholder={isEn ? 'Search by name, designation, Bank ID or File No...' : 'কর্মকর্তার নাম, পদবী, ব্যাংক আইডি বা নথি নং দিয়ে খুঁজুন...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/30 text-xs focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
              />
            </div>
            
            {/* Cell Selector Filter (Admin, Admin Cell, In-charge, Additional Duty) */}
            {canMultiSelectCells && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={cellFilter}
                  onChange={(e) => setCellFilter(e.target.value)}
                  className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-indigo-500 font-bold cursor-pointer"
                >
                  <option value="select">{isEn ? 'Select Cell' : 'সিলেক্ট করুন (Select Cell)'}</option>
                  <option value="all">{isEn ? 'All Cells Officers' : 'সকল সেলের কর্মকর্তা (All Cells)'}</option>
                  {isAdminOrAdminCell && (
                    <option value="executives">{isEn ? 'Executives' : 'নির্বাহী কর্মকর্তা (Executives)'}</option>
                  )}
                  {cellFilter === 'multi' && (
                    <option value="multi">
                      {isEn ? `Multiple Cells (${selectedCellIds.length} selected)` : `একাধিক সেল (${toBanglaDigits(selectedCellIds.length)}টি নির্বাচিত)`}
                    </option>
                  )}
                  {cells.map(c => (
                    <option key={c.id} value={c.id.toString()}>{c.name}</option>
                  ))}
                </select>

                {/* Multi-Cell Picker Popover */}
                <div className="relative" ref={multiCellRef}>
                  <button
                    type="button"
                    onClick={() => setIsMultiCellOpen(prev => !prev)}
                    className={`h-10 flex items-center gap-1.5 px-3.5 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      selectedCellIds.length > 1 || isMultiCellOpen
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-700 dark:text-indigo-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <CheckSquare size={14} />
                    <span>
                      {selectedCellIds.length > 0
                        ? (isEn ? `Multi-Cell (${selectedCellIds.length})` : `একাধিক সেল (${toBanglaDigits(selectedCellIds.length)}টি)`)
                        : (isEn ? 'Select Multiple Cells' : 'একাধিক সেল বাছাই')}
                    </span>
                    <ChevronDown size={14} className={`transition-transform ${isMultiCellOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isMultiCellOpen && (
                    <div className="absolute left-0 sm:right-0 sm:left-auto top-12 z-40 w-72 sm:w-80 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-3 space-y-2.5">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                          {isEn ? 'Select Cells to View / Print' : 'প্রিন্ট/দেখার জন্য সেল নির্বাচন করুন'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsMultiCellOpen(false)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                          aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={selectAllCellsForPrint}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold cursor-pointer"
                        >
                          {isEn ? 'Select All' : 'সবগুলো নির্বাচন'}
                        </button>
                        <button
                          type="button"
                          onClick={clearMultiCellSelection}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold cursor-pointer"
                        >
                          {isEn ? 'Clear' : 'মুছে ফেলুন'}
                        </button>
                      </div>

                      <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                        {cells.map((cell) => {
                          const orderIdx = selectedCellIds.indexOf(cell.id);
                          const checked = orderIdx !== -1;
                          return (
                            <button
                              key={cell.id}
                              type="button"
                              onClick={() => toggleCellSelection(cell.id)}
                              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-indigo-50/80 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {checked ? (
                                <CheckSquare size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                              ) : (
                                <Square size={15} className="text-slate-400 shrink-0" />
                              )}
                              <span className="truncate flex-1">{cell.name}</span>
                              {checked && (
                                <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold shrink-0">
                                  {formatNumber(orderIdx + 1)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                        {isEn ? 'Selecting 1 cell prints only that cell; selecting multiple prints them together in selection order.' : '১টি সেল নিলে শুধু সেটিই এবং একাধিক সেল নিলে একসাথে প্রিন্ট প্রিভিউতে দেখাবে।'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Advanced Filter Toggle Button */}
            <button
              type="button"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`h-10 flex items-center justify-center gap-1.5 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                showAdvancedFilters || hasActiveFilters
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/30 dark:border-indigo-900/40 dark:text-indigo-400 font-bold'
                  : 'bg-white/40 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Filter size={14} />
              <span>{isEn ? 'Filters' : 'ফিল্টারসমূহ'}</span>
              {hasActiveFilters && (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-pulse" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 shrink-0 w-full md:w-auto md:justify-end">
            {/* Export CSV */}
            <button
              type="button"
              onClick={exportEmployeesToCSV}
              disabled={isPrintDisabled}
              className="whitespace-nowrap shrink-0 h-10 flex items-center justify-center gap-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              <Download size={14} />
              <span>{isEn ? 'Export CSV' : 'এক্সপোর্ট করুন'}</span>
            </button>
            
            {/* Print Preview */}
            <button
              type="button"
              onClick={handlePrintPreview}
              disabled={generating || isPrintDisabled}
              className="whitespace-nowrap shrink-0 h-10 flex items-center justify-center gap-1.5 px-3.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors border border-slate-200 dark:border-slate-800 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
            >
              {generating ? <Loader2 className="animate-spin" size={14} /> : <Eye size={14} />}
              <span>{isEn ? 'Print Preview' : 'প্রিন্ট প্রিভিউ'}</span>
            </button>
            
            {/* Download PDF */}
            <button
              type="button"
              onClick={handleDirectPrint}
              disabled={generating || isPrintDisabled}
              className="whitespace-nowrap shrink-0 h-10 flex items-center justify-center gap-1.5 px-3.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generating ? <Loader2 className="animate-spin" size={14} /> : <Printer size={14} />}
              <span>{isEn ? 'Download PDF' : 'ডাউনলোড পিডিএফ'}</span>
            </button>

            {canCreateEmployee && (
              <>
                {/* Bulk Text Upload */}
                {canBulkImport && (
                  <button
                    type="button"
                    onClick={onOpenBulkEmpModal}
                    className="whitespace-nowrap shrink-0 h-10 flex items-center justify-center gap-1.5 px-3.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors border border-slate-200 dark:border-slate-800 shadow-xs cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>{isEn ? 'Bulk Upload' : 'বাল্ক টেক্সট আপলোড'}</span>
                  </button>
                )}

                {/* Add New Officer */}
                <button
                  type="button"
                  onClick={onOpenNewEmpModal}
                  className="whitespace-nowrap shrink-0 h-10 flex items-center justify-center gap-1.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/20 transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>{isEn ? 'Add Officer' : 'নতুন কর্মকর্তা যোগ করুন'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
