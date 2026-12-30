'use client';
import logger from '@/lib/logger';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  User, 
  FileText, 
  Calendar, 
  HardDrive, 
  GraduationCap,
  Building2, 
  Layers, 
  ArrowRight, 
  X, 
  Command 
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

import { LucideIcon } from 'lucide-react';

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  href: string;
  icon: LucideIcon | React.ComponentType<{ size?: number; className?: string }>;
}

interface EmpSearchItem {
  id: number;
  name: string;
  nameEn?: string | null;
  designation: string;
  designationEn?: string | null;
  bankId?: string | null;
  mobile?: string | null;
  fileNo?: string | null;
}

interface CellSearchItem {
  id: number;
  name: string;
  description?: string | null;
}

export default function CommandPalette() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Navigation pages list
  const pages: SearchResultItem[] = [
    { id: 'p-1', title: isEn ? 'Duty Roster & Office Orders' : 'ডিউটি রোস্টার ও অফিস আদেশ', subtitle: 'Late Sitting, Holiday, Night Shift Duty Management', category: isEn ? 'Page' : 'পেজ', href: '/roster', icon: Calendar },
    { id: 'p-2', title: isEn ? 'Employee Directory' : 'কর্মকর্তা তালিকা ও ডিরেক্টরি', subtitle: 'Employee Management & Seniority Hierarchy', category: isEn ? 'Page' : 'পেজ', href: '/employees', icon: User },
    { id: 'p-3', title: isEn ? 'Hardware Requisition Portal' : 'হার্ডওয়্যার রিকুইজিশন পোর্টাল', subtitle: 'Hardware & UPS Requisition Notes', category: isEn ? 'Page' : 'পেজ', href: '/hardware-requisition', icon: HardDrive },
    { id: 'p-3b', title: isEn ? 'Training Bill Form' : 'ট্রেইনিং বিল ফরম', subtitle: 'Training Conveyance Bill Application', category: isEn ? 'Page' : 'পেজ', href: '/training-bill', icon: GraduationCap },
    { id: 'p-4', title: isEn ? 'Leave Application Portal' : 'ছুটির আবেদন ফরম প্রস্তুতকরণ', subtitle: 'Casual, Station Leave & Sandwich Rule', category: isEn ? 'Page' : 'পেজ', href: '/leave', icon: FileText },
    { id: 'p-5', title: isEn ? 'Documents Archive & Bills' : 'ডকুমেন্ট আর্কাইভ ও বিল বিবরণী', subtitle: 'Lunch Bill Sheets & Document Management', category: isEn ? 'Page' : 'পেজ', href: '/documents', icon: Layers },
    { id: 'p-6', title: isEn ? 'Cells & Access Control' : 'সেল ও ডিপার্টমেন্ট কন্ট্রোল', subtitle: 'Manage Cell Units & System Access', category: isEn ? 'Page' : 'পেজ', href: '/users', icon: Building2 },
  ];

  // Listen for Ctrl+K or Cmd+K shortcut key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Fetch search results from APIs dynamically
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
      return;
    }

    if (!query.trim()) {
      setResults(pages);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [empRes, cellRes] = await Promise.all([
          fetch('/api/employees').then(r => r.ok ? r.json() : []),
          fetch('/api/cells').then(r => r.ok ? r.json() : [])
        ]);

        const qLower = query.toLowerCase();

        // Filter employees (Dual Bangla & English search support)
        const empMatches: SearchResultItem[] = (Array.isArray(empRes) ? (empRes as EmpSearchItem[]) : [])
          .filter((emp: EmpSearchItem) => 
            emp.name?.toLowerCase().includes(qLower) || 
            emp.nameEn?.toLowerCase().includes(qLower) || 
            emp.bankId?.toLowerCase().includes(qLower) ||
            emp.designation?.toLowerCase().includes(qLower) ||
            emp.designationEn?.toLowerCase().includes(qLower) ||
            emp.fileNo?.toLowerCase().includes(qLower)
          )
          .slice(0, 5)
          .map((emp: EmpSearchItem) => ({
            id: `emp-${emp.id}`,
            title: isEn && emp.nameEn ? `${emp.nameEn} (${emp.designationEn || emp.designation})` : `${emp.name} (${emp.designation})`,
            subtitle: `${isEn ? 'Bank ID:' : 'ব্যাংক আইডি:'} ${emp.bankId || 'N/A'} • ${isEn ? 'Mobile:' : 'মোবাইল:'} ${emp.mobile || 'N/A'}`,
            category: isEn ? 'Employee' : 'কর্মকর্তা',
            href: `/employees`,
            icon: User
          }));

        // Filter cells
        const cellMatches: SearchResultItem[] = (Array.isArray(cellRes) ? (cellRes as CellSearchItem[]) : [])
          .filter((c: CellSearchItem) => c.name?.toLowerCase().includes(qLower))
          .slice(0, 3)
          .map((c: CellSearchItem) => ({
            id: `cell-${c.id}`,
            title: `${isEn ? 'Cell:' : 'সেল:'} ${c.name}`,
            subtitle: c.description || (isEn ? 'Online Banking Department' : 'অনলাইন ব্যাংকিং ডিপার্টমেন্ট'),
            category: isEn ? 'Cell' : 'সেল',
            href: `/users`,
            icon: Building2
          }));

        // Filter static page shortcuts
        const pageMatches = pages.filter(p => 
          p.title.toLowerCase().includes(qLower) || 
          p.subtitle.toLowerCase().includes(qLower)
        );

        setResults([...empMatches, ...cellMatches, ...pageMatches]);
        setSelectedIndex(0);
      } catch (err) {
        logger.error('Spotlight search error:', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const handleSelect = useCallback((item: SearchResultItem) => {
    setIsOpen(false);
    router.push(item.href);
  }, [router]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (results.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % (results.length || 1));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-start justify-center pt-16 px-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Quick Search & Command Palette' : 'দ্রুত অনুসন্ধান ও কমান্ড প্যালেট'}
    >
      <div 
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col transition-all font-sans"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="relative flex items-center px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <Search size={20} className="text-slate-400 shrink-0 ml-1" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={isEn ? 'Search officer name, Bank ID, duty, or option' : 'কর্মকর্তার নাম, ব্যাংক আইডি, ডিউটি বা অপশন খুঁজুন'}
            placeholder={isEn ? 'Search officer name, Bank ID, duty or option... (Ctrl + K)' : 'কর্মকর্তার নাম, ব্যাংক আইডি, ডিউটি বা অপশন খুঁজুন... (Ctrl + K)'}
            className="w-full pl-3 pr-10 py-1 bg-transparent text-slate-800 dark:text-slate-100 text-sm font-semibold placeholder:text-slate-400 focus:outline-none"
          />
          {query ? (
            <button type="button" onClick={() => setQuery('')} aria-label={isEn ? 'Clear search' : 'সার্চ মুছুন'} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-400">
              <X size={16} />
            </button>
          ) : (
            <div className="flex items-center gap-1 px-2 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-mono font-bold rounded-md">
              <Command size={10} /> K
            </div>
          )}
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1">
          {loading ? (
            <div className="p-8 text-center text-xs font-bold text-slate-400 animate-pulse">
              {isEn ? 'Searching...' : 'খোঁজা হচ্ছে...'}
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-xs font-bold text-slate-400">
              {isEn ? 'No results found.' : 'কোনো ফলাফল পাওয়া যায়নি।'}
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-2xl transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-indigo-600 text-white shadow-md' 
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2.5 rounded-xl ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'}`}>
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs truncate">{item.title}</span>
                        <span className={`text-xs font-extrabold px-2 py-0.5 rounded-md ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}>
                          {item.category}
                        </span>
                      </div>
                      <p className={`text-xs truncate mt-0.5 ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight size={16} className={`shrink-0 ml-2 ${isSelected ? 'text-white' : 'text-slate-300'}`} />
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts hint */}
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 font-medium">
          <div className="flex items-center gap-3">
            <span><kbd className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 rounded">↑↓</kbd> {isEn ? 'Navigate' : 'নেভিগেট'}</span>
            <span><kbd className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 rounded">Enter</kbd> {isEn ? 'Select' : 'নির্বাচন'}</span>
            <span><kbd className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 rounded">Esc</kbd> {isEn ? 'Close' : 'বন্ধ করুন'}</span>
          </div>
          <span className="font-bold text-indigo-500">Janata Bank LHN Portal</span>
        </div>
      </div>
    </div>
  );
}
