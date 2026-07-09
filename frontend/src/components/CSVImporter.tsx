'use client';

import React, { useState, useRef } from 'react';
import Papa from 'papaparse';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowRight,
  Trash2,
  Sun,
  Moon,
  Database,
  Check,
  AlertCircle
} from 'lucide-react';

interface CRMLead {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE' | '';
  crm_note: string;
  data_source: 'leads_on_demand' | 'meridian_tower' | 'eden_park' | 'varah_swamy' | 'sarjapur_plots' | '';
  possession_time: string;
  description: string;
}

interface SkippedRecord {
  rawRecord: any;
  reason: string;
}

interface ImportResponse {
  summary: {
    totalImported: number;
    totalSkipped: number;
    totalProcessed: number;
  };
  imported: CRMLead[];
  skipped: SkippedRecord[];
}

export default function CSVImporter() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [file, setFile] = useState<File | null>(null);
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [apiEndpoint, setApiEndpoint] = useState(
    process.env.NEXT_PUBLIC_API_URL 
      ? `${process.env.NEXT_PUBLIC_API_URL}/api/import` 
      : 'http://localhost:5000/api/import'
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [result, setResult] = useState<ImportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeResultTab, setActiveResultTab] = useState<'success' | 'skipped'>('success');
  const [darkMode, setDarkMode] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Toggle Dark Mode
  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.csv')) {
        processFile(droppedFile);
      } else {
        setError('Please upload a valid CSV file.');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Parse CSV File locally for Preview (Step 2)
  const processFile = (fileToProcess: File) => {
    setFile(fileToProcess);
    setError(null);

    Papa.parse(fileToProcess, {
      header: true,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        if (results.errors.length > 0) {
          console.warn('CSV parsing warnings:', results.errors);
        }

        if (results.data && results.data.length > 0) {
          // Extract headers
          const headers = Object.keys(results.data[0] as any);
          setRawHeaders(headers);
          setPreviewRows(results.data);
          setStep(2); // Go to preview step
        } else {
          setError('The uploaded CSV file appears to be empty.');
          setFile(null);
        }
      },
      error: (err) => {
        setError(`Failed to parse CSV file: ${err.message}`);
        setFile(null);
      }
    });
  };

  // Confirm Import & Send to Backend API (Step 3)
  const handleConfirmImport = async () => {
    setIsProcessing(true);
    setError(null);
    setStep(3);
    setProgress(15);
    setProgressText('Preparing records and pre-filtering...');

    try {
      // Simulate real-time progress update for UI feedback
      const timer1 = setTimeout(() => {
        setProgress(40);
        setProgressText('Sending batches to AI engine...');
      }, 600);
      
      const timer2 = setTimeout(() => {
        setProgress(75);
        setProgressText('AI is mapping columns and parsing leads...');
      }, 1500);

      // Perform API Request
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: previewRows
        })
      });

      clearTimeout(timer1);
      clearTimeout(timer2);

      setProgress(95);
      setProgressText('Compiling final structured leads list...');

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with status ${response.status}`);
      }

      const responseData: ImportResponse = await response.json();
      
      setProgress(100);
      setProgressText('Processing complete!');
      
      setTimeout(() => {
        setResult(responseData);
        setStep(4);
        setIsProcessing(false);
      }, 400);

    } catch (err: any) {
      console.error('Import error:', err);
      setError(err.message || 'An unexpected error occurred during processing.');
      setIsProcessing(false);
      setStep(2); // Return to preview step so user can try again
    }
  };

  const handleReset = () => {
    setFile(null);
    setRawHeaders([]);
    setPreviewRows([]);
    setResult(null);
    setError(null);
    setStep(1);
    setProgress(0);
    setProgressText('');
  };

  // Render badges for CRM Status
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'SALE_DONE':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/40">
            Sale Done
          </span>
        );
      case 'GOOD_LEAD_FOLLOW_UP':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/40">
            Good Lead
          </span>
        );
      case 'DID_NOT_CONNECT':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-800 border border-zinc-200 dark:bg-zinc-800/60 dark:text-zinc-300 dark:border-zinc-700/40">
            Not Dialed
          </span>
        );
      case 'BAD_LEAD':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/40">
            Bad Lead
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 dark:bg-slate-800 dark:text-slate-400">
            Unknown
          </span>
        );
    }
  };

  return (
    <div className={`min-h-screen font-sans ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'} transition-colors duration-300`}>
      
      {/* Header Bar */}
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-50 dark:border-slate-800/60 dark:bg-slate-900/80 transition-colors">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-coral-500 to-orange-500 flex items-center justify-center shadow-md shadow-orange-500/20 bg-orange-500">
              <Database className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent dark:from-orange-400 dark:to-orange-500">
                GrowEasy
              </span>
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 ml-1.5 uppercase tracking-wider">
                CRM Portal
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* API Config Box */}
            <div className="hidden sm:flex items-center gap-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg p-1.5 px-3 bg-slate-50 dark:bg-slate-950">
              <span className="text-slate-400 font-medium">Backend:</span>
              <input
                type="text"
                value={apiEndpoint}
                onChange={(e) => setApiEndpoint(e.target.value)}
                className="bg-transparent font-mono outline-none text-slate-600 dark:text-slate-300 w-44"
                title="Backend Endpoint URL"
              />
            </div>
            
            {/* Theme Toggle */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
              aria-label="Toggle Theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Banner */}
        <div className="text-center sm:text-left mb-10">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent dark:from-white dark:to-slate-300">
            Intelligent CSV Importer
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-2xl">
            Upload lead spreadsheets with any headers or structure. Our AI system automatically parses, maps, and standardizes records into your CRM.
          </p>
        </div>

        {/* Wizard Steps */}
        <div className="mb-10 max-w-3xl mx-auto">
          <div className="flex items-center justify-between relative">
            {/* Connection Line */}
            <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-slate-200 dark:bg-slate-800 -translate-y-1/2 -z-10" />
            <div 
              className="absolute left-0 top-1/2 h-0.5 bg-orange-500 -translate-y-1/2 -z-10 transition-all duration-300"
              style={{ width: `${((step - 1) / 3) * 100}%` }}
            />

            {[
              { label: 'Upload', s: 1 },
              { label: 'Preview', s: 2 },
              { label: 'Extraction', s: 3 },
              { label: 'Complete', s: 4 }
            ].map((st) => (
              <div key={st.s} className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  step === st.s
                    ? 'bg-orange-500 text-white ring-4 ring-orange-500/20'
                    : step > st.s
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white border-2 border-slate-200 text-slate-400 dark:bg-slate-900 dark:border-slate-800'
                }`}>
                  {step > st.s ? <Check className="w-4 h-4" /> : st.s}
                </div>
                <span className={`text-[11px] font-semibold mt-2 tracking-wide uppercase ${
                  step === st.s
                    ? 'text-orange-500'
                    : step > st.s
                    ? 'text-emerald-500'
                    : 'text-slate-400 dark:text-slate-500'
                }`}>
                  {st.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/30 dark:bg-red-950/20 transition-all animate-in fade-in slide-in-from-top-2">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-red-800 dark:text-red-300">Action Required</h3>
                <p className="text-xs text-red-700 dark:text-red-400 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Step Cards */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden dark:bg-slate-900 dark:border-slate-800/60 transition-all">
          
          {/* Step 1: Upload View */}
          {step === 1 && (
            <div className="p-8 sm:p-12 text-center">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`max-w-2xl mx-auto border-2 border-dashed rounded-2xl p-10 transition-all cursor-pointer ${
                  isDragging 
                    ? 'border-orange-500 bg-orange-50/50 dark:bg-orange-950/10'
                    : 'border-slate-200 hover:border-orange-500/60 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
                onClick={triggerFileInput}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".csv"
                  className="hidden"
                />
                <div className="w-16 h-16 rounded-2xl bg-orange-50 dark:bg-orange-950/20 flex items-center justify-center mx-auto mb-4 border border-orange-100 dark:border-orange-900/30 text-orange-500 transition-transform group-hover:scale-105">
                  <Upload className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">Import Leads via CSV</h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 max-w-sm mx-auto">
                  Drag and drop your spreadsheet here, or <span className="text-orange-500 font-semibold hover:underline">browse files</span>. Supported file format: .csv (max 5MB)
                </p>
                <div className="mt-6 flex flex-wrap gap-2 justify-center text-[10px] font-semibold text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/60">
                  <span className="uppercase tracking-wider">Required Schema:</span>
                  <span>name</span> • <span>email or mobile</span> • <span>crm_status</span> • <span>data_source</span>
                </div>
              </div>
              
              <div className="mt-8 border-t border-slate-100 dark:border-slate-800/60 pt-6">
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    // Generate a quick sample CSV download
                    const csvContent = "data:text/csv;charset=utf-8,Lead Creation Date,Client Name,Primary Mail,Prefix,Contact No,Company Name,City,Lead Status,Source,Remarks\n2026-05-13 14:20:48,John Doe,john.doe@example.com,+91,9876543210,GrowEasy,Mumbai,GOOD_LEAD_FOLLOW_UP,leads_on_demand,Wants a demo call next week\n2026-05-13 14:25:30,Sarah Johnson,sarah.johnson@example.com,,+919876543211,Tech Solutions,,DID_NOT_CONNECT,meridian_tower,Called multiple times no answer\n,Invalid Row Lacks Contacts,no-phone-or-email-here,,,,,,,\n";
                    const encodedUri = encodeURI(csvContent);
                    const link = document.createElement("a");
                    link.setAttribute("href", encodedUri);
                    link.setAttribute("download", "groweasy_sample_leads.csv");
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-orange-500 font-medium hover:underline dark:text-slate-400"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-orange-500" />
                  Download Sample CSV Template
                </a>
              </div>
            </div>
          )}

          {/* Step 2: Preview View */}
          {step === 2 && (
            <div className="flex flex-col h-[70vh]">
              {/* Toolbar */}
              <div className="p-4 border-b border-slate-200/80 bg-slate-50 dark:bg-slate-900/60 dark:border-slate-800/60 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-orange-100 rounded-lg text-orange-600 dark:bg-orange-950/20 dark:text-orange-400">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-white leading-none">
                      {file?.name}
                    </h3>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Parsed {previewRows.length} raw rows
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-800 text-xs font-semibold rounded-lg text-slate-500 hover:text-red-500 hover:bg-red-50/20 dark:text-slate-400 dark:hover:bg-red-950/10 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Discard
                  </button>
                  <button
                    onClick={handleConfirmImport}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-orange-500 hover:bg-orange-600 text-xs font-bold rounded-lg text-white shadow-md shadow-orange-500/10 transition-all"
                  >
                    Confirm Import
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Responsive scrollable table container */}
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
                      <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider w-16 text-center">
                        Row
                      </th>
                      {rawHeaders.map((header) => (
                        <th
                          key={header}
                          className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {previewRows.map((row, idx) => (
                      <tr 
                        key={idx} 
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all"
                      >
                        <td className="px-4 py-2.5 text-xs font-semibold text-slate-400 dark:text-slate-500 text-center bg-slate-50/20 dark:bg-slate-950/10">
                          {idx + 1}
                        </td>
                        {rawHeaders.map((header) => (
                          <td
                            key={header}
                            className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 max-w-[200px] truncate"
                            title={row[header]}
                          >
                            {row[header] !== undefined && row[header] !== null ? String(row[header]) : ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Step 3: Loading View */}
          {step === 3 && (
            <div className="p-12 text-center max-w-md mx-auto">
              <div className="relative w-20 h-20 mx-auto mb-6">
                <div className="absolute inset-0 rounded-full border-4 border-orange-100 dark:border-orange-950/40" />
                <div 
                  className="absolute inset-0 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" 
                  style={{ animationDuration: '0.8s' }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-orange-500">
                  <Loader2 className="w-7 h-7 animate-pulse" />
                </div>
              </div>
              
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">Mapping CSV leads via AI</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{progressText}</p>
              
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full mt-6 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-orange-500 to-amber-500 h-full rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              
              <div className="flex justify-between text-[10px] text-slate-400 dark:text-slate-500 mt-2 font-semibold">
                <span>{progress}% Completed</span>
                <span>Wait time: ~3s</span>
              </div>
            </div>
          )}

          {/* Step 4: Display Parsed Result View */}
          {step === 4 && result && (
            <div className="flex flex-col h-[75vh]">
              {/* Summary Cards */}
              <div className="p-6 bg-slate-50/50 border-b border-slate-200/80 dark:bg-slate-900/40 dark:border-slate-800/60 grid grid-cols-2 md:grid-cols-4 gap-4">
                
                <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm dark:bg-slate-950 dark:border-slate-800/40">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Processed</span>
                  <span className="text-2xl font-extrabold text-slate-800 dark:text-white mt-1 block">
                    {result.summary.totalProcessed}
                  </span>
                </div>
                
                <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm dark:bg-slate-950 dark:border-slate-800/40">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Successfully Imported</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                      {result.summary.totalImported}
                    </span>
                    <span className="text-xs font-semibold text-emerald-600/80 bg-emerald-50 dark:bg-emerald-950/20 px-1.5 py-0.5 rounded">
                      {((result.summary.totalImported / result.summary.totalProcessed) * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm dark:bg-slate-950 dark:border-slate-800/40">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Skipped</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                      {result.summary.totalSkipped}
                    </span>
                    {result.summary.totalSkipped > 0 && (
                      <span className="text-xs font-semibold text-amber-600/80 bg-amber-50 dark:bg-amber-950/20 px-1.5 py-0.5 rounded">
                        {((result.summary.totalSkipped / result.summary.totalProcessed) * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    onClick={handleReset}
                    className="w-full md:w-auto px-4 py-2 bg-orange-500 hover:bg-orange-600 text-xs font-bold rounded-lg text-white shadow-md shadow-orange-500/10 transition-all flex items-center justify-center gap-2"
                  >
                    Import Another File
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="border-b border-slate-200/80 dark:border-slate-800/60 px-6 bg-white dark:bg-slate-900 flex justify-between items-center">
                <div className="flex gap-4">
                  <button
                    onClick={() => setActiveResultTab('success')}
                    className={`py-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
                      activeResultTab === 'success'
                        ? 'border-orange-500 text-orange-500'
                        : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Success Records ({result.imported.length})
                  </button>
                  <button
                    onClick={() => setActiveResultTab('skipped')}
                    className={`py-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
                      activeResultTab === 'skipped'
                        ? 'border-orange-500 text-orange-500'
                        : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    Skipped Records ({result.skipped.length})
                  </button>
                </div>
              </div>

              {/* Tab Content Tables */}
              <div className="flex-1 overflow-auto">
                {activeResultTab === 'success' ? (
                  result.imported.length === 0 ? (
                    <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                      No leads were successfully imported. Check the skipped tab for details.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[1200px]">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Date Created</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Name</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Email</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Contact</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Company</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Location</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Status</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Source</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider max-w-[200px]">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                        {result.imported.map((lead, idx) => {
                          const dateObj = new Date(lead.created_at);
                          const formattedDate = isNaN(dateObj.getTime())
                            ? lead.created_at
                            : dateObj.toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              });

                          return (
                            <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all">
                              <td className="px-4 py-3 text-xs font-medium text-slate-500 dark:text-slate-400">{formattedDate}</td>
                              <td className="px-4 py-3 text-xs font-bold text-slate-800 dark:text-white">{lead.name}</td>
                              <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 font-medium">{lead.email || '—'}</td>
                              <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 font-mono">
                                {lead.country_code ? `${lead.country_code} ` : ''}{lead.mobile_without_country_code || '—'}
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{lead.company || '—'}</td>
                              <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                                {[lead.city, lead.state, lead.country].filter(Boolean).join(', ') || '—'}
                              </td>
                              <td className="px-4 py-3 text-xs">{renderStatusBadge(lead.crm_status)}</td>
                              <td className="px-4 py-3 text-xs">
                                {lead.data_source ? (
                                  <span className="font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">
                                    {lead.data_source}
                                  </span>
                                ) : '—'}
                              </td>
                              <td 
                                className="px-4 py-3 text-xs text-slate-400 dark:text-slate-500 max-w-[250px] truncate"
                                title={lead.crm_note}
                              >
                                {lead.crm_note || '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )
                ) : (
                  result.skipped.length === 0 ? (
                    <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                      No records were skipped! All CSV leads were successfully processed.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[800px]">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
                          <th className="px-6 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider w-1/4">Reason for Skip</th>
                          <th className="px-6 py-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Raw Record Content</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                        {result.skipped.map((skip, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all align-top">
                            <td className="px-6 py-4 text-xs font-semibold text-red-600 dark:text-red-400 flex items-start gap-1.5">
                              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                              {skip.reason}
                            </td>
                            <td className="px-6 py-4 text-xs font-mono text-slate-500 dark:text-slate-400 max-w-3xl overflow-auto whitespace-pre-wrap leading-relaxed">
                              {JSON.stringify(skip.rawRecord, null, 2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                )}
              </div>
            </div>
          )}

        </div>
        
        {/* Footer info */}
        <div className="mt-8 text-center text-[11px] text-slate-400 dark:text-slate-500">
          GrowEasy CRM Lead Processing Pipeline • Designed with Gemini AI Integration
        </div>

      </main>
    </div>
  );
}
