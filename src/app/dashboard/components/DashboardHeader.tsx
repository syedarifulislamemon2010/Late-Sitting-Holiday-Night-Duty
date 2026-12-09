import Link from 'next/link';
import Image from 'next/image';
import { Sparkles } from 'lucide-react';

interface DashboardHeaderProps {
  recentModules: { title: string; url: string }[];
}

export function DashboardHeader({ recentModules }: DashboardHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800/80 pb-6">
      <div>
        <h1 className="app-page-title text-slate-800 dark:text-slate-100 tracking-wide font-sans flex items-center gap-3">
          <Image
            src="/janata-bank-logo-automation.svg"
            alt="JB Automation Portal Logo"
            width={38}
            height={38}
            priority
            className="shrink-0 object-contain"
          />
          <span style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif' }} className="font-extrabold tracking-tight">
            JB Automation Portal
          </span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">
          জনতা ব্যাংক পিএলসি. এর অনলাইন ব্যাংকিং ডিপার্টমেন্টের লেট সিটিং, ছুটির দিন, রাত্রীকালীন ডিউটি, ছুটি ও অফিস অটোমেশনের রিয়েল-টাইম সারসংক্ষেপ।
        </p>

        {/* Navigation Intelligence Layer (Recently Visited) */}
        {recentModules.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-4 text-[11px] font-bold text-slate-400 font-sans">
            <span className="flex items-center gap-1">
              <Sparkles size={11} className="text-indigo-500 shrink-0" />
              <span>সাম্প্রতিক কার্যক্রম:</span>
            </span>
            {recentModules.map((mod, idx) => (
              <Link 
                key={idx} 
                href={mod.url}
                className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/70 hover:text-[#0B5E9E] dark:hover:bg-sky-950/30 dark:hover:text-sky-400 border border-slate-200/50 dark:border-slate-800/70 rounded-xl transition-all font-semibold"
              >
                {mod.title}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
