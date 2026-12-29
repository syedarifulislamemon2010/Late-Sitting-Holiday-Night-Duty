'use client';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import logger from '@/lib/logger';

import { useState, useEffect } from 'react';
import { useProfile } from '@/context/ProfileContext';
import { 
  Holiday, 
  isNonWorkingDay as libIsNonWorkingDay 
} from '@/lib/leave-calculator';
import { toBanglaDigits } from '@/lib/bengali-converter';
import Link from 'next/link';
import AuthGuard from '@/components/AuthGuard';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { 
  Printer, 
  ArrowLeft, 
  User, 
  AlertCircle,
  HardDrive,
  Trash2,
  CalendarCheck,
  CheckCircle,
} from 'lucide-react';

import CalendarDatePicker from './components/CalendarDatePicker';
import HardwarePrintView from './components/HardwarePrintView';
import { Employee, Cell, RequisitionItem, Requisition } from './types';

export default function HardwareRequisitionPage() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const { showToast } = useToast();
  const { currentUser } = useProfile();
  
  // View/Tab state
  const [activeTab, setActiveTab] = useState<'NEW' | 'ARCHIVE'>('NEW');
  const [entryMode, setEntryMode] = useState<'INDIVIDUAL' | 'MULTIPLE'>('INDIVIDUAL');
  
  // Data loading states
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [cells, setCells] = useState<Cell[]>([]);
  const [dbHolidays, setDbHolidays] = useState<Holiday[]>([]);
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [reqToDelete, setReqToDelete] = useState<number | null>(null);
  
  // Form fields
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [hardwareType, setHardwareType] = useState('');
  const [upsAction, setUpsAction] = useState<string>('');
  const [selectedCellId, setSelectedCellId] = useState<number | ''>('');
  const [selectedApplicantEmp, setSelectedApplicantEmp] = useState<Employee | null>(null);
  const [customHardwareType, setCustomHardwareType] = useState('');
  const [customRequestType, setCustomRequestType] = useState('');
  
  // Multiple mode specific state
  const [upsCount, setUpsCount] = useState<number>(1);
  const [checkedEmployees, setCheckedEmployees] = useState<Record<number, boolean>>({});

  // Printing state
  const [printRequisition, setPrintRequisition] = useState<Requisition | null>(null);

  const cleanDesignation = (desig: string): string => {
    if (!desig) return '';
    return desig.replace(/\s*\([^)]*\)/g, '').trim();
  };

  const isNonWorkingDay = (dateStr: string): boolean => {
    return libIsNonWorkingDay(dateStr, dbHolidays);
  };

  // Helper to convert number to Bangla words
  const getBanglaCountWords = (num: number): string => {
    const words = ['', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ', 'এগারো', 'বারো'];
    return words[num] || num.toString();
  };

  // Fetch initial data
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [empsRes, holidaysRes, reqsRes, cellsRes] = await Promise.all([
          fetch('/api/employees'),
          fetch('/api/holidays'),
          fetch('/api/hardware-requisitions'),
          fetch('/api/cells')
        ]);

        let emps: Employee[] = [];
        if (empsRes.ok) {
          emps = await empsRes.json();
          setEmployees(emps);
        }

        if (holidaysRes.ok) {
          const hols = await holidaysRes.json();
          setDbHolidays(hols);
        }

        if (reqsRes.ok) {
          const reqs = await reqsRes.json();
          setRequisitions(reqs);
        }

        if (cellsRes.ok) {
          const cellsData = await cellsRes.json();
          setCells(Array.isArray(cellsData) ? cellsData : []);
        }

        // Set default selected employee based on current user
        if (currentUser) {
          const myEmp = emps.find(e => e.bankId?.trim().toLowerCase() === currentUser.username.trim().toLowerCase());
          if (myEmp) {
            setSelectedApplicantEmp(myEmp);
            setSelectedCellId(myEmp.cellId);
          }
        }
      } catch (err) {
        logger.error('Error fetching hardware requisition dependencies:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUser]);

  // Load archived list
  const refreshRequisitions = async () => {
    try {
      const res = await fetch('/api/hardware-requisitions');
      if (res.ok) {
        const data = await res.json();
        setRequisitions(data);
      }
    } catch (e) {
      logger.error('Failed to reload requisitions:', e);
    }
  };

  // Filter employees under the same in-charge
  const getEligibleEmployees = (): Employee[] => {
    if (!selectedApplicantEmp) return [];

    const cellId = selectedApplicantEmp.cellId;
    
    // Identify cell linkage (CBS = 9 and R09 = 7 are linked under same supervisor)
    const isLinkedCell = cellId === 7 || cellId === 9;

    return employees.filter(emp => {
      if (isLinkedCell) {
        return emp.cellId === 7 || emp.cellId === 9;
      }
      return emp.cellId === cellId;
    });
  };

  const eligibleEmployees = getEligibleEmployees();
  const maxSelectable = eligibleEmployees.length;

  // Sync state when selected requester or entry mode changes
  useEffect(() => {
    setCheckedEmployees({});
    setUpsCount(1);
    setErrorMsg('');
  }, [selectedApplicantEmp, entryMode]);

  // Build requisition items dynamically for the preview / submission
  const getRequisitionItems = (): RequisitionItem[] => {
    let hwLabel = '';
    if (hardwareType === 'PC') {
      hwLabel = 'পিসি মেরামত - ১ (এক) টি';
    } else if (hardwareType === 'LAPTOP') {
      hwLabel = 'ল্যাপটপ মেরামত - ১ (এক) টি';
    } else if (hardwareType === 'OTHER') {
      const hwName = customHardwareType || 'হার্ডওয়্যার';
      const isSupply = customRequestType.includes('সরবরাহ');
      const isRepair = customRequestType.includes('মেরামত');
      
      if (isSupply) {
        hwLabel = `নতুন ${hwName} - ১ (এক) টি`;
      } else if (isRepair) {
        hwLabel = `${hwName} মেরামত - ১ (এক) টি`;
      } else {
        const actionSuffix = customRequestType ? ` ${customRequestType}` : '';
        hwLabel = `${hwName}${actionSuffix} - ১ (এক) টি`;
      }
    } else {
      if (upsAction === 'REPAIR') {
        hwLabel = 'ইউপিএস মেরামত - ১ (এক) টি';
      } else if (upsAction === 'NEW_SUPPLY') {
        hwLabel = 'নতুন ইউপিএস - ১ (এক) টি';
      } else {
        hwLabel = 'ইউপিএস - ১ (এক) টি';
      }
    }

    if (entryMode === 'INDIVIDUAL') {
      if (!selectedApplicantEmp) return [];
      return [{
        serialNo: '০১',
        officerUserId: currentUser?.id,
        officerNameSnapshot: selectedApplicantEmp.name,
        officerDesignationSnapshot: cleanDesignation(selectedApplicantEmp.designation),
        hardwareLabel: hwLabel
      }];
    } else {
      // Multiple mode
      const selectedList = eligibleEmployees.filter(emp => checkedEmployees[emp.id]);
      return selectedList.map((emp, index) => {
        const serialNo = String(index + 1).padStart(2, '0');
        const bnChars = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
        const bnSerial = serialNo.replace(/\d/g, (d) => bnChars[parseInt(d, 10)]);

        return {
          serialNo: bnSerial,
          officerNameSnapshot: emp.name,
          officerDesignationSnapshot: cleanDesignation(emp.designation),
          hardwareLabel: hwLabel
        };
      });
    }
  };

  const currentItems = getRequisitionItems();

  // Text generator
  const getGeneratedTexts = (req: {
    cellName?: string;
    items?: RequisitionItem[];
    hardwareType?: string;
    upsAction?: string;
    subjectLine?: string;
  }) => {
    const cellName = req.cellName || selectedApplicantEmp?.cell?.name || 'R09 Development & Customization Cell';
    const count = req.items?.length || 1;
    const countBn = toBanglaDigits(String(count).padStart(2, '0'));
    const countWord = getBanglaCountWords(count);

    let subjectLine = '';
    let bodyParagraph = '';

    if (req.hardwareType === 'PC') {
      subjectLine = req.subjectLine || `বিষয়ঃ ${cellName}-এ জরুরিভিত্তিতে ${countBn} (${countWord}) টি ব্যবহৃত পিসি মেরামত প্রসঙ্গে।`;
      if (count > 1) {
        bodyParagraph = `${cellName}-এ কর্মরত নিম্নস্বাক্ষরকারী কর্মকর্তাগণের দাপ্তরিক কার্যক্রম সুচারুরূপে ও নিরবচ্ছিন্নভাবে সম্পাদনের জন্য ব্যবহৃত পিসিগুলো আকস্মিকভাবে বিকল হয়ে পড়ায় দাপ্তরিক কার্যক্রমের স্বাভাবিক গতি বজায় রাখার স্বার্থে উক্ত পিসিগুলো জরুরিভিত্তিতে মেরামত করা প্রয়োজন।`;
      } else {
        bodyParagraph = `${cellName}-এ কর্মরত নিম্নস্বাক্ষরকারী কর্মকর্তার দাপ্তরিক কার্যক্রম সুচারুরূপে ও নিরবচ্ছিন্নভাবে সম্পাদনের জন্য ব্যবহৃত পিসিটি আকস্মিকভাবে বিকল হয়ে পড়ায় দাপ্তরিক কার্যক্রমের স্বাভাবিক গতি বজায় রাখার স্বার্থে উক্ত পিসিটি জরুরিভিত্তিতে মেরামত করা প্রয়োজন।`;
      }
    } else if (req.hardwareType === 'LAPTOP') {
      subjectLine = req.subjectLine || `বিষয়ঃ ${cellName}-এ জরুরিভিত্তিতে ${countBn} (${countWord}) টি ব্যবহৃত ল্যাপটপ মেরামত প্রসঙ্গে।`;
      if (count > 1) {
        bodyParagraph = `${cellName}-এ কর্মরত নিম্নস্বাক্ষরকারী কর্মকর্তাগণের দাপ্তরিক কার্যক্রম সুচারুরূপে ও নিরবচ্ছিন্নভাবে সম্পাদনের জন্য ব্যবহৃত ল্যাপটপগুলো আকস্মিকভাবে বিকল হয়ে পড়ায় দাপ্তরিক কার্যক্রমের স্বাভাবিক গতি বজায় রাখার স্বার্থে উক্ত ল্যাপটপগুলো জরুরিভিত্তিতে মেরামত করা প্রয়োজন।`;
      } else {
        bodyParagraph = `${cellName}-এ কর্মরত নিম্নস্বাক্ষরকারী কর্মকর্তার দাপ্তরিক কার্যক্রম সুচারুরূপে ও নিরবচ্ছিন্নভাবে সম্পাদনের জন্য ব্যবহৃত ল্যাপটপটি আকস্মিকভাবে বিকল হয়ে পড়ায় দাপ্তরিক কার্যক্রমের স্বাভাবিক গতি বজায় রাখার স্বার্থে উক্ত ল্যাপটপটি জরুরিভিত্তিতে মেরামত করা প্রয়োজন।`;
      }
    } else if (req.hardwareType === 'OTHER' || req.upsAction === 'CUSTOM') {
      if (req.subjectLine) {
        subjectLine = req.subjectLine;
        const coreText = req.subjectLine
          .replace(/^বিষয়ঃ\s+/, '')
          .replace(/^विषयঃ\s+/, '')
          .replace(/প্রসঙ্গে।$/, '')
          .trim();
        bodyParagraph = `${cellName}-এ কর্মরত নিম্ন স্বাক্ষরকারী কর্মকর্তার অফিসের যাবতীয় গুরুত্বপূর্ণ কাজ সূচারুরূপে নিরবিচ্ছিন্নভাবে সম্পাদনের নিমিত্তে জরুরিভিত্তিতে ${coreText} করা প্রয়োজন।`;
      } else {
        const hwName = customHardwareType || 'হার্ডওয়্যার';
        const isSupply = customRequestType.includes('সরবরাহ');
        const isRepair = customRequestType.includes('মেরামত');
        
        let hwTextWithModifier = hwName;
        const actionName = customRequestType || 'সরবরাহ/মেরামত';
        
        if (isSupply) {
          hwTextWithModifier = `নতুন ${hwName}`;
        } else if (isRepair) {
          hwTextWithModifier = `ব্যবহৃত অকেজো ${hwName}`;
        }
        
        subjectLine = `বিষয়ঃ ${cellName}-এ জরুরিভিত্তিতে ${countBn} (${countWord}) টি ${hwTextWithModifier} ${actionName} প্রসঙ্গে।`;
        bodyParagraph = `${cellName}-এ কর্মরত নিম্ন স্বাক্ষরকারী কর্মকর্তার অফিসের যাবতীয় গুরুত্বপূর্ণ কাজ সূচারুরূপে নিরবিচ্ছিন্নভাবে সম্পাদনের নিমিত্তে জরুরিভিত্তিতে ${countBn} (${countWord}) টি ${hwTextWithModifier} ${actionName} করা প্রয়োজন।`;
      }
    } else {
      if (req.upsAction === 'REPAIR') {
        subjectLine = `বিষয়ঃ ${cellName}-এ জরুরিভিত্তিতে ${countBn} (${countWord}) টি ব্যবহৃত অকেজো ইউপিএস মেরামত প্রসঙ্গে।`;
        bodyParagraph = `${cellName}-এ কর্মরত নিম্ন স্বাক্ষরকারী কর্মকর্তার অফিসের যাবতীয় গুরুত্বপূর্ণ কাজ সূচারুরূপে নিরবিচ্ছিন্নভাবে সম্পাদনের নিমিত্তে জরুরিভিত্তিতে ${countBn} (${countWord}) টি ব্যবহৃত অকেজো ইউপিএস মেরামত করা প্রয়োজন।`;
      } else if (req.upsAction === 'NEW_SUPPLY') {
        subjectLine = `বিষয়ঃ ${cellName}-এ জরুরিভিত্তিতে ${countBn} (${countWord}) টি নতুন ইউপিএস সরবরাহ প্রসঙ্গে।`;
        bodyParagraph = `${cellName}-এ কর্মরত নিম্ন স্বাক্ষরকারী কর্মকর্তার অফিসের যাবতীয় গুরুত্বপূর্ণ কাজ সূচারুরূপে নিরবিচ্ছিন্নভাবে সম্পাদনের নিমিত্তে জরুরিভিত্তিতে ${countBn} (${countWord}) টি নতুন ইউপিএস সরবরাহ করা প্রয়োজন।`;
      } else {
        subjectLine = `বিষয়ঃ [ক্যাটাগরি ও অনুরোধের ধরণ নির্বাচন করুন]`;
        bodyParagraph = `[ক্যাটাগরি ও অনুরোধের ধরণ নির্বাচন করুন]`;
      }
    }

    const closingParagraph = 'এমতাবস্থায়, উপরে উল্লেখিত সমস্যা সমাধানের জন্য প্রয়োজনীয় ব্যবস্থা গ্রহণের অনুরোধ জানিয়ে নথিটি অত্র ডিপার্টমেন্টের হার্ডওয়্যার সেল বরাবর প্রেরণ করা যেতে পারে।';

    return { subjectLine, bodyParagraph, closingParagraph };
  };

  const basePreviewReq = (activeTab === 'ARCHIVE' && printRequisition) 
    ? printRequisition 
    : {
        id: 0,
        requesterUserId: 0,
        cellName: selectedApplicantEmp?.cell?.name || '',
        hardwareType,
        upsAction,
        subjectLine: '',
        requisitionDate: selectedDate,
        mode: entryMode,
        status: 'Draft',
        createdAt: new Date().toISOString(),
        items: currentItems,
        requester: {
          id: 0,
          name: selectedApplicantEmp?.name || '',
          username: ''
        }
      };

  const { subjectLine, bodyParagraph } = getGeneratedTexts(basePreviewReq);

  const previewReq = (activeTab === 'NEW' || !printRequisition)
    ? { ...basePreviewReq, subjectLine }
    : basePreviewReq;

  // Validate on change
  const isDateHoliday = isNonWorkingDay(selectedDate);

  const isFormValid = !!selectedApplicantEmp && 
    !!hardwareType && 
    (hardwareType === 'UPS' ? !!upsAction : (hardwareType === 'OTHER' ? !!customHardwareType.trim() : true)) &&
    !isDateHoliday &&
    (entryMode === 'MULTIPLE' ? Object.values(checkedEmployees).filter(Boolean).length === upsCount : true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!selectedApplicantEmp) {
      setErrorMsg(isEn ? 'Applicant officer is not selected.' : 'আবেদনকারী কর্মকর্তা নির্বাচন করা হয়নি।');
      return;
    }

    if (!hardwareType) {
      setErrorMsg(isEn ? 'Please select a hardware category.' : 'অনুগ্রহ করে হার্ডওয়্যার ক্যাটাগরি নির্বাচন করুন।');
      return;
    }

    if (hardwareType === 'OTHER' && !customHardwareType.trim()) {
      setErrorMsg(isEn ? 'Please enter the hardware name.' : 'অনুগ্রহ করে হার্ডওয়্যারের নাম টাইপ করুন।');
      return;
    }

    if (hardwareType === 'UPS' && !upsAction) {
      setErrorMsg(isEn ? 'Please select a request type.' : 'অনুগ্রহ করে অনুরোধের ধরণ নির্বাচন করুন।');
      return;
    }

    if (isDateHoliday) {
      setErrorMsg(isEn ? 'Requisition cannot be created on a holiday. Please choose a working day.' : 'ছুটির দিনে রিকুইজিশন করা যাবে না। অনুগ্রহ করে একটি কর্মদিবস নির্বাচন করুন।');
      return;
    }

    if (entryMode === 'MULTIPLE') {
      const selectedCount = Object.values(checkedEmployees).filter(Boolean).length;
      if (selectedCount !== upsCount) {
        setErrorMsg(
          isEn
            ? `Requested hardware count (${upsCount}) and selected officers (${selectedCount}) must be equal.`
            : `অনুরোধকৃত হার্ডওয়্যার সংখ্যা (${toBanglaDigits(upsCount)} টি) এবং নির্বাচিত কর্মকর্তার সংখ্যা (${toBanglaDigits(selectedCount)} জন) অবশ্যই সমান হতে হবে।`
        );
        return;
      }
    }

    try {
      setSubmitting(true);

      const itemsPayload = currentItems.map(item => ({
        officerUserId: null, // will resolve by name snapshot
        officerNameSnapshot: item.officerNameSnapshot,
        officerDesignationSnapshot: item.officerDesignationSnapshot,
        hardwareLabel: item.hardwareLabel
      }));

      const res = await fetch('/api/hardware-requisitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requisitionDate: selectedDate,
          hardwareType,
          upsAction,
          mode: entryMode,
          cellName: selectedApplicantEmp.cell?.name || 'Unknown',
          subjectLine,
          items: itemsPayload
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || (isEn ? 'Failed to submit requisition.' : 'রিকুইজিশন সাবমিট করতে ব্যর্থ হয়েছে।'));
      }

      setSuccessMsg(isEn ? 'Hardware requisition saved successfully!' : 'হার্ডওয়্যার রিকুইজিশন সফলভাবে সংরক্ষণ করা হয়েছে!');
      refreshRequisitions();
      setActiveTab('ARCHIVE');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: number) => {
    setReqToDelete(id);
  };

  const confirmDelete = async () => {
    if (!reqToDelete) return;
    try {
      const res = await fetch(`/api/hardware-requisitions/${reqToDelete}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        refreshRequisitions();
      } else {
        showToast('ডিলিট করতে ব্যর্থ হয়েছে।', 'error');
      }
    } catch (e) {
      logger.error(e);
    } finally {
      setReqToDelete(null);
    }
  };

  const handlePrintClick = (req: Requisition) => {
    setPrintRequisition(req);
    // Let the DOM update and then print
    setTimeout(() => {
      window.print();
    }, 200);
  };

  const getBnDateString = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const [y, m, d] = parts;
    return `${toBanglaDigits(d)}/${toBanglaDigits(m)}/${toBanglaDigits(y)}`;
  };

  // Preview target data is resolved above at previewReq

  return (
    <AuthGuard>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
        
        {/* Main Interface Layout */}
        <div className="max-w-[1440px] mx-auto p-4 lg:p-8 space-y-6">
          
          {/* Header */}
          <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800/85 pb-5">
            <div>
              <div className="flex items-center gap-3">
                <Link 
                  href="/dashboard" 
                  className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-indigo-600 rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  <ArrowLeft size={16} />
                </Link>
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 rounded-xl">
                  <HardDrive size={22} />
                </div>
                <div>
                  <h1 className="text-xl font-black text-slate-805 dark:text-slate-100">{isEn ? 'Hardware Requisition Panel' : 'হার্ডওয়্যার রিকুইজিশন প্যানেল'}</h1>
                  <p className="text-xs text-slate-450 dark:text-slate-400 mt-0.5">Janata Bank PLC. Legal-Size Document Generation</p>
                </div>
              </div>
            </div>
            
            {activeTab === 'NEW' && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!isFormValid}
                  onClick={() => {
                    const fakeReq = {
                      id: 0,
                      requesterUserId: 0,
                      cellName: selectedApplicantEmp?.cell?.name || '',
                      hardwareType,
                      upsAction,
                      subjectLine,
                      requisitionDate: selectedDate,
                      mode: entryMode,
                      status: 'Draft',
                      createdAt: new Date().toISOString(),
                      items: currentItems
                    };
                    handlePrintClick(fakeReq);
                  }}
                  className="px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-100 hover:bg-slate-50 hover:text-indigo-600 dark:hover:text-indigo-400 font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Printer size={14} />
                  {isEn ? 'Print Preview' : 'প্রিন্ট প্রিভিউ'}
                </button>

                <button
                  onClick={handleSubmit}
                  disabled={submitting || isDateHoliday || !isFormValid}
                  className="px-5 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-indigo-550/20 disabled:bg-slate-200 disabled:text-slate-400 disabled:dark:bg-slate-900 disabled:cursor-not-allowed transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (isEn ? 'Saving...' : 'সংরক্ষণ হচ্ছে...') : (isEn ? 'Submit Requisition' : 'রিকুইজিশন সাবমিট')}
                </button>
              </div>
            )}
          </div>

          {/* Form and Preview Split */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            
            {/* LEFT settings form */}
            <div className="no-print xl:col-span-4 space-y-6">
              
              {/* Tab Switcher */}
              <div className="flex border-b border-slate-200 dark:border-slate-800 pb-px">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('NEW');
                    setPrintRequisition(null);
                  }}
                  className={`flex-1 pb-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                    activeTab === 'NEW'
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {isEn ? 'New Requisition' : 'নতুন রিকুইজিশন'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('ARCHIVE');
                    if (requisitions.length > 0) {
                      setPrintRequisition(requisitions[0]);
                    }
                  }}
                  className={`flex-1 pb-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                    activeTab === 'ARCHIVE'
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {isEn ? 'Saved Requisitions' : 'সংরক্ষিত রিকুইজিশন সমূহ'}
                </button>
              </div>

              {activeTab === 'NEW' ? (
                <div className="space-y-6">
                  
                  {errorMsg && (
                    <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs font-bold rounded-xl flex items-center gap-3 shadow-sm">
                      <AlertCircle size={18} className="text-rose-600 shrink-0" />
                      <p>{errorMsg}</p>
                    </div>
                  )}

                  {successMsg && (
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-xl flex items-center gap-3 shadow-sm animate-in fade-in">
                      <CheckCircle size={18} className="text-emerald-600 shrink-0" />
                      <p>{successMsg}</p>
                    </div>
                  )}

                  <Card
                    title={
                      <span className="flex items-center gap-2">
                        <User size={16} className="text-primary-600" />
                        {isEn ? 'Requester Officer Info' : 'রিকুয়েস্টার কর্মকর্তা তথ্য'}
                      </span>
                    }
                  >

                    <div className="space-y-3.5 text-xs font-sans">
                      {currentUser?.role === 'ADMIN' && (
                        <>
                          <div className="space-y-1.5 pb-2">
                            <label className="font-bold text-indigo-700 dark:text-indigo-400 block">{isEn ? 'Select Branch/Cell:' : 'শাখা/সেল নির্বাচন করুন:'}</label>
                            <select
                              value={selectedCellId}
                              onChange={(e) => {
                                const cellId = e.target.value ? parseInt(e.target.value, 10) : '';
                                setSelectedCellId(cellId);
                                setSelectedApplicantEmp(null); // Reset officer selection
                              }}
                              className="w-full px-3 py-2 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 rounded-xl outline-none focus:border-indigo-500 font-bold cursor-pointer text-indigo-900 dark:text-indigo-300"
                            >
                              <option value="">{isEn ? 'Select Branch/Cell...' : 'শাখা/সেল নির্বাচন করুন...'}</option>
                              {cells.map(cell => (
                                <option key={cell.id} value={cell.id}>{cell.name}</option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1.5 pb-2 border-b border-dashed border-slate-200 dark:border-slate-800">
                            <label className="font-bold text-indigo-700 dark:text-indigo-400 block">{isEn ? 'Select Applicant Officer:' : 'আবেদনকারী কর্মকর্তা নির্বাচন:'}</label>
                            <select
                              value={selectedApplicantEmp?.id || ''}
                              disabled={!selectedCellId}
                              onChange={(e) => {
                                const emp = employees.find(emp => String(emp.id) === e.target.value);
                                if (emp) setSelectedApplicantEmp(emp);
                              }}
                              className="w-full px-3 py-2 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 rounded-xl outline-none focus:border-indigo-500 font-bold cursor-pointer text-indigo-900 dark:text-indigo-300 disabled:bg-slate-100 disabled:dark:bg-slate-900 disabled:cursor-not-allowed"
                            >
                              <option value="">{isEn ? 'Select Officer...' : 'কর্মকর্তা নির্বাচন করুন...'}</option>
                              {employees
                                .filter(emp => emp.cellId === selectedCellId)
                                .map(emp => (
                                  <option key={emp.id} value={emp.id}>{emp.name} ({cleanDesignation(emp.designation)})</option>
                                ))
                              }
                            </select>
                          </div>
                        </>
                      )}

                      {selectedApplicantEmp ? (
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <span className="text-slate-450 block">{isEn ? 'Name:' : 'নাম:'}</span>
                            <span className="font-extrabold text-slate-700 dark:text-slate-350">{selectedApplicantEmp.name}</span>
                          </div>
                          <div>
                            <span className="text-slate-450 block">{isEn ? 'Designation:' : 'পদবী:'}</span>
                            <span className="font-extrabold text-slate-700 dark:text-slate-350">{cleanDesignation(selectedApplicantEmp.designation)}</span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-slate-450 block">{isEn ? 'Cell/Branch:' : 'সেল/শাখা:'}</span>
                            <span className="font-extrabold text-slate-700 dark:text-slate-350">{selectedApplicantEmp.cell?.name || 'Not Linked'}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-rose-500 font-bold animate-pulse">{isEn ? 'Profile match not found!' : 'প্রোফাইল ম্যাচ পাওয়া যায়নি!'}</div>
                      )}
                    </div>
                  </Card>

                  {/* Mode Selector (Everyone) */}
                  {currentUser && (
                    <div className="w-full bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shadow-inner flex">
                      <button
                        type="button"
                        onClick={() => setEntryMode('INDIVIDUAL')}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center cursor-pointer ${
                          entryMode === 'INDIVIDUAL' 
                            ? 'bg-white dark:bg-slate-800 text-indigo-650 dark:text-indigo-400 shadow-sm border border-slate-200/50' 
                            : 'text-slate-500 hover:text-slate-850'
                        }`}
                      >
                        {isEn ? 'Option 1: Individual' : 'অপশন ১: নিজস্ব আবেদন'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEntryMode('MULTIPLE')}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center cursor-pointer ${
                          entryMode === 'MULTIPLE' 
                            ? 'bg-white dark:bg-slate-800 text-indigo-650 dark:text-indigo-400 shadow-sm border border-slate-200/50' 
                            : 'text-slate-500 hover:text-slate-850'
                        }`}
                      >
                        {isEn ? 'Option 2: Multiple Officers' : 'অপশন ২: একাধিক কর্মকর্তা'}
                      </button>
                    </div>
                  )}

                  <Card
                    className="!overflow-visible"
                    title={
                      <span className="flex items-center gap-2">
                        <HardDrive size={16} className="text-primary-600" />
                        {isEn ? 'Hardware & Date Selection' : 'হার্ডওয়্যার ও তারিখ নির্ধারণ'}
                      </span>
                    }
                  >

                    <div className="space-y-4 text-xs font-sans">
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-500 block">{isEn ? 'Date:' : 'তারিখ:'}</label>
                        <CalendarDatePicker 
                          value={selectedDate}
                          onChange={(d) => setSelectedDate(d)}
                          isNonWorkingDay={isNonWorkingDay}
                          toBanglaDigits={toBanglaDigits}
                          isEn={isEn}
                        />
                        {isDateHoliday && (
                          <span className="text-xs text-rose-500 font-bold block mt-1">
                            {isEn ? '⚠️ Selected date is a holiday or weekend. Please choose another date.' : '⚠️ নির্বাচিত তারিখটি ছুটির দিন বা সাপ্তাহিক ছুটির দিন। অনুগ্রহ করে অন্য তারিখ নির্বাচন করুন।'}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-500 block">{isEn ? 'Hardware Category:' : 'হার্ডওয়্যার ক্যাটাগরি:'}</label>
                        <select
                          value={hardwareType}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHardwareType(val);
                            if (val === 'UPS') {
                              setUpsAction('');
                            } else if (val === 'PC' || val === 'LAPTOP') {
                              setUpsAction('REPAIR');
                            } else {
                              setUpsAction('CUSTOM');
                            }
                            setCustomHardwareType('');
                            setCustomRequestType('');
                          }}
                          className="w-full h-10 px-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-bold cursor-pointer text-slate-800 dark:text-slate-100"
                        >
                          <option value="">{isEn ? 'Select category...' : 'ক্যাটাগরি নির্বাচন করুন...'}</option>
                          <option value="PC">{isEn ? 'PC' : 'পিসি (PC)'}</option>
                          <option value="LAPTOP">{isEn ? 'Laptop' : 'ল্যাপটপ (Laptop)'}</option>
                          <option value="UPS">{isEn ? 'UPS' : 'ইউপিএস (UPS)'}</option>
                          <option value="OTHER">{isEn ? 'Other' : 'অন্যান্য (Other)'}</option>
                        </select>
                      </div>

                      {hardwareType === 'UPS' && (
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-500 block">{isEn ? 'Request Type:' : 'অনুরোধের ধরণ:'}</label>
                          <select
                            value={upsAction}
                            onChange={(e) => setUpsAction(e.target.value)}
                            className="w-full h-10 px-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-bold cursor-pointer text-slate-800 dark:text-slate-100"
                          >
                            <option value="">{isEn ? 'Select request type...' : 'অনুরোধের ধরণ নির্বাচন করুন...'}</option>
                            <option value="REPAIR">{isEn ? 'Repair Faulty UPS' : 'অকেজো ইউপিএস মেরামত'}</option>
                            <option value="NEW_SUPPLY">{isEn ? 'Supply New UPS' : 'নতুন ইউপিএস সরবরাহ'}</option>
                          </select>
                        </div>
                      )}

                      {hardwareType === 'OTHER' && (
                        <>
                          <div className="space-y-1.5 animate-in fade-in duration-200">
                            <label className="font-bold text-slate-500 block">{isEn ? 'Hardware Name:' : 'হার্ডওয়্যারের নাম:'}</label>
                            <input
                              type="text"
                              placeholder={isEn ? 'e.g., Printer, Scanner (in Bangla for note)' : 'উদাঃ প্রিন্টার, স্ক্যানার'}
                              value={customHardwareType}
                              onChange={(e) => setCustomHardwareType(e.target.value)}
                              className="w-full h-10 px-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-semibold text-slate-850 dark:text-slate-100 placeholder-slate-450 outline-none focus:border-indigo-500 text-xs"
                            />
                          </div>

                          <div className="space-y-1.5 animate-in fade-in duration-200">
                            <label className="font-bold text-slate-500 block">{isEn ? 'Request Type (Optional):' : 'অনুরোধের ধরণ (ঐচ্ছিক):'}</label>
                            <input
                              type="text"
                              placeholder={isEn ? 'e.g., মেরামত, নতুন সরবরাহ' : 'উদাঃ মেরামত, নতুন সরবরাহ'}
                              value={customRequestType}
                              onChange={(e) => setCustomRequestType(e.target.value)}
                              className="w-full h-10 px-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-semibold text-slate-850 dark:text-slate-100 placeholder-slate-455 outline-none focus:border-indigo-500 text-xs"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </Card>

                  {/* Settings Box: Multiple mode selections */}
                  {entryMode === 'MULTIPLE' && selectedApplicantEmp && (
                    <Card
                      title={
                        <span className="flex items-center gap-2">
                          <CalendarCheck size={16} className="text-primary-600" />
                          {isEn ? `Officer List (Total: ${maxSelectable})` : `কর্মকর্তা তালিকা (মোট কর্মকর্তা: ${toBanglaDigits(maxSelectable)})`}
                        </span>
                      }
                      className="animate-in fade-in slide-in-from-bottom-2 duration-300"
                    >

                      <div className="space-y-4 text-xs font-sans">
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-500 block">{isEn ? 'Required Hardware Count:' : 'প্রয়োজনীয় হার্ডওয়্যার সংখ্যা:'}</label>
                          <select
                            value={upsCount}
                            onChange={(e) => setUpsCount(parseInt(e.target.value, 10))}
                            className="w-full h-10 px-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-bold cursor-pointer text-slate-800 dark:text-slate-100"
                          >
                            {Array.from({ length: maxSelectable }, (_, i) => i + 1).map(num => (
                              <option key={num} value={num}>{isEn ? `${num} pcs` : `${toBanglaDigits(num)} টি`}</option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1 border border-slate-100 dark:border-slate-900 p-2.5 rounded-xl bg-slate-50/50 dark:bg-slate-950/20">
                          <label className="font-bold text-slate-500 block pb-1 border-b border-slate-100 dark:border-slate-900 mb-1">
                            {isEn ? 'Select Officers (matching hardware count):' : 'কর্মকর্তাবৃন্দ নির্বাচন করুন (হার্ডওয়্যার সংখ্যা অনুযায়ী):'}
                          </label>
                          {eligibleEmployees.map(emp => {
                            const isChecked = checkedEmployees[emp.id] || false;
                            return (
                              <label key={emp.id} className="flex items-center gap-2.5 py-1.5 px-2 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg cursor-pointer transition-all">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    const nextChecked = { ...checkedEmployees, [emp.id]: !isChecked };
                                    setCheckedEmployees(nextChecked);
                                    
                                    // Live validation warning in form info if over select
                                    const checkedCount = Object.values(nextChecked).filter(Boolean).length;
                                    if (checkedCount > upsCount) {
                                      setErrorMsg(
                                        isEn
                                          ? `You selected more officers than the hardware count (${upsCount})!`
                                          : `হার্ডওয়্যার সংখ্যা (${toBanglaDigits(upsCount)}) এর চেয়ে বেশি কর্মকর্তা নির্বাচন করেছেন!`
                                      );
                                    } else {
                                      setErrorMsg('');
                                    }
                                  }}
                                  className="w-4 h-4 rounded text-indigo-600 border-slate-300 dark:border-slate-700 focus:ring-indigo-500 cursor-pointer"
                                />
                                <div className="text-xs">
                                  <span className="font-bold text-slate-805 dark:text-slate-200 block">{emp.name}</span>
                                  <span className="text-slate-450">{cleanDesignation(emp.designation)}</span>
                                </div>
                              </label>
                            );
                          })}
                      </div>
                    </div>
                  </Card>
                )}

                </div>
              ) : (
                /* Archive Tab Content */
                <div className="space-y-4">
                  {loading ? (
                    <div className="text-center py-12 text-slate-500 text-xs font-bold animate-pulse">{isEn ? 'Loading data...' : 'ডাটা লোড হচ্ছে...'}</div>
                  ) : requisitions.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs font-bold glass-card rounded-2xl p-5 border border-dashed border-slate-200">
                      {isEn ? 'No requisition records found.' : 'কোনো রিকুইজিশন রেকর্ড পাওয়া যায়নি।'}
                    </div>
                  ) : (
                    requisitions.map(req => (
                      <div key={req.id} className="glass-card p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:shadow-md transition-all space-y-3 font-sans text-xs">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-650 dark:text-indigo-400 font-bold text-xs rounded-md tracking-wide">
                              ID: #{req.id}
                            </span>
                            <span className="ml-2 font-bold text-slate-800 dark:text-slate-200">{req.cellName}</span>
                          </div>
                          <span className="text-slate-400 text-xs">{isEn ? req.requisitionDate : getBnDateString(req.requisitionDate)}</span>
                        </div>

                        <div className="text-slate-600 dark:text-slate-400 text-xs line-clamp-2">
                          <strong>{isEn ? 'Subject:' : 'বিষয়:'}</strong> {req.subjectLine.replace('বিষয়ঃ ', '').replace('विषয়ঃ ', '')}
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-900">
                          <span className="text-xs text-slate-500">
                            {isEn ? `Officers: ${req.items.length}` : `কর্মকর্তা: ${toBanglaDigits(req.items.length)} জন`}
                          </span>
                          
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handlePrintClick(req)}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-indigo-605 dark:text-indigo-400 rounded-lg font-bold text-xs transition-all cursor-pointer flex items-center gap-1"
                            >
                              <Printer size={10} />
                              {isEn ? 'Print' : 'প্রিন্ট'}
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => handleDelete(req.id)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 rounded-lg transition-all cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

            </div>

            {/* RIGHT document layout preview */}
            <HardwarePrintView
              previewReq={previewReq}
              bodyParagraph={bodyParagraph}
              selectedApplicantEmp={selectedApplicantEmp}
              getBnDateString={getBnDateString}
              cleanDesignation={cleanDesignation}
            />

          </div>

        </div>

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          isOpen={!!reqToDelete}
          title={isEn ? 'Delete Hardware Requisition' : 'হার্ডওয়্যার রিকুইজিশন মুছে ফেলা'}
          description={isEn ? 'Are you sure you want to delete this requisition?' : 'আপনি কি নিশ্চিত যে এই রিকুইজিশনটি ডিলিট করতে চান?'}
          confirmText={isEn ? 'Yes, Delete' : 'হ্যাঁ, মুছে ফেলুন'}
          cancelText={isEn ? 'Cancel' : 'বাতিল'}
          variant="danger"
          onConfirm={confirmDelete}
          onCancel={() => setReqToDelete(null)}
        />
      </div>
    </AuthGuard>
  );
}
