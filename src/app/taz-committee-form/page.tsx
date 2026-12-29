'use client';
import logger from '@/lib/logger';

import { useState, useEffect } from 'react';
import { useProfile } from '@/context/ProfileContext';
import { isNonWorkingDay } from '@/lib/leave-calculator';
import AuthGuard from '@/components/AuthGuard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/context/ToastContext';
import { 
  Trash2, 
  Edit2, 
  PlusCircle,
  MinusCircle,
  Eye,
  Save,
} from 'lucide-react';
import CalendarDatePicker from './components/TazCalendarDatePicker';
import TazPrintView from './components/TazPrintView';
import {
  Implementer,
  TazForm,
  Holiday,
  Employee,
  Cell,
  cleanDesignation,
  formatDateToDMY,
} from './types';

export default function TazCommitteeFormPage() {
  useProfile();
  const { showToast } = useToast();

  const [dbHolidays, setDbHolidays] = useState<Holiday[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [cells, setCells] = useState<Cell[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'NEW' | 'ARCHIVE'>('NEW');
  const [archivedForms, setArchivedForms] = useState<TazForm[]>([]);
  const [editingFormId, setEditingFormId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formToDelete, setFormToDelete] = useState<number | null>(null);

  // Form States
  const [formDate, setFormDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [ref, setRef] = useState('');
  const [title, setTitle] = useState('');
  const [purpose, setPurpose] = useState('');
  const [applicationName, setApplicationName] = useState('');
  const [routineDetails, setRoutineDetails] = useState('');
  const [subroutineDetails, setSubroutineDetails] = useState('');
  const [versionInfo, setVersionInfo] = useState('');
  
  const [needBackendAccess, setNeedBackendAccess] = useState('No');
  const [needCoreFtpAccess, setNeedCoreFtpAccess] = useState('No');
  const [needBrowserAccess, setNeedBrowserAccess] = useState('No');
  const [browserPortChange, setBrowserPortChange] = useState('No');
  const [duringTxHour, setDuringTxHour] = useState('No');
  
  const [numTeamMembers, setNumTeamMembers] = useState(1);
  const [approxScheduleStart, setApproxScheduleStart] = useState('');
  const [approxScheduleEnd, setApproxScheduleEnd] = useState('');
  const [execScheduleStart, setExecScheduleStart] = useState('');
  const [execScheduleEnd, setExecScheduleEnd] = useState('');
  const [impact, setImpact] = useState('');

  // Requester Info (defaults to empty, editable)
  const [requesterName, setRequesterName] = useState('');
  const [requesterDesignation, setRequesterDesignation] = useState('');
  const [requesterOrganization, setRequesterOrganization] = useState('Online Banking Department, Head Office, Janata Bank PLC.');

  // Selected cell & officer mapping for implementers
  const [implementerCells, setImplementerCells] = useState<string[]>([]);
  const [implementers, setImplementers] = useState<Implementer[]>([
    { name: '', designation: '', organization: 'Online Banking Department, Head Office, Janata Bank PLC.' }
  ]);

  // Load holidays, employees, cells & history list
  useEffect(() => {
    const initPage = async () => {
      try {
        const [holRes, formsRes, empRes, cellsRes] = await Promise.all([
          fetch('/api/holidays'),
          fetch('/api/taz-committee-forms'),
          fetch('/api/employees'),
          fetch('/api/cells')
        ]);
        if (holRes.ok) {
          const holidays = await holRes.json();
          setDbHolidays(holidays);
        }
        if (formsRes.ok) {
          const forms = await formsRes.json();
          setArchivedForms(forms);
        }
        if (empRes.ok) {
          const empList = await empRes.json();
          setEmployees(empList);
        }
        if (cellsRes.ok) {
          const cellList = await cellsRes.json();
          setCells(cellList);
        }
      } catch (err) {
        logger.error('Error loading Taz form dependencies:', err);
      } finally {
        setLoading(false);
      }
    };
    initPage();
  }, []);

  // Adjust implementers array length dynamically based on numTeamMembers
  useEffect(() => {
    setImplementers(prev => {
      const copy = [...prev];
      if (copy.length < numTeamMembers) {
        while (copy.length < numTeamMembers) {
          copy.push({ name: '', designation: '', organization: 'Online Banking Department, Head Office, Janata Bank PLC.' });
        }
      } else if (copy.length > numTeamMembers) {
        return copy.slice(0, numTeamMembers);
      }
      return copy;
    });

    setImplementerCells(prev => {
      const copy = [...prev];
      if (copy.length < numTeamMembers) {
        while (copy.length < numTeamMembers) {
          copy.push('');
        }
      } else if (copy.length > numTeamMembers) {
        return copy.slice(0, numTeamMembers);
      }
      return copy;
    });
  }, [numTeamMembers]);

  const handleImplementerChange = (index: number, key: keyof Implementer, value: string) => {
    setImplementers(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [key]: value };
      return copy;
    });
  };

  const handleSelectRequesterOfficer = (empIdStr: string) => {
    if (!empIdStr) {
      setRequesterName('');
      setRequesterDesignation('');
      return;
    }
    const emp = employees.find(e => e.id === parseInt(empIdStr, 10));
    if (emp) {
      setRequesterName(emp.name);
      setRequesterDesignation(cleanDesignation(emp.designation));
    }
  };

  const handleSelectImplementerOfficer = (index: number, empIdStr: string) => {
    if (!empIdStr) {
      handleImplementerChange(index, 'name', '');
      handleImplementerChange(index, 'designation', '');
      return;
    }
    const emp = employees.find(e => e.id === parseInt(empIdStr, 10));
    if (emp) {
      handleImplementerChange(index, 'name', emp.name);
      handleImplementerChange(index, 'designation', cleanDesignation(emp.designation));
      handleImplementerChange(index, 'organization', 'Online Banking Department, Head Office, Janata Bank PLC.');
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formDate) {
      showToast('Date selection is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        formDate,
        ref,
        title,
        purpose,
        applicationName,
        routineDetails,
        subroutineDetails,
        versionInfo,
        needBackendAccess,
        needCoreFtpAccess,
        needBrowserAccess,
        browserPortChange,
        duringTxHour,
        numTeamMembers,
        approxScheduleStart,
        approxScheduleEnd,
        execScheduleStart,
        execScheduleEnd,
        impact,
        requesterName,
        requesterDesignation,
        requesterOrganization,
        implementersJson: JSON.stringify(implementers)
      };

      const url = editingFormId ? `/api/taz-committee-forms/${editingFormId}` : '/api/taz-committee-forms';
      const method = editingFormId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to save form data.');
      }

      showToast(editingFormId ? 'Request Form updated successfully!' : 'Request Form created successfully!', 'success');
      
      const formsRes = await fetch('/api/taz-committee-forms');
      if (formsRes.ok) {
        const forms = await formsRes.json();
        setArchivedForms(forms);
      }

      resetForm();
      setActiveTab('ARCHIVE');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error occurred while saving.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (form: TazForm) => {
    setEditingFormId(form.id);
    setFormDate(form.formDate);
    setRef(form.ref);
    setTitle(form.title);
    setPurpose(form.purpose);
    setApplicationName(form.applicationName);
    setRoutineDetails(form.routineDetails);
    setSubroutineDetails(form.subroutineDetails);
    setVersionInfo(form.versionInfo);
    setNeedBackendAccess(form.needBackendAccess);
    setNeedCoreFtpAccess(form.needCoreFtpAccess);
    setNeedBrowserAccess(form.needBrowserAccess);
    setBrowserPortChange(form.browserPortChange);
    setDuringTxHour(form.duringTxHour);
    setNumTeamMembers(form.numTeamMembers);
    setApproxScheduleStart(form.approxScheduleStart);
    setApproxScheduleEnd(form.approxScheduleEnd);
    setExecScheduleStart(form.execScheduleStart);
    setExecScheduleEnd(form.execScheduleEnd);
    setImpact(form.impact);
    setRequesterName(form.requesterName);
    setRequesterDesignation(form.requesterDesignation);
    setRequesterOrganization(form.requesterOrganization);
    try {
      setImplementers(JSON.parse(form.implementersJson));
    } catch {
      setImplementers([]);
    }
    setActiveTab('NEW');
    showToast('Loaded request into editor panel.', 'info');
  };

  const handleDelete = (id: number) => {
    setFormToDelete(id);
  };

  const confirmDelete = async () => {
    if (!formToDelete) return;
    try {
      const res = await fetch(`/api/taz-committee-forms/${formToDelete}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Delete failed.');
      }
      showToast('Record deleted successfully!', 'success');
      setArchivedForms(prev => prev.filter(f => f.id !== formToDelete));
      if (editingFormId === formToDelete) {
        resetForm();
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setFormToDelete(null);
    }
  };

  const resetForm = () => {
    setEditingFormId(null);
    setFormDate(new Date().toISOString().split('T')[0]);
    setRef('');
    setTitle('');
    setPurpose('');
    setApplicationName('');
    setRoutineDetails('');
    setSubroutineDetails('');
    setVersionInfo('');
    setNeedBackendAccess('No');
    setNeedCoreFtpAccess('No');
    setNeedBrowserAccess('No');
    setBrowserPortChange('No');
    setDuringTxHour('No');
    setNumTeamMembers(1);
    setApproxScheduleStart('');
    setApproxScheduleEnd('');
    setExecScheduleStart('');
    setExecScheduleEnd('');
    setImpact('');
    setRequesterName('');
    setRequesterDesignation('');
    setRequesterOrganization('Online Banking Department, Head Office, Janata Bank PLC.');
    setImplementers([{ name: '', designation: '', organization: 'Online Banking Department, Head Office, Janata Bank PLC.' }]);
    setImplementerCells(['']);
  };

  const isNonWorking = (dateStr: string) => {
    return isNonWorkingDay(dateStr, dbHolidays);
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-slate-900">
        <div className="w-10 h-10 border-4 border-indigo-650 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <AuthGuard>
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6 font-sans">
        
        {/* Page Title & Tab Controllers */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 no-print">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-850 dark:text-slate-100 flex items-center gap-2">
              📝 TAZ Committee Request Form
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Data Extraction/Change/Update Request Form for T24 Live Area
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
            <button
              onClick={() => {
                setActiveTab('NEW');
                resetForm();
              }}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                activeTab === 'NEW' && !editingFormId
                  ? 'bg-white dark:bg-slate-800 text-indigo-655 dark:text-indigo-400 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Create Request
            </button>
            {editingFormId && (
              <button
                onClick={() => setActiveTab('NEW')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                  activeTab === 'NEW' && editingFormId
                    ? 'bg-white dark:bg-slate-800 text-amber-600 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Edit Mode
              </button>
            )}
            <button
              onClick={() => setActiveTab('ARCHIVE')}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                activeTab === 'ARCHIVE' 
                  ? 'bg-white dark:bg-slate-800 text-indigo-655 dark:text-indigo-400 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Request History ({archivedForms.length})
            </button>
          </div>
        </div>

        {/* Dynamic Split Screen Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Controls & Forms (5 Columns width on desktop) */}
          <div className="no-print xl:col-span-5 space-y-6">
            
            {activeTab === 'NEW' ? (
              <form onSubmit={handleSave} className="space-y-6">
                
                {/* Save status notification banner inside the form */}
                {editingFormId && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-600 rounded-2xl flex items-center justify-between">
                    <span className="text-xs font-bold">You are currently editing Request ID: #{editingFormId}</span>
                    <button 
                      type="button" 
                      onClick={resetForm} 
                      className="text-xs underline hover:text-amber-700 cursor-pointer font-bold"
                    >
                      Cancel Edit
                    </button>
                  </div>
                )}

                <Card className="p-5 space-y-5 border border-slate-200/60 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/50 backdrop-blur-md rounded-2xl">
                  
                  {/* Date & Ref */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-black text-indigo-650 dark:text-indigo-400 uppercase tracking-wider">Date & Reference</h3>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-700 dark:text-slate-350 block">
                        Request Date: <span className="text-red-500">*</span>
                      </label>
                      <CalendarDatePicker 
                        value={formDate} 
                        onChange={setFormDate} 
                        isNonWorkingDay={isNonWorking} 
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-700 dark:text-slate-350 block">Reference No (Ref):</label>
                      <input 
                        type="text" 
                        value={ref} 
                        onChange={(e) => setRef(e.target.value)}
                        placeholder="e.g. JB/CDC/..."
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-xl outline-none text-sm font-semibold"
                      />
                    </div>
                  </div>

                  {/* Requisition Fields */}
                  <div className="space-y-4 border-t border-slate-100 dark:border-slate-800/80 pt-4">
                    <h3 className="text-xs font-black text-indigo-650 dark:text-indigo-400 uppercase tracking-wider">Request Parameters</h3>
                    
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-750 block">Request Title:</label>
                        <input 
                          type="text" 
                          value={title} 
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Title of change request"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-xl outline-none text-sm"
                        />
                      </div>
                      
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-750 block">Purpose / Objective:</label>
                        <input 
                          type="text" 
                          value={purpose} 
                          onChange={(e) => setPurpose(e.target.value)}
                          placeholder="Purpose of extraction/change"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-xl outline-none text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-750 block">Application Name:</label>
                          <input 
                            type="text" 
                            value={applicationName} 
                            onChange={(e) => setApplicationName(e.target.value)}
                            placeholder="Application name"
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-xl outline-none text-xs font-semibold"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-750 block">Version (Routine, Subroutine):</label>
                          <input 
                            type="text" 
                            value={versionInfo} 
                            onChange={(e) => setVersionInfo(e.target.value)}
                            placeholder="Version info"
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-xl outline-none text-xs font-semibold"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-755 block">Routine Details:</label>
                        <textarea 
                          value={routineDetails} 
                          onChange={(e) => setRoutineDetails(e.target.value)}
                          placeholder="Provide routine details"
                          rows={2}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-805 text-slate-805 dark:text-slate-100 rounded-xl outline-none text-xs font-semibold"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-755 block">Subroutine Details:</label>
                        <textarea 
                          value={subroutineDetails} 
                          onChange={(e) => setSubroutineDetails(e.target.value)}
                          placeholder="Provide subroutine details"
                          rows={2}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-805 text-slate-805 dark:text-slate-100 rounded-xl outline-none text-xs font-semibold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Access checklist switches */}
                  <div className="space-y-3 border-t border-slate-100 dark:border-slate-800/80 pt-4">
                    <h3 className="text-xs font-black text-indigo-655 dark:text-indigo-400 uppercase tracking-wider">Access Requirements</h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-650 block">Backend Access?</label>
                        <select 
                          value={needBackendAccess} 
                          onChange={(e) => setNeedBackendAccess(e.target.value)}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none font-bold cursor-pointer"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-slate-650 block">Core FTP Access?</label>
                        <select 
                          value={needCoreFtpAccess} 
                          onChange={(e) => setNeedCoreFtpAccess(e.target.value)}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none font-bold cursor-pointer"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-slate-650 block">Browser access?</label>
                        <select 
                          value={needBrowserAccess} 
                          onChange={(e) => setNeedBrowserAccess(e.target.value)}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none font-bold cursor-pointer"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-slate-650 block">Port Change?</label>
                        <select 
                          value={browserPortChange} 
                          onChange={(e) => setBrowserPortChange(e.target.value)}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none font-bold cursor-pointer"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <label className="font-bold text-slate-650 block">During Transaction hour?</label>
                      <select 
                        value={duringTxHour} 
                        onChange={(e) => setDuringTxHour(e.target.value)}
                        className="w-full sm:w-48 px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none font-bold cursor-pointer"
                      >
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>
                  </div>

                  {/* Schedules, Team members & Impact */}
                  <div className="space-y-4 border-t border-slate-100 dark:border-slate-800/80 pt-4">
                    <h3 className="text-xs font-black text-indigo-655 dark:text-indigo-400 uppercase tracking-wider">Schedule, Impact & Team size</h3>
                    
                    <div className="space-y-3">
                      
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-750 block">Number of Team Members:</label>
                        <div className="flex items-center gap-2">
                          <button 
                            type="button" 
                            aria-label="Decrease team members"
                            onClick={() => setNumTeamMembers(Math.max(1, numTeamMembers - 1))}
                            className="text-slate-500 hover:text-red-500 cursor-pointer"
                          >
                            <MinusCircle size={20} />
                          </button>
                          <input 
                            type="number" 
                            min={1} 
                            max={10} 
                            aria-label="Number of team members"
                            value={numTeamMembers} 
                            onChange={(e) => setNumTeamMembers(Math.min(10, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                            className="w-16 px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl outline-none text-center text-sm font-bold"
                          />
                          <button 
                            type="button" 
                            aria-label="Increase team members"
                            onClick={() => setNumTeamMembers(Math.min(10, numTeamMembers + 1))}
                            className="text-slate-500 hover:text-indigo-650 cursor-pointer"
                          >
                            <PlusCircle size={20} />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="space-y-1">
                          <label className="font-bold text-slate-650 block">Approx Start Schedule:</label>
                          <input 
                            type="datetime-local" 
                            value={approxScheduleStart} 
                            onChange={(e) => setApproxScheduleStart(e.target.value)}
                            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-805 text-slate-805 dark:text-slate-100 rounded-xl outline-none font-semibold font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-bold text-slate-650 block">Approx Finish Schedule:</label>
                          <input 
                            type="datetime-local" 
                            value={approxScheduleEnd} 
                            onChange={(e) => setApproxScheduleEnd(e.target.value)}
                            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-805 text-slate-805 dark:text-slate-100 rounded-xl outline-none font-semibold font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-bold text-slate-650 block">Execution Start:</label>
                          <input 
                            type="datetime-local" 
                            value={execScheduleStart} 
                            onChange={(e) => setExecScheduleStart(e.target.value)}
                            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-805 text-slate-805 dark:text-slate-100 rounded-xl outline-none font-semibold font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-bold text-slate-650 block">Execution Finish:</label>
                          <input 
                            type="datetime-local" 
                            value={execScheduleEnd} 
                            onChange={(e) => setExecScheduleEnd(e.target.value)}
                            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-805 text-slate-805 dark:text-slate-100 rounded-xl outline-none font-semibold font-mono"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-750 block">Impact *:</label>
                        <input 
                          type="text" 
                          value={impact} 
                          onChange={(e) => setImpact(e.target.value)}
                          placeholder="e.g. Service downtime info"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-xl outline-none text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Requester Info Details Form */}
                  <div className="space-y-4 border-t border-slate-100 dark:border-slate-800/80 pt-4">
                    <h3 className="text-xs font-black text-indigo-650 dark:text-indigo-400 uppercase tracking-wider">Requester Details</h3>
                    
                    {/* Search officer dropdown */}
                    <div className="space-y-1">
                      <label className="text-xs font-black text-slate-500 block">Search / Select Officer (Optional):</label>
                      <select
                        onChange={(e) => handleSelectRequesterOfficer(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-150 rounded-xl outline-none text-xs font-bold cursor-pointer"
                      >
                        <option value="">-- Select Officer --</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} ({emp.designation})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-750 block">Name:</label>
                        <input 
                          type="text" 
                          value={requesterName} 
                          onChange={(e) => setRequesterName(e.target.value)}
                          placeholder="Requester Name"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-850 dark:text-slate-100 rounded-xl outline-none text-xs font-bold"
                        />
                      </div>
                      
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-750 block">Designation:</label>
                        <input 
                          type="text" 
                          value={requesterDesignation} 
                          onChange={(e) => setRequesterDesignation(e.target.value)}
                          placeholder="Designation"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-850 dark:text-slate-100 rounded-xl outline-none text-xs font-bold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-750 block">Organization / Dept:</label>
                        <input 
                          type="text" 
                          value={requesterOrganization} 
                          onChange={(e) => setRequesterOrganization(e.target.value)}
                          placeholder="Organization"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-850 dark:text-slate-100 rounded-xl outline-none text-xs font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Implementers Details Form Grid */}
                  <div className="space-y-4 border-t border-slate-100 dark:border-slate-800/80 pt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-indigo-655 dark:text-indigo-400 uppercase tracking-wider">Implementer Details</h3>
                      <span className="text-xs font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">Team: {numTeamMembers}</span>
                    </div>

                    <div className="space-y-3">
                      {implementers.map((impl, idx) => {
                        const currentCellId = implementerCells[idx] ? parseInt(implementerCells[idx], 10) : '';
                        const filteredEmps = employees.filter(emp => emp.cellId === currentCellId);

                        return (
                          <div key={idx} className="p-3 bg-slate-50/50 dark:bg-slate-900/20 border border-slate-105 dark:border-slate-850 rounded-2xl space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-indigo-650 dark:text-indigo-400">Implementer #{idx + 1} Selection:</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div>
                                <label className="text-xs font-bold text-slate-500 block">Select Cell:</label>
                                <select
                                  value={implementerCells[idx] || ''}
                                  onChange={(e) => {
                                    const newCells = [...implementerCells];
                                    newCells[idx] = e.target.value;
                                    setImplementerCells(newCells);
                                    handleImplementerChange(idx, 'name', '');
                                    handleImplementerChange(idx, 'designation', '');
                                  }}
                                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-150 rounded-lg outline-none text-xs font-semibold cursor-pointer"
                                >
                                  <option value="">-- Select Cell --</option>
                                  {cells.map((cell) => (
                                    <option key={cell.id} value={cell.id}>
                                      {cell.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="text-xs font-bold text-slate-500 block">Select Officer:</label>
                                <select
                                  disabled={!implementerCells[idx]}
                                  onChange={(e) => handleSelectImplementerOfficer(idx, e.target.value)}
                                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-150 rounded-lg outline-none text-xs font-semibold cursor-pointer disabled:bg-slate-100 disabled:dark:bg-slate-950"
                                >
                                  <option value="">-- Select Officer --</option>
                                  {filteredEmps.map((emp) => (
                                    <option key={emp.id} value={emp.id}>
                                      {emp.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/40">
                              <input 
                                type="text"
                                required
                                value={impl.name}
                                onChange={(e) => handleImplementerChange(idx, 'name', e.target.value)}
                                placeholder="Implementer Name"
                                className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-lg outline-none text-xs font-bold"
                              />
                              <input 
                                type="text"
                                required
                                value={impl.designation}
                                onChange={(e) => handleImplementerChange(idx, 'designation', e.target.value)}
                                placeholder="Designation"
                                className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-lg outline-none text-xs font-semibold"
                              />
                              <input 
                                type="text"
                                required
                                value={impl.organization}
                                onChange={(e) => handleImplementerChange(idx, 'organization', e.target.value)}
                                placeholder="Organization"
                                className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-805 dark:text-slate-100 rounded-lg outline-none text-xs font-semibold"
                              />
                            </div>

                          </div>
                        );
                      })}
                    </div>
                  </div>

                </Card>

                {/* Save button bottom */}
                <div className="flex items-center gap-3 justify-end">
                  <Button
                    type="submit"
                    disabled={saving}
                    variant="primary"
                    size="md"
                    className="font-bold shadow-lg shadow-indigo-500/10 cursor-pointer w-full"
                  >
                    <Save size={14} className="mr-2 inline" />
                    {saving ? 'Saving...' : editingFormId ? 'Update Request' : 'Save Request'}
                  </Button>
                </div>

              </form>
            ) : (
              /* Archive / History list on the Left */
              <div className="space-y-4">
                {archivedForms.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 italic text-sm">
                    No TAZ Request Form records found.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {archivedForms.map((form) => (
                      <Card 
                        key={form.id} 
                        className="p-5 border border-slate-100 dark:border-slate-805 bg-white dark:bg-slate-900/60 shadow-sm flex flex-col justify-between gap-3 hover:shadow-md transition-all rounded-2xl"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-800 dark:text-slate-200 font-mono">Ref: {form.ref || 'N/A'}</span>
                            <span className="text-xs text-slate-400">ID: #{form.id}</span>
                          </div>
                          
                          <p className="text-xs font-bold text-indigo-650 dark:text-indigo-400">{form.title}</p>
                          
                          <div className="text-xs text-slate-400 space-y-0.5 font-semibold">
                            <div>📅 Date: {formatDateToDMY(form.formDate)}</div>
                            <div>👥 Team Size: {form.numTeamMembers}</div>
                            <div>👤 Requester: {form.requesterName}</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 dark:border-slate-800/60 pt-2">
                          <button
                            onClick={() => {
                              // Load this form data into live state to display preview on the right
                              setEditingFormId(form.id);
                              setFormDate(form.formDate);
                              setRef(form.ref);
                              setTitle(form.title);
                              setPurpose(form.purpose);
                              setApplicationName(form.applicationName);
                              setRoutineDetails(form.routineDetails);
                              setSubroutineDetails(form.subroutineDetails);
                              setVersionInfo(form.versionInfo);
                              setNeedBackendAccess(form.needBackendAccess);
                              setNeedCoreFtpAccess(form.needCoreFtpAccess);
                              setNeedBrowserAccess(form.needBrowserAccess);
                              setBrowserPortChange(form.browserPortChange);
                              setDuringTxHour(form.duringTxHour);
                              setNumTeamMembers(form.numTeamMembers);
                              setApproxScheduleStart(form.approxScheduleStart);
                              setApproxScheduleEnd(form.approxScheduleEnd);
                              setExecScheduleStart(form.execScheduleStart);
                              setExecScheduleEnd(form.execScheduleEnd);
                              setImpact(form.impact);
                              setRequesterName(form.requesterName);
                              setRequesterDesignation(form.requesterDesignation);
                              setRequesterOrganization(form.requesterOrganization);
                              try {
                                setImplementers(JSON.parse(form.implementersJson));
                              } catch {}
                              showToast(`Loaded Request #${form.id} in live preview!`, 'success');
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-indigo-650 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 dark:hover:bg-indigo-950/20 rounded-lg cursor-pointer"
                            title="Load in Live Preview"
                          >
                            <Eye size={12} /> Live Preview
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit form ${form.id}`}
                            onClick={() => handleEdit(form)}
                            className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg cursor-pointer"
                            title="Edit Form"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete form ${form.id}`}
                            onClick={() => handleDelete(form.id)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-955/20 rounded-lg cursor-pointer"
                            title="Delete Form"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Pixel-Perfect A4 Live Preview (7 Columns width on desktop) */}
          <TazPrintView
            formDate={formDate}
            refValue={ref}
            title={title}
            purpose={purpose}
            applicationName={applicationName}
            routineDetails={routineDetails}
            subroutineDetails={subroutineDetails}
            versionInfo={versionInfo}
            needBackendAccess={needBackendAccess}
            needCoreFtpAccess={needCoreFtpAccess}
            needBrowserAccess={needBrowserAccess}
            browserPortChange={browserPortChange}
            duringTxHour={duringTxHour}
            numTeamMembers={numTeamMembers}
            approxScheduleStart={approxScheduleStart}
            approxScheduleEnd={approxScheduleEnd}
            execScheduleStart={execScheduleStart}
            execScheduleEnd={execScheduleEnd}
            impact={impact}
            requesterName={requesterName}
            requesterDesignation={requesterDesignation}
            requesterOrganization={requesterOrganization}
            implementers={implementers}
            saving={saving}
            editingFormId={editingFormId}
            onSave={() => handleSave()}
          />

        </div>

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          isOpen={!!formToDelete}
          title="Delete TAZ Form"
          description="Are you sure you want to delete this form record?"
          confirmText="Yes, Delete"
          cancelText="Cancel"
          variant="danger"
          onConfirm={confirmDelete}
          onCancel={() => setFormToDelete(null)}
        />
      </div>
    </AuthGuard>
  );
}
