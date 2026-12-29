'use client';
import { useLanguage } from '@/context/LanguageContext';
import logger from '@/lib/logger';

import { useState, useEffect } from 'react';
import { 
  User, 
  CalendarRange, 
  CalendarCheck, 
  Receipt, 
  Phone, 
  Coins, 
  Clock, 
  TrendingUp, 
  Plus, 
  AlertCircle, 
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react';
import { toBanglaDigits } from '@/lib/bengali-converter';
import { MetricCardsSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  CASUAL_LEAVE_SUBTYPES,
  ORDINARY_LEAVE_SUBTYPES,
  LeaveCategory,
  LeaveTypeValue,
  getLeaveTypeShortLabel,
  isOrdinaryLeaveType,
  mapLeaveTypeToCategory
} from '@/constants/leave';

interface Employee {
  id: number;
  name: string;
  designation: string;
  bankId: string;
  cellId: number;
  cellName: string;
  mobile: string | null;
}

interface Duty {
  id: number;
  type: 'LATE_SITTING' | 'HOLIDAY' | 'NIGHT_SHIFT';
  date: string;
  description: string | null;
  allowance1: number;
  allowance2: number;
  totalBill: number;
  orderRef: string | null;
}

interface Leave {
  id: number;
  leaveType: LeaveTypeValue;
  startDate: string;
  endDate: string;
  applicationDate: string;
  leaveLocation: string;
  mobileNo: string;
  delegateId: string | null;
}

interface LeaveBalance {
  total: number;
  used: number;
  remaining: number;
}

interface MonthlyLedgerItem {
  month: string;
  allowance1: number;
  allowance2: number;
  totalBill: number;
}

interface CoveringOfficer {
  id: number;
  name: string;
  designation: string;
  bankId: string;
}

export default function MyPortalPage() {
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<'duties' | 'leaves' | 'allowances'>('duties');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Data State
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [dutiesList, setDutiesList] = useState<Duty[]>([]);
  const [leavesList, setLeavesList] = useState<Leave[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [monthlyLedger, setMonthlyLedger] = useState<MonthlyLedgerItem[]>([]);
  const [coveringOfficers, setCoveringOfficers] = useState<CoveringOfficer[]>([]);

  // Leave Form State
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [leaveCategory, setLeaveCategory] = useState<LeaveCategory | ''>('CL');
  const [leaveType, setLeaveType] = useState<LeaveTypeValue>('CASUAL');
  const [ordinaryWarningOpen, setOrdinaryWarningOpen] = useState(false);
  const [casualExhaustedConfirmed, setCasualExhaustedConfirmed] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveLocation, setLeaveLocation] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [delegateId, setDelegateId] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [formSubmitLoading, setFormSubmitLoading] = useState(false);
  const [formSuccess, setFormSuccess] = useState('');
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/my-portal', { cache: 'no-store' });
      if (!res.ok) {
        if (res.status === 404) {
          const data = await res.json();
          setError(data.message || 'আপনার ব্যাংক আইডির সাথে সংশ্লিষ্ট কোনো কর্মকর্তা রেকর্ড খুঁজে পাওয়া যায়নি।');
          return;
        }
        throw new Error('তথ্য লোড করতে ব্যর্থ হয়েছে');
      }
      const data = await res.json();
      setEmployee(data.employee);
      setDutiesList(data.duties);
      setLeavesList(data.leaves);
      setLeaveBalance(data.leaveBalance);
      setMonthlyLedger(data.monthlyLedger);
      setCoveringOfficers(data.coveringOfficers || []);
      if (data.employee?.mobile) {
        setMobileNo(data.employee.mobile);
      }
    } catch (err: unknown) {
      logger.error(err);
      setError(err instanceof Error ? err.message : 'সার্ভার থেকে তথ্য সংগ্রহ করা যাচ্ছে না।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    
    if (!startDate || !endDate || !leaveLocation || !mobileNo) {
      setFormError('দয়া করে সব প্রয়োজনীয় ক্ষেত্র পূরণ করুন।');
      return;
    }

    setFormSubmitLoading(true);

    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const casualTotal = leaveBalance?.total || 20;
      const casualUsed = isOrdinaryLeaveType(leaveType) && casualExhaustedConfirmed
        ? casualTotal
        : (leaveBalance?.used || 0);

      if (isOrdinaryLeaveType(leaveType) && casualUsed < casualTotal) {
        setFormError('নৈমিত্তিক ছুটির কোটা সম্পূর্ণ শেষ (২০/২০) না হওয়া পর্যন্ত সাধারণ ছুটি নেওয়া যাবে না।');
        setFormSubmitLoading(false);
        return;
      }
      
      const payload = {
        leaveType,
        startDate,
        endDate,
        applicationDate: todayStr,
        applicantName: employee?.name || '',
        designation: employee?.designation || '',
        bankId: employee?.bankId || '',
        cellName: employee?.cellName || '',
        leaveLocation,
        mobileNo,
        selectedDistrict: selectedDistrict || null,
        delegateId: delegateId || null,
        casualTotal,
        casualUsed,
        ordinaryTotal: 0,
        ordinaryUsed: 0,
        specialTotal: 0,
        specialUsed: 0
      };

      const res = await fetch('/api/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'আবেদন জমা দিতে ব্যর্থ হয়েছে');
      }

      setFormSuccess('ছুটির আবেদনটি সফলভাবে জমা দেওয়া হয়েছে!');
      setStartDate('');
      setEndDate('');
      setLeaveLocation('');
      setDelegateId('');
      setSelectedDistrict('');
      
      // Reload portal data to refresh history and balance
      await loadData();

      setTimeout(() => {
        setShowApplyModal(false);
        setFormSuccess('');
      }, 2000);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'সার্ভার ত্রুটি!');
    } finally {
      setFormSubmitLoading(false);
    }
  };

  const getDutyTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'LATE_SITTING':
        return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'HOLIDAY':
        return 'bg-sky-50 text-sky-700 border-sky-100';
      case 'NIGHT_SHIFT':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  const getDutyTypeLabel = (type: string) => {
    switch (type) {
      case 'LATE_SITTING':
        return 'লেট সিটিং';
      case 'HOLIDAY':
        return 'ছুটির দিন';
      case 'NIGHT_SHIFT':
        return 'রাত্রীকালীন শিফট';
      default:
        return type;
    }
  };

  const getLeaveTypeLabel = (type: string) => {
    return getLeaveTypeShortLabel(type);
  };

  const formatDateBn = (dateStr: string) => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return toBanglaDigits(`${d}-${m}-${y}`);
  };

  const formatMonthBn = (monthStr: string) => {
    if (!monthStr) return '';
    const [y, m] = monthStr.split('-');
    const monthsBn = [
      'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
      'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
    ];
    const monthIdx = parseInt(m, 10) - 1;
    return `${monthsBn[monthIdx]} ${toBanglaDigits(y)}`;
  };

  if (loading && !employee) {
    return (
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        <MetricCardsSkeleton count={4} />
        <TableSkeleton rows={6} columns={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-lg mx-auto bg-white/95 rounded-2xl shadow-xl border border-red-100 space-y-4 text-center mt-12">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-lg font-bold text-slate-800">{isEn ? 'Portal Connection Failed' : 'পোর্টাল সংযোগ ব্যর্থ'}</h2>
        <p className="text-sm text-slate-500">{error}</p>
        <button 
          onClick={loadData}
          className="px-5 py-2 bg-primary-700 hover:bg-primary-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
        >
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  }

  // Calculate duty totals
  const totalDutiesCount = dutiesList.length;
  const totalDutiesAllowance = dutiesList.reduce((acc, d) => acc + d.totalBill, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      
      {/* 1. PROFILE HEADER CARD */}
      {employee && (
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/30 rounded-full blur-3xl -z-10" />
          
          <div className="flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
              <User size={32} />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-black text-slate-800">{employee.name}</h1>
              <p className="text-xs text-slate-500 font-medium">
                {employee.designation} | {isEn ? 'Bank ID:' : 'ব্যাংক আইডি:'} <span className="font-sans font-bold">@{employee.bankId}</span>
              </p>
              <div className="flex flex-wrap gap-2 pt-1 justify-center md:justify-start">
                <span className="flex items-center gap-1 text-xs font-bold px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                  <Layers size={10} />
                  {employee.cellName}
                </span>
                {employee.mobile && (
                  <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full font-sans">
                    <Phone size={10} />
                    {toBanglaDigits(employee.mobile)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-4 w-full md:w-auto shrink-0 border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
            <div className="flex-1 md:flex-none text-center px-4 py-2 bg-blue-50/50 rounded-2xl border border-blue-100/50">
              <p className="text-xs text-slate-400 font-bold">{isEn ? 'Duties Completed' : 'ডিউটি সম্পাদন'}</p>
              <p className="text-lg font-black text-primary font-sans mt-0.5">{formatNumber(totalDutiesCount)}{isEn ? '' : 'টি'}</p>
            </div>
            <div className="flex-1 md:flex-none text-center px-4 py-2 bg-emerald-50/50 rounded-2xl border border-emerald-100/50">
              <p className="text-xs text-slate-400 font-bold">{isEn ? 'Total Earned Allowance' : 'মোট উপার্জিত ভাতা'}</p>
              <p className="text-lg font-black text-emerald-600 font-sans mt-0.5">৳{toBanglaDigits(totalDutiesAllowance.toLocaleString())}</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. TABS NAVIGATION */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('duties')}
          className={`flex items-center gap-2 px-6 py-3 border-b-2 font-bold text-sm transition-all cursor-pointer ${
            activeTab === 'duties'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CalendarRange size={16} />
          আমার ডিউটি
        </button>
        <button
          onClick={() => setActiveTab('leaves')}
          className={`flex items-center gap-2 px-6 py-3 border-b-2 font-bold text-sm transition-all cursor-pointer ${
            activeTab === 'leaves'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CalendarCheck size={16} />
          আমার ছুটি
        </button>
        <button
          onClick={() => setActiveTab('allowances')}
          className={`flex items-center gap-2 px-6 py-3 border-b-2 font-bold text-sm transition-all cursor-pointer ${
            activeTab === 'allowances'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt size={16} />
          {isEn ? 'Billing Ledger' : 'বিলিং খতিয়ান'}
        </button>
      </div>

      {/* 3. TABS CONTENT */}
      <div className="min-h-[300px]">

        {/* TAB A: MY DUTIES */}
        {activeTab === 'duties' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {dutiesList.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400">
                <Clock size={48} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm font-semibold">{isEn ? 'No duty records found for your account.' : 'আপনার কোনো ডিউটি রেকর্ড খুঁজে পাওয়া যায়নি।'}</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                        <th className="p-4 pl-6">{isEn ? 'SL' : 'ক্রমিক'}</th>
                        <th className="p-4">{isEn ? 'Date' : 'তারিখ'}</th>
                        <th className="p-4">{isEn ? 'Duty Type' : 'ডিউটির প্রকার'}</th>
                        <th className="p-4">{isEn ? 'Details' : 'বিবরণ'}</th>
                        <th className="p-4">{isEn ? 'Entertainment' : 'আপ্যায়ন ভাতা'}</th>
                        <th className="p-4">{isEn ? 'Transport' : 'যাতায়াত ভাতা'}</th>
                        <th className="p-4 text-right pr-6">{isEn ? 'Total' : 'সর্বমোট'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {dutiesList.map((duty, idx) => (
                        <tr key={duty.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-4 pl-6 font-sans text-slate-400 font-bold">{formatNumber(idx + 1)}</td>
                          <td className="p-4 font-bold text-slate-700">{isEn ? duty.date : formatDateBn(duty.date)}</td>
                          <td className="p-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getDutyTypeBadgeColor(duty.type)}`}>
                              {getDutyTypeLabel(duty.type)}
                            </span>
                          </td>
                          <td className="p-4 text-slate-500 font-medium text-xs max-w-xs truncate" title={duty.description || ''}>
                            {duty.description || '—'}
                          </td>
                          <td className="p-4 font-sans text-slate-600 font-semibold">৳{formatNumber(duty.allowance1)}</td>
                          <td className="p-4 font-sans text-slate-600 font-semibold">৳{formatNumber(duty.allowance2)}</td>
                          <td className="p-4 text-right pr-6 font-sans font-bold text-primary">৳{formatNumber(duty.totalBill)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB B: MY LEAVES */}
        {activeTab === 'leaves' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            
            {/* KPI Cards & Action Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="px-4 py-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Calendar size={16} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-bold">{isEn ? 'Total Casual Quota' : 'মোট নৈমিত্তিক বরাদ্দ'}</p>
                    <p className="text-sm font-black text-slate-800 font-sans mt-0.5">
                      {formatNumber(leaveBalance?.total || 20)} {isEn ? 'days' : 'দিন'}
                    </p>
                  </div>
                </div>
                
                <div className="px-4 py-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Clock size={16} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-bold">{isEn ? 'Days Used' : 'ভোগকৃত দিন'}</p>
                    <p className="text-sm font-black text-amber-600 font-sans mt-0.5">
                      {formatNumber(leaveBalance?.used || 0)} {isEn ? 'days' : 'দিন'}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 size={16} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-bold">{isEn ? 'Remaining Leave' : 'অবশিষ্ট ছুটি'}</p>
                    <p className="text-sm font-black text-emerald-600 font-sans mt-0.5">
                      {formatNumber(leaveBalance?.remaining || 0)} {isEn ? 'days' : 'দিন'}
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowApplyModal(true)}
                className="px-5 py-2.5 bg-gradient-to-r from-primary-600 to-primary-800 hover:from-primary-700 hover:to-primary-900 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Plus size={16} />
                {isEn ? 'New Leave Application' : 'নতুন ছুটির আবেদন'}
              </button>
            </div>

            {/* Leave History Table */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-800">{isEn ? 'My Leave History' : 'আমার ছুটির ইতিহাস'}</h2>
              
              {leavesList.length === 0 ? (
                <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400">
                  <Calendar size={48} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-semibold">{isEn ? 'No leave application records found.' : 'আপনার কোনো ছুটির আবেদন রেকর্ড খুঁজে পাওয়া যায়নি।'}</p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                          <th className="p-4 pl-6">{isEn ? 'SL' : 'ক্রমিক'}</th>
                          <th className="p-4">{isEn ? 'Applied Date' : 'আবেদনের তারিখ'}</th>
                          <th className="p-4">{isEn ? 'Leave Type' : 'ছুটির প্রকার'}</th>
                          <th className="p-4">{isEn ? 'Start Date' : 'শুরুর তারিখ'}</th>
                          <th className="p-4">{isEn ? 'End Date' : 'শেষের তারিখ'}</th>
                          <th className="p-4">{isEn ? 'Leave Location' : 'ছুটিকালীন ঠিকানা'}</th>
                          <th className="p-4 pr-6">{isEn ? 'Mobile' : 'মোবাইল'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {leavesList.map((leave, idx) => (
                          <tr key={leave.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4 pl-6 font-sans text-slate-400 font-bold">{formatNumber(idx + 1)}</td>
                            <td className="p-4 text-slate-500 font-medium">{isEn ? leave.applicationDate : formatDateBn(leave.applicationDate)}</td>
                            <td className="p-4 font-bold text-slate-700">{getLeaveTypeLabel(leave.leaveType)}</td>
                            <td className="p-4 font-semibold text-slate-700">{isEn ? leave.startDate : formatDateBn(leave.startDate)}</td>
                            <td className="p-4 font-semibold text-slate-700">{isEn ? leave.endDate : formatDateBn(leave.endDate)}</td>
                            <td className="p-4 text-slate-500 font-medium text-xs max-w-xs truncate" title={leave.leaveLocation}>
                              {leave.leaveLocation}
                            </td>
                            <td className="p-4 pr-6 font-sans text-slate-500 font-semibold">{formatNumber(leave.mobileNo)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* 2.1 NEW LEAVE APPLY MODAL */}
            {showApplyModal && (
              <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
                <div className="bg-white rounded-[32px] p-6 max-w-lg w-full shadow-2xl border border-slate-100 space-y-6 my-8 font-sans">
                  
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-base font-extrabold text-slate-800">{isEn ? 'Apply for Leave' : 'নতুন ছুটির আবেদন করুন'}</h3>
                    <button 
                      onClick={() => {
                        setShowApplyModal(false);
                        setFormError('');
                        setFormSuccess('');
                      }}
                      className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <Plus className="rotate-45" size={20} />
                    </button>
                  </div>

                  {formError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-2xl flex items-center gap-2 text-xs font-semibold">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {formSuccess && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-2xl flex items-center gap-2 text-xs font-semibold">
                      <CheckCircle2 size={16} className="shrink-0" />
                      <span>{formSuccess}</span>
                    </div>
                  )}

                  <form onSubmit={handleApplyLeave} className="space-y-4">
                    
                    {/* Leave Category & Subtype */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{isEn ? 'Leave Category' : 'ছুটির ধরণ'}</label>
                      <select
                        value={leaveCategory}
                        onChange={(e) => {
                          const cat = e.target.value as LeaveCategory | '';
                          if (cat === 'OL') {
                            setOrdinaryWarningOpen(true);
                            return;
                          }
                          setLeaveCategory(cat);
                          setCasualExhaustedConfirmed(false);
                          if (cat === 'CL') {
                            setLeaveType((mapLeaveTypeToCategory(leaveType, 'CL') || 'CASUAL') as LeaveTypeValue);
                          }
                        }}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-primary transition-all"
                        required
                      >
                        <option value="CL">{isEn ? 'Casual Leave (C/L)' : 'নৈমিত্তিক ছুটি (C/L)'}</option>
                        <option value="OL">{isEn ? 'Ordinary Leave (O/L)' : 'সাধারণ ছুটি (O/L)'}</option>
                      </select>
                    </div>

                    {leaveCategory && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          {leaveCategory === 'CL' ? (isEn ? 'Casual Leave Subtype' : 'নৈমিত্তিক ছুটির ধরণ') : (isEn ? 'Ordinary Leave Subtype' : 'সাধারণ ছুটির ধরণ')}
                        </label>
                        <select
                          value={leaveType}
                          onChange={(e) => setLeaveType(e.target.value as LeaveTypeValue)}
                          className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-primary transition-all"
                          required
                        >
                          {(leaveCategory === 'CL' ? CASUAL_LEAVE_SUBTYPES : ORDINARY_LEAVE_SUBTYPES).map((opt) => (
                            <option key={opt.value} value={opt.value}>{isEn ? getLeaveTypeShortLabel(opt.value, 'en') : opt.label}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Dates Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{isEn ? 'Start Date' : 'শুরুর তারিখ'}</label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-primary transition-all font-sans"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{isEn ? 'End Date' : 'শেষের তারিখ'}</label>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-primary transition-all font-sans"
                          required
                        />
                      </div>
                    </div>

                    {/* District (Optional) */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{isEn ? 'District During Leave (If applicable)' : 'ছুটিকালীন জেলা (যদি প্রযোজ্য হয়)'}</label>
                      <input
                        type="text"
                        value={selectedDistrict}
                        onChange={(e) => setSelectedDistrict(e.target.value)}
                        placeholder={isEn ? 'e.g. Cumilla' : 'যেমন: কুমিল্লা'}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-primary transition-all"
                      />
                    </div>

                    {/* Covering Officer (DelegateId) */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{isEn ? 'Covering Officer' : 'দায়িত্ব পালনকারী কর্মকর্তা (Covering Officer)'}</label>
                      <select
                        value={delegateId}
                        onChange={(e) => setDelegateId(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-primary transition-all"
                      >
                        <option value="">{isEn ? 'Select Officer (Optional)' : 'কর্মকর্তা নির্বাচন করুন (ঐচ্ছিক)'}</option>
                        {coveringOfficers.map(officer => (
                          <option key={officer.id} value={officer.id}>
                            {officer.name} ({officer.designation})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Location & Mobile */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{isEn ? 'Address / Location During Leave' : 'ছুটিকালীন ঠিকানা / যোগাযোগস্থল'}</label>
                      <textarea
                        value={leaveLocation}
                        onChange={(e) => setLeaveLocation(e.target.value)}
                        placeholder={isEn ? 'Enter contact address during leave...' : 'যেমন: গ্রাম- বানিয়াচং, ডাকঘর- বানিয়াচং, জেলা- হবিগঞ্জ।'}
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-primary transition-all min-h-[60px]"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{isEn ? 'Emergency Mobile No.' : 'জরুরি যোগাযোগ নম্বর'}</label>
                      <input
                        type="text"
                        value={mobileNo}
                        onChange={(e) => setMobileNo(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-primary transition-all font-sans"
                        required
                      />
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={formSubmitLoading}
                      className="w-full py-3 bg-primary-700 hover:bg-primary-800 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {formSubmitLoading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        (isEn ? 'Submit Leave Application' : 'ছুটির আবেদন সাবমিট করুন')
                      )}
                    </button>

                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB C: ALLOWANCES LEDGER */}
        {activeTab === 'allowances' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {monthlyLedger.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400">
                <Receipt size={48} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm font-semibold">{isEn ? 'No allowance data found.' : 'আপনার কোনো ভাতার ডাটা পাওয়া যায়নি।'}</p>
              </div>
            ) : (
              <div className="space-y-4">
                
                {/* Cumulative stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="text-xs text-slate-400 font-bold">{isEn ? 'Total Entertainment Allowance' : 'মোট আপ্যায়ন ভাতা'}</p>
                      <p className="text-lg font-black text-slate-800 font-sans">
                        ৳{formatNumber(monthlyLedger.reduce((acc, row) => acc + row.allowance1, 0))}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Clock size={18} />
                    </div>
                  </div>

                  <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="text-xs text-slate-400 font-bold">{isEn ? 'Total Transport Allowance' : 'মোট যাতায়াত ভাতা'}</p>
                      <p className="text-lg font-black text-slate-800 font-sans">
                        ৳{formatNumber(monthlyLedger.reduce((acc, row) => acc + row.allowance2, 0))}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                      <TrendingUp size={18} />
                    </div>
                  </div>

                  <div className="p-4 bg-primary-700 text-white rounded-2xl shadow-sm flex items-center justify-between border border-primary-800">
                    <div className="space-y-0.5">
                      <p className="text-xs text-blue-200 font-bold">{isEn ? 'Total Earned Allowance' : 'সর্বমোট উপার্জিত ভাতা'}</p>
                      <p className="text-lg font-black font-sans">
                        ৳{formatNumber(monthlyLedger.reduce((acc, row) => acc + row.totalBill, 0))}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-white/10 text-white flex items-center justify-center">
                      <Coins size={18} />
                    </div>
                  </div>
                </div>

                {/* Monthly Ledger Table */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                          <th className="p-4 pl-6">{isEn ? 'SL' : 'ক্রমিক'}</th>
                          <th className="p-4">{isEn ? 'Month' : 'মাস'}</th>
                          <th className="p-4">{isEn ? 'Entertainment Allowance' : 'আপ্যায়ন ভাতা খরচ'}</th>
                          <th className="p-4">{isEn ? 'Transport Allowance' : 'যাতায়াত ভাতা খরচ'}</th>
                          <th className="p-4 text-right pr-6">{isEn ? 'Total Bill' : 'মোট বিল'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {monthlyLedger.map((row, idx) => (
                          <tr key={row.month} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4 pl-6 font-sans text-slate-400 font-bold">{formatNumber(idx + 1)}</td>
                            <td className="p-4 font-bold text-slate-700">{isEn ? row.month : formatMonthBn(row.month)}</td>
                            <td className="p-4 font-sans text-slate-600 font-semibold">৳{formatNumber(row.allowance1)}</td>
                            <td className="p-4 font-sans text-slate-600 font-semibold">৳{formatNumber(row.allowance2)}</td>
                            <td className="p-4 text-right pr-6 font-sans font-bold text-primary">৳{formatNumber(row.totalBill)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

      </div>

      <ConfirmDialog
        isOpen={ordinaryWarningOpen}
        title={isEn ? 'Ordinary Leave (O/L) Warning' : 'সাধারণ ছুটি (O/L) সতর্কবার্তা'}
        description={isEn
          ? `Have you exhausted all ${formatNumber(leaveBalance?.total || 20)} Casual Leave (C/L) days with 0 days remaining?`
          : `আপনার কি নৈমিত্তিক ছুটি ${toBanglaDigits(leaveBalance?.total || 20)} টার মধ্যে ${toBanglaDigits(leaveBalance?.total || 20)} টাই ভোগ করা শেষ? কিছুই কি অবশিষ্ট নেই?`}
        confirmText={isEn ? 'Yes, 0 days left' : 'হ্যাঁ, কিছুই অবশিষ্ট নেই'}
        cancelText={isEn ? 'No, still remaining' : 'না, অবশিষ্ট আছে'}
        variant="warning"
        onConfirm={() => {
          setOrdinaryWarningOpen(false);
          setLeaveCategory('OL');
          setCasualExhaustedConfirmed(true);
          setLeaveType((mapLeaveTypeToCategory(leaveType, 'OL') || 'ORDINARY') as LeaveTypeValue);
        }}
        onCancel={() => {
          setOrdinaryWarningOpen(false);
          setLeaveCategory('CL');
          setCasualExhaustedConfirmed(false);
          setLeaveType((mapLeaveTypeToCategory(leaveType, 'CL') || 'CASUAL') as LeaveTypeValue);
        }}
      />
    </div>
  );
}
