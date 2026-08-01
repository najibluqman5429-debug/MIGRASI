
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  BarChart3 as BarChartIcon, 
  FileText as FileTextIcon, 
  Database as DatabaseIcon, 
  Sparkles as SparkleIcon,
  TriangleAlert,
  BookOpen as BookOpenIcon
} from 'lucide-react';
import Header from './components/Header';
import ProgressForm from './components/ProgressForm';
import Dashboard from './components/Dashboard';
import Reports from './components/Reports';
import DataManagement from './components/DataManagement';
import { Literasi } from './components/Literasi';
import ParentView from './components/ParentView';
import { ReadingRecord, Student, CloudConfig, ClassOption } from './types';
import { User, Shield, GraduationCap, ArrowRight, Loader2, Sparkles, ChevronRight, Lock, LogIn, Search } from 'lucide-react';
import { forceId, normalizeString } from './utils';
import { motion, AnimatePresence } from 'motion/react';
import { auth } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User as FirebaseUser } from 'firebase/auth';
import { dataService } from './services/dataService';

type Tab = 'input' | 'dashboard' | 'reports' | 'literasi' | 'data';

const SCHOOL_LOGO_URL = "/pwa-512x512.png";

// Utility function for robust fetch with retries (Exponential Backoff)
const fetchWithRetry = async (url: string, options: RequestInit = {}, retries = 3, backoff = 1000): Promise<Response> => {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return response;
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise(res => setTimeout(res, backoff * Math.pow(2, i)));
    }
  }
  throw new Error("Fetch failed after retries");
};

const App: React.FC = () => {
  const [authMode, setAuthMode] = useState<'NONE' | 'GURU' | 'IBU_BAPA'>('NONE');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [parentChild, setParentChild] = useState<Student | null>(null);
  
  // New Parent Flow States
  const [parentLoginMode, setParentLoginMode] = useState<'LOGIN' | 'LOOKUP'>('LOGIN');
  const [lookupEmail, setLookupEmail] = useState('');
  const [foundStudent, setFoundStudent] = useState<Student | null>(null);
  const [studentIdInput, setStudentIdInput] = useState('');

  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  // States to track Firestore subscriptions loading
  const [isLoadingStudents, setIsLoadingStudents] = useState(true);
  const [isLoadingRecords, setIsLoadingRecords] = useState(true);
  const [forceCloseLoader, setForceCloseLoader] = useState(false);

  // Fallback timer to ensure user is not stuck on loading screen if network is slow/offline
  useEffect(() => {
    let timer: any;
    if (authMode !== 'NONE' && (isLoadingStudents || isLoadingRecords)) {
      timer = setTimeout(() => {
        setForceCloseLoader(true);
      }, 7000); // 7 seconds timeout fallback
    } else {
      setForceCloseLoader(false);
    }
    return () => clearTimeout(timer);
  }, [authMode, isLoadingStudents, isLoadingRecords]);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setShowInstallBtn(false);
    }
  };

  const ADMIN_PASSWORD = "SERQI789";

  const [isAdmin, setIsAdmin] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passError, setPassError] = useState(false);

  const [activeTab, setActiveTab] = useState<Tab>('input');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSuccess, setSyncSuccess] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('serqi_dark_mode');
      return saved ? JSON.parse(saved) : false;
    } catch (e) { return false; }
  });
  
  const STORAGE_KEY_STUDENTS = 'serqi_stds_v20';
  const STORAGE_KEY_RECORDS = 'serqi_recs_v20';
  const STORAGE_KEY_CONFIG = 'serqi_conf_v20';

  const [rawRecords, setRawRecords] = useState<ReadingRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // Hydrate records with names from current students list
  const records = useMemo(() => {
    return rawRecords.map(r => ({
      ...r,
      studentName: students.find(s => forceId(s.ID_MURID) === forceId(r.studentId))?.NAMA_MURID || "MURID",
      className: students.find(s => forceId(s.ID_MURID) === forceId(r.studentId))?.KELAS || "-"
    }));
  }, [rawRecords, students]);
  const [cloudConfig, setCloudConfig] = useState<CloudConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
      return saved ? JSON.parse(saved) : { isEnabled: false, projectUrl: '', apiKey: '', lastSync: null };
    } catch (e) { return { isEnabled: false, projectUrl: '', apiKey: '', lastSync: null }; }
  });

  // FETCH SEMUA DATA DARI CLOUD (LOAD CLOUD AS MASTER)
  const fetchCloudData = useCallback(async (silent = false) => {
    if (!cloudConfig.projectUrl) return;
    if (!silent) setIsSyncing(true);
    setSyncError(null);

    try {
      const baseUrl = cloudConfig.projectUrl.split('?')[0];
      const res = await fetchWithRetry(`${baseUrl}?action=fetch&v=${Date.now()}`);
      
      const cloudData = await res.json();
      
      // Clean Murid Data
      const formattedStds = (cloudData.students || []).map((s: any) => ({
        ID_MURID: forceId(s.ID_MURID),
        NAMA_MURID: normalizeString(s.NAMA_MURID),
        KELAS: normalizeString(s.KELAS),
        TAHAP: parseInt(s.TAHAP || 1),
        STATUS_MURID: (s.STATUS_MURID === 'TIDAK_AKTIF' || s.STATUS_MURID === 'TIDAK AKTIF') ? 'TIDAK_AKTIF' : 'AKTIF',
        EMEL_DELIMA: s.EMEL_DELIMA || ''
      }));

      // Clean Rekod Data
      const formattedRecs = (cloudData.records || []).map((r: any) => ({
        id: r.ID_REKOD || `REC-${r.TARIKH}-${r.ID_MURID}`,
        studentId: forceId(r.ID_MURID),
        readingType: r.JENIS,
        readingStatus: r.STATUS,
        page: String(r.MUKA_SURAT),
        notes: r.CATATAN || '',
        juzuk: r.JUZUK ? parseInt(r.JUZUK) : undefined,
        isKhatam: r.KHATAM === "YA",
        timestamp: r.TARIKH,
        studentName: formattedStds.find((s: Student) => s.ID_MURID === forceId(r.ID_MURID))?.NAMA_MURID || "MURID",
        className: formattedStds.find((s: Student) => s.ID_MURID === forceId(r.ID_MURID))?.KELAS || "-"
      })).sort((a: any, b: any) => b.timestamp.localeCompare(a.timestamp));

      setStudents(formattedStds);
      setRawRecords(formattedRecs);
      setCloudConfig(prev => ({ ...prev, lastSync: new Date().toISOString() }));
      
      // Update local cache as backup
      localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify(formattedStds));
      localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(formattedRecs));
    } catch (e) {
      setSyncError("Cloud Sync Gagal. Sila periksa URL WebApp GAS.");
      // If error, try to load from local as fallback
      const savedStds = localStorage.getItem(STORAGE_KEY_STUDENTS);
      const savedRecs = localStorage.getItem(STORAGE_KEY_RECORDS);
      if (savedStds) setStudents(JSON.parse(savedStds));
      if (savedRecs) setRawRecords(JSON.parse(savedRecs));
    } finally {
      setIsSyncing(false);
    }
  }, [cloudConfig.projectUrl]);

  // AWALAN: Load dari cloud sebaik sahaja App bermula
  useEffect(() => {
    if (cloudConfig.projectUrl) {
      fetchCloudData();
    }
  }, [fetchCloudData, cloudConfig.projectUrl]);

  // SAVE REKOD KE CLOUD (FIRESTORE)
  const saveRecordCloud = async (recordData: ReadingRecord) => {
    setIsSyncing(true);
    try {
      await dataService.saveRecord({
        ...recordData,
        teacherId: user?.uid || 'anonymous'
      });
      setSyncSuccess("Rekod berjaya disimpan ke Cloud!");
      setTimeout(() => setSyncSuccess(null), 3000);
    } catch (e: any) {
      let msg = "Gagal simpan rekod ke Cloud Firebase.";
      try {
        const parsed = JSON.parse(e.message);
        if (parsed.error.includes("permissions")) msg = "Akses ditolak. Sila log masuk dengan Google.";
      } catch { msg = e.message || msg; }
      setSyncError(msg);
    } finally {
      setIsSyncing(false);
    }
  };

  // SAVE MURID KE CLOUD (FIRESTORE)
  const saveStudentCloud = async (student: Student) => {
    setIsSyncing(true);
    setSyncError(null);
    console.log("Saving student to Cloud:", student.ID_MURID, student.STATUS_MURID);
    try {
      await dataService.saveStudent(student);
      setSyncSuccess(`Berjaya: ${student.NAMA_MURID} kini ${student.STATUS_MURID === 'AKTIF' ? 'Aktif' : 'dalam Arkib'}`);
      setTimeout(() => setSyncSuccess(null), 3000);
    } catch (e: any) {
      console.error("Cloud Save Error:", e);
      let msg = "Gagal kemaskini murid di Cloud Firebase.";
      try {
        const parsed = JSON.parse(e.message);
        if (parsed.error.includes("permissions")) msg = "Akses ditolak. Sila log masuk dengan Google untuk urusan murid.";
        else msg = `Ralat: ${parsed.error}`;
      } catch { msg = e.message || msg; }
      setSyncError(msg);
    } finally {
      setIsSyncing(false);
    }
  };

  // Refs for stable access in auth listener
  const authModeRef = React.useRef(authMode);
  const studentsRef = React.useRef(students);

  useEffect(() => {
    authModeRef.current = authMode;
  }, [authMode]);

  useEffect(() => {
    studentsRef.current = students;
  }, [students]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (isPreviewMode) return; 

      const currentAuthMode = authModeRef.current;
      const currentStudents = studentsRef.current;

      if (u) {
        const email = (u.email || '').toLowerCase().trim();
        const isAdminEmail = email === 'najibluqman5429@gmail.com';
        
        // Check if parent (look for student with this email)
        const child = currentStudents.find(s => {
          const studentEmail = (s.EMEL_DELIMA || '').toLowerCase().trim();
          return studentEmail === email && studentEmail !== '';
        });

        if (isAdminEmail) {
          setAuthMode('GURU');
          setLoginError('');
        } else if (child) {
          setParentChild(child);
          setAuthMode('IBU_BAPA');
          setLoginError('');
        } else if (currentAuthMode === 'NONE') {
          // Only auto-switch to GURU if no other mode is active
          setAuthMode('GURU');
          setLoginError('');
        }
      } else {
        // If not signed in to Firebase, only keep GURU or IBU_BAPA mode if they are already set 
        // (allows local session for unique ID login)
        if (currentAuthMode !== 'GURU' && currentAuthMode !== 'IBU_BAPA') {
          setAuthMode('NONE');
          setParentChild(null);
        }
      }
    });
    return () => unsub();
  }, [isPreviewMode]); // Removed authMode and students from deps to avoid re-subscribing and race conditions

  // Firebase Real-time listeners
  useEffect(() => {
    // 1. Students Subscription (Public)
    setIsLoadingStudents(true);
    const unsubStds = dataService.subscribeToStudents((data) => {
      setStudents(data);
      setIsLoadingStudents(false);
    });

    return () => unsubStds();
  }, []); // Only once

  useEffect(() => {
    // 2. Records Subscription
    let unsubRecs = () => {};
    
    if (user || authMode === 'IBU_BAPA' || authMode === 'GURU') {
      setIsLoadingRecords(true);
      const email = user ? (user.email || '').toLowerCase().trim() : '';
      const isTeacher = email === 'najibluqman5429@gmail.com' || authMode === 'GURU';
      
      const filterId = (isTeacher || !parentChild) ? undefined : parentChild.ID_MURID;

      unsubRecs = dataService.subscribeToRecords((data) => {
        setRawRecords(data);
        setIsLoadingRecords(false);
      }, filterId);
    } else {
      setIsLoadingRecords(false);
    }

    return () => unsubRecs();
  }, [user?.uid, parentChild?.ID_MURID, authMode]); // Re-subscribe only on auth or target child change
  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setLoginError('');
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (e: any) {
      setLoginError("Log masuk gagal: " + e.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (isPreviewMode) {
      setIsPreviewMode(false);
      setAuthMode('GURU');
      setParentChild(null);
      return;
    }
    await signOut(auth);
    setAuthMode('NONE');
    setParentChild(null);
    setStudentIdInput('');
    setLookupEmail('');
    setFoundStudent(null);
    setParentLoginMode('LOGIN');
  };

  const handleLookupId = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');
    setFoundStudent(null);
    
    if (students.length === 0) {
      setLoginError('Sistem sedang memuatkan data. Sila tunggu sebentar.');
      setIsLoggingIn(false);
      return;
    }

    setTimeout(() => {
      const email = lookupEmail.trim().toLowerCase();
      // Ensure we are checking students that are actually in memory
      const found = students.find(s => s.EMEL_DELIMA?.toLowerCase().trim() === email);
      
      if (found) {
        setFoundStudent(found);
      } else {
        setLoginError('Emel Delima tidak dijumpai. Sila pastikan emel adalah akaun DELIMA rasmi anak anda.');
      }
      setIsLoggingIn(false);
    }, 800);
  };

  const handleIdLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');
    
    if (students.length === 0) {
      setLoginError('Sistem sedang memuatkan data murid. Sila tunggu sebentar dan cuba lagi.');
      setIsLoggingIn(false);
      return;
    }

    setTimeout(() => {
      const id = studentIdInput.trim().toUpperCase();
      const found = students.find(s => s.ID_MURID.toUpperCase() === id);
      
      if (found) {
        setParentChild(found);
        setAuthMode('IBU_BAPA');
      } else {
        setLoginError('ID Murid tidak sah. Pastikan anda menggunakan ID yang betul (Contoh: M0001). Semak ID jika lupa.');
      }
      setIsLoggingIn(false);
    }, 800);
  };

  const activeStudents = useMemo(() => students.filter(s => s.STATUS_MURID === 'AKTIF'), [students]);

  const availableClasses = useMemo(() => {
    const classesMap = new Map<string, ClassOption>();
    activeStudents.forEach(s => {
      const name = normalizeString(s.KELAS);
      if (name && !classesMap.has(name)) {
        classesMap.set(name, { id: name.replace(/\s+/g, '-'), name, grade: s.TAHAP });
      }
    });
    return Array.from(classesMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [activeStudents]);

  if (authMode === 'NONE') {
    return (
      <div className="min-h-screen bg-[#050816] flex items-center justify-center p-4 overflow-hidden relative">
        {/* Background Glow */}
        <div className="absolute top-[-120px] left-[-80px] w-[350px] h-[350px] bg-purple-600/30 blur-3xl rounded-full" />
        <div className="absolute bottom-[-120px] right-[-80px] w-[350px] h-[350px] bg-blue-500/20 blur-3xl rounded-full" />

        {/* Phone Mockup */}
        <div className="relative z-10 w-[390px] max-w-full rounded-[42px] border-[10px] border-black bg-black shadow-[0_20px_80px_rgba(0,0,0,0.6)] overflow-hidden scale-90 md:scale-100">
          {/* Notch */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-7 bg-black rounded-b-3xl z-30" />

          {/* App Screen */}
          <div className="min-h-[820px] bg-[#0B1020] relative overflow-hidden flex flex-col">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.18),transparent_35%)]" />

            <div className="relative z-10 px-6 pt-20 pb-8 flex flex-col justify-between flex-1">
              {/* Top Branding */}
              <div>
                <div className="flex items-center gap-4 mb-10">
                  <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-purple-500/30 overflow-hidden">
                    <img src={SCHOOL_LOGO_URL} alt="Logo" className="w-full h-full object-cover scale-110" />
                  </div>

                  <div>
                    <h1 className="text-white text-3xl font-black tracking-wide">
                      SERQI
                    </h1>
                    <p className="text-white/50 text-xs font-bold uppercase tracking-widest">
                      Sistem E-Rekod Quran Iqra
                    </p>
                  </div>
                </div>

                {/* Hero Text */}
                <div className="space-y-4 mb-10">
                  <div>
                    <p className="text-purple-400 uppercase tracking-[0.25em] text-[10px] font-black mb-2">
                      SMART ISLAMIC TRACKING PLATFORM
                    </p>

                    <h2 className="text-3xl font-black leading-tight text-white mb-2">
                      Rekod Bacaan Quran
                      <span className="block text-purple-400">
                        Lebih Mudah dan Sistematik
                      </span>
                    </h2>
                  </div>

                  <p className="text-white/60 leading-relaxed text-xs font-medium">
                    Platform digital moden untuk <span className="text-white font-bold">guru, murid dan ibu bapa</span> mengurus rekod bacaan Al-Quran secara sistematik.
                  </p>
                </div>

                {/* Guru Login Box */}
                <div className="mb-8 rounded-[32px] border border-emerald-500/20 bg-emerald-500/5 backdrop-blur-xl p-6 shadow-2xl space-y-4">
                  {showInstallBtn && (
                    <button 
                      onClick={handleInstallClick}
                      className="w-full mb-2 bg-gradient-to-r from-blue-600 to-indigo-600 p-3 rounded-xl text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 hover:scale-[1.02] active:scale-95 transition-all"
                    >
                      <Sparkles size={14} /> Pasang Aplikasi (Install App)
                    </button>
                  )}
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-2xl shadow-xl shadow-emerald-500/20">
                      <GraduationCap className="text-white" size={28} />
                    </div>

                    <div>
                      <h3 className="text-white text-xl font-black uppercase">
                        Log Masuk Guru
                      </h3>
                      <p className="text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                        Akses Penuh Pengurusan & Rekod
                      </p>
                    </div>
                  </div>

                  <p className="text-white/60 text-[11px] font-medium leading-relaxed">
                    Khusus untuk guru mendaftar bacaan murid, memantau prestasi, dan mengurus pangkalan data sekolah.
                  </p>

                  <button 
                    onClick={handleGoogleLogin}
                    disabled={isLoggingIn}
                    className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 py-4 text-white font-black text-xs tracking-[0.2em] shadow-lg shadow-emerald-500/20 hover:scale-[1.02] active:scale-95 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isLoggingIn ? <Loader2 className="animate-spin" size={18} /> : (
                      <>
                        GUNA GOOGLE DELIMA <LogIn size={16} />
                      </>
                    )}
                  </button>
                </div>

                {/* Google Login (Alternate/Generic) - Hidden or kept below if needed, but the user asked for a box above */}
                {/* We can remove the old generic button to focus on the Guru Box */}
                

                {/* Divider */}
                <div className="relative py-8">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/10" />
                  </div>

                  <div className="relative flex justify-center">
                    <span className="bg-[#0B1020] px-4 text-[10px] font-black tracking-[0.3em] uppercase text-white/40">
                      atau
                    </span>
                  </div>
                </div>

                {/* Parent Access */}
                <div className="rounded-[32px] border border-white/10 bg-white/5 backdrop-blur-xl p-6 shadow-2xl space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-2xl shadow-xl">
                      <User className="text-white" size={28} />
                    </div>

                    <div>
                      <h3 className="text-white text-xl font-black uppercase">
                        {parentLoginMode === 'LOGIN' ? 'Log Masuk Ibu Bapa' : 'Semak ID Murid'}
                      </h3>
                      <p className="text-white/50 text-[10px] font-bold uppercase tracking-wider">
                        {parentLoginMode === 'LOGIN' ? 'Guna ID unik anak anda' : 'Guna Emel DELIMA anak'}
                      </p>
                    </div>
                  </div>

                  {parentLoginMode === 'LOGIN' ? (
                    <form onSubmit={handleIdLogin} className="space-y-4">
                      <button 
                        type="button"
                        onClick={() => {
                          setParentLoginMode('LOOKUP');
                          setLoginError('');
                        }}
                        className="w-full text-center py-3 px-4 border-2 border-purple-500 bg-purple-500/20 rounded-2xl text-white text-xs font-black uppercase tracking-[0.2em] hover:bg-purple-500/30 transition-all flex items-center justify-center gap-2 group shadow-lg shadow-purple-500/10"
                      >
                        <Search size={16} className="group-hover:scale-110 transition-transform" />
                        SEMAK ID MURID DI SINI
                      </button>

                      <div className="relative">
                        <input
                          type="text"
                          required
                          value={studentIdInput}
                          onChange={(e) => setStudentIdInput(e.target.value)}
                          placeholder="Masukkan ID Murid (Contoh: M0001)"
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white text-sm font-bold placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all uppercase"
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20">
                          <Lock size={18} />
                        </div>
                      </div>

                      {loginError && <p className="text-[9px] font-bold text-rose-500 uppercase tracking-widest px-1 animate-bounce">{loginError}</p>}

                      <button 
                        type="submit"
                        disabled={isLoggingIn}
                        className="w-full rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 py-4 text-white font-black text-xs tracking-[0.2em] shadow-lg shadow-purple-500/20 hover:scale-[1.02] active:scale-95 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {isLoggingIn ? <Loader2 className="animate-spin" size={18} /> : (
                          <>
                            LOG MASUK <ArrowRight size={16} />
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      {foundStudent ? (
                        <div className="bg-purple-600/20 border border-purple-500/30 rounded-2xl p-4 text-center animate-in zoom-in-95 duration-300">
                          <p className="text-white/60 text-[9px] font-black uppercase tracking-widest mb-1">ID Murid Ditemui:</p>
                          <p className="text-white text-2xl font-black mb-1">{foundStudent.ID_MURID}</p>
                          <p className="text-purple-300 text-[10px] font-bold uppercase">{foundStudent.NAMA_MURID}</p>
                          
                          <button 
                            onClick={() => {
                              setStudentIdInput(foundStudent.ID_MURID);
                              setParentLoginMode('LOGIN');
                              setFoundStudent(null);
                            }}
                            className="mt-4 w-full bg-white text-purple-600 rounded-xl py-2 text-[10px] font-black uppercase tracking-widest hover:bg-white/90 transition-colors"
                          >
                            Guna ID ini untuk log masuk
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleLookupId} className="space-y-4">
                          <div className="relative">
                            <input
                              type="email"
                              required
                              value={lookupEmail}
                              onChange={(e) => setLookupEmail(e.target.value)}
                              placeholder="Emel DELIMA Anak"
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white text-sm font-bold placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20">
                              <Sparkles size={18} />
                            </div>
                          </div>

                          {loginError && <p className="text-[9px] font-bold text-rose-500 uppercase tracking-widest px-1 animate-bounce">{loginError}</p>}

                          <button 
                            type="submit"
                            disabled={isLoggingIn}
                            className="w-full rounded-2xl bg-indigo-600 py-4 text-white font-black text-xs tracking-[0.2em] shadow-lg shadow-indigo-500/20 hover:scale-[1.02] active:scale-95 transition-all duration-300 disabled:opacity-50"
                          >
                            {isLoggingIn ? <Loader2 className="animate-spin mx-auto" size={18} /> : "SEMAK ID"}
                          </button>
                        </form>
                      )}
                      
                      <button 
                        type="button"
                        onClick={() => {
                          setParentLoginMode('LOGIN');
                          setLoginError('');
                          setFoundStudent(null);
                        }}
                        className="w-full text-center text-white/40 text-[10px] font-black uppercase tracking-widest hover:text-white/60 transition-colors"
                      >
                        Kembali ke Log Masuk
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Info/Stats */}
              <div className="pt-8">
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center backdrop-blur-xl">
                    <p className="text-white text-lg font-black leading-tight">24/7</p>
                    <p className="text-white/40 text-[8px] font-black uppercase tracking-widest mt-1">Akses</p>
                  </div>

                  <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center backdrop-blur-xl">
                    <p className="text-white text-lg font-black leading-tight">Cloud</p>
                    <p className="text-white/40 text-[8px] font-black uppercase tracking-widest mt-1">Secure</p>
                  </div>

                  <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center backdrop-blur-xl">
                    <p className="text-white text-lg font-black leading-tight">Live</p>
                    <p className="text-white/40 text-[8px] font-black uppercase tracking-widest mt-1">Realtime</p>
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em]">
                    SERQI V2.0 • SK BUKIT RAMBAI, MELAKA 2026•
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isDataLoading = authMode !== 'NONE' && (isLoadingStudents || isLoadingRecords) && !forceCloseLoader;

  if (isDataLoading) {
    return (
      <div className="min-h-screen bg-[#070b19] flex flex-col items-center justify-center p-6 text-white overflow-hidden relative">
        {/* Animated background glow */}
        <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] bg-indigo-600/20 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-emerald-500/15 blur-[120px] rounded-full animate-pulse" />

        <div className="relative z-10 w-full max-w-md text-center space-y-8 animate-in fade-in zoom-in-95 duration-500">
          {/* Circular system with logo and rotating orbit */}
          <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
            {/* Spinning/rotating glow ring */}
            <div className="absolute inset-0 rounded-full border-4 border-t-emerald-500 border-r-indigo-500 border-b-purple-500 border-l-transparent animate-spin duration-1000 shadow-[0_0_20px_rgba(16,185,129,0.3)]" />
            {/* Outer soft pulsing ring */}
            <div className="absolute inset-[-8px] rounded-full border border-white/5 animate-pulse duration-2000" />
            
            {/* Centered logo container */}
            <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center overflow-hidden border border-white/10 shadow-2xl">
              <img src={SCHOOL_LOGO_URL} alt="SK Bukit Rambai" className="w-14 h-14 object-cover" />
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-indigo-400 to-purple-400 uppercase">
              SERQI 360°
            </h1>
            <p className="text-[9px] font-black tracking-[0.3em] text-white/50 uppercase">
              Sistem E-Rekod Quran Iqra
            </p>
          </div>

          {/* Main Card */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-6 shadow-2xl space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2 text-emerald-400">
                <Loader2 className="animate-spin" size={16} />
                <h3 className="text-xs font-black uppercase tracking-wider">Sedang Memproses Data...</h3>
              </div>
              <p className="text-white/60 text-[10px] font-medium leading-relaxed">
                Mohon tunggu sebentar, SERQI 360° sedang menghubungkan ke Cloud Firestore dan menyelaraskan maklumat terbaru.
              </p>
            </div>

            {/* Simulated progress indicator bar */}
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden relative border border-white/5">
              <div className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-emerald-500 via-indigo-500 to-purple-500 rounded-full animate-pulse" style={{ width: '100%' }} />
            </div>

            {/* Status Steps */}
            <div className="text-left space-y-3 pt-3 border-t border-white/5">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wide">
                <span className="text-white/40">Status Tugasan</span>
                <span className="text-indigo-400">SINKRONISASI</span>
              </div>

              <div className="space-y-2 text-[9px] font-bold uppercase tracking-wider">
                <div className="flex items-center justify-between py-1 px-3 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-white/80">1. Pengesahan Pengguna</span>
                  <span className="text-emerald-400 font-black">✔ BERJAYA</span>
                </div>

                <div className="flex items-center justify-between py-1 px-3 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-white/80">2. Memuat Turun Data Murid</span>
                  {isLoadingStudents ? (
                    <span className="text-amber-400 font-black animate-pulse flex items-center gap-1">
                      <Loader2 size={10} className="animate-spin" /> PROSES
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-black">✔ SELESAI</span>
                  )}
                </div>

                <div className="flex items-center justify-between py-1 px-3 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-white/80">3. Menyelaras Rekod Bacaan</span>
                  {isLoadingRecords ? (
                    <span className="text-amber-400 font-black animate-pulse flex items-center gap-1">
                      <Loader2 size={10} className="animate-spin" /> PROSES
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-black">✔ SELESAI</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.15em]">
            SERQI 360° • SK BUKIT RAMBAI, MELAKA
          </p>
        </div>
      </div>
    );
  }

  if (authMode === 'IBU_BAPA' && parentChild) {
    return (
      <ParentView 
        student={parentChild} 
        records={records} 
        onLogout={handleLogout}
        isDarkMode={isDarkMode}
        onInstall={handleInstallClick}
        showInstallBtn={showInstallBtn}
      />
    );
  }

  return (
    <div className={`flex flex-col md:flex-row h-screen w-full ${isDarkMode ? 'dark bg-slate-950 text-white' : 'bg-[#f8fafc] text-slate-900'} overflow-hidden transition-colors duration-300`}>
      <aside className={`hidden md:flex flex-col md:w-60 lg:w-72 bg-slate-900 text-white p-6 lg:p-8 border-r border-slate-800 shrink-0 transition-all duration-300`}>
        <div className="mb-10 lg:mb-14 text-center px-2 lg:px-4">
          <div className="w-14 h-14 lg:w-16 lg:h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mx-auto mb-4 shadow-xl flex items-center justify-center overflow-hidden">
            <img src={SCHOOL_LOGO_URL} alt="Logo" className="w-full h-full object-cover scale-110" />
          </div>
          <h1 className="text-lg lg:text-xl font-black text-white uppercase tracking-[0.2em]">SERQI</h1>
          <p className="text-[7px] lg:text-[8px] font-bold text-slate-500 uppercase tracking-[0.1em] mt-2 leading-relaxed opacity-80">
            MEREKOD, MENGANALISIS, MEMAPARKAN DATA QURAN IQRA SECARA PINTAR
          </p>
        </div>
        <nav className="flex-1 space-y-1.5 lg:space-y-2">
          {[
            { id: 'input', icon: SparkleIcon, label: 'Input', color: 'bg-emerald-600' },
            { id: 'dashboard', icon: BarChartIcon, label: 'Analisis', color: 'bg-indigo-600' },
            { id: 'reports', icon: FileTextIcon, label: 'Laporan', color: 'bg-sky-600' },
            { id: 'literasi', icon: BookOpenIcon, label: 'Literasi', color: 'bg-purple-600' },
            { id: 'data', icon: DatabaseIcon, label: 'Cloud', color: 'bg-slate-600' }
          ].map((item) => (
            <button key={item.id} onClick={() => setActiveTab(item.id as Tab)} className={`w-full flex items-center space-x-3 lg:space-x-4 px-4 lg:px-6 py-3.5 lg:py-4 rounded-2xl transition-all ${activeTab === item.id ? `${item.color} text-white shadow-lg` : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
              <item.icon className="w-4 h-4 lg:w-5 lg:h-5" />
              <span className="text-[9px] lg:text-[10px] font-black uppercase tracking-widest">{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden">
        <Header 
          activeTab={activeTab} 
          isCloudEnabled={!!cloudConfig.projectUrl} 
          isSyncing={isSyncing} 
          logoUrl={SCHOOL_LOGO_URL} 
          lastSync={cloudConfig.lastSync} 
          onManualSync={() => fetchCloudData()} 
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          onLogout={handleLogout}
          isAdmin={isAdmin}
          onInstall={handleInstallClick}
          showInstallBtn={showInstallBtn}
        />
        
        {syncError && (
          <div className="bg-rose-600 text-white px-6 py-2 flex items-center justify-between text-[9px] font-black uppercase tracking-widest animate-in slide-in-from-top">
            <div className="flex items-center gap-2"><TriangleAlert size={14} /> {syncError}</div>
            <button onClick={() => setSyncError(null)} className="p-2 opacity-50 hover:opacity-100">X</button>
          </div>
        )}

        {syncSuccess && (
          <div className="bg-emerald-600 text-white px-6 py-2 flex items-center justify-between text-[9px] font-black uppercase tracking-widest animate-in slide-in-from-top shadow-lg">
            <div className="flex items-center gap-2"><Shield size={14} /> {syncSuccess}</div>
            <button onClick={() => setSyncSuccess(null)} className="p-2 opacity-50 hover:opacity-100">X</button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 py-6 md:py-8 lg:py-10 custom-scrollbar pb-32 md:pb-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'input' && (
              <ProgressForm 
                onSave={saveRecordCloud} 
                getLatestRecord={(id) => records.find(r => forceId(r.studentId) === forceId(id))} 
                students={activeStudents} 
                allRecords={records} 
                availableClasses={availableClasses} 
                isDarkMode={isDarkMode}
                currentUser={user}
              />
            )}
            {activeTab === 'dashboard' && <Dashboard records={records} students={activeStudents} isDarkMode={isDarkMode} logoUrl={SCHOOL_LOGO_URL} />}
            {activeTab === 'reports' && <Reports records={records} students={students} availableClasses={availableClasses} logoUrl={SCHOOL_LOGO_URL} isDarkMode={isDarkMode} />}
            {activeTab === 'literasi' && (
              <Literasi 
                students={students} 
                records={records} 
                availableClasses={availableClasses} 
                isDarkMode={isDarkMode} 
              />
            )}
            {activeTab === 'data' && (
              <DataManagement 
                students={students} 
                records={records} 
                cloudConfig={cloudConfig} 
                currentUser={user}
                isAdmin={isAdmin}
                setIsAdmin={setIsAdmin}
                onSaveStudent={saveStudentCloud}
                onUpdateStudents={(stdList) => setStudents(stdList)} 
                onUpdateCloudConfig={(c) => setCloudConfig(c)} 
                onSyncPull={() => fetchCloudData()} 
                onSyncPush={() => fetchCloudData()} 
                onResetSystem={async () => {
                  setIsSyncing(true);
                  setSyncError(null);
                  setSyncSuccess("SISTEM SEDANG DIRESET: Sila tunggu...");
                  try {
                    await dataService.resetSystem((msg) => {
                      setSyncSuccess(msg);
                    });
                    setSyncSuccess("SISTEM BERJAYA DIRESET: Semua data cloud telah dipadamkan.");
                    setTimeout(() => setSyncSuccess(null), 5000);
                  } catch (e: any) {
                    let msg = "Gagal memadam data cloud.";
                    try {
                      const parsed = JSON.parse(e.message);
                      if (parsed.error.includes("permissions")) msg = "Akses ditolak. Sila pastikan anda log masuk sebagai Admin (najibluqman5429@gmail.com).";
                      else msg = parsed.error;
                    } catch { msg = e.message || msg; }
                    setSyncError(msg);
                    setSyncSuccess(null);
                  } finally {
                    setIsSyncing(false);
                  }
                }}
                onClearData={() => { if(confirm("PERHATIAN: Ini akan memadam semua data cache pada peranti ini. Teruskan?")) { localStorage.clear(); window.location.reload(); } }} 
                onDeleteStudent={(id) => {
                  const student = students.find(s => s.ID_MURID === id);
                  if (student) saveStudentCloud({ ...student, STATUS_MURID: 'TIDAK_AKTIF' });
                }} 
                onRestoreStudent={(id) => {
                  const student = students.find(s => s.ID_MURID === id);
                  if (student) saveStudentCloud({ ...student, STATUS_MURID: 'AKTIF' });
                }}
                onHardDeleteStudent={(id) => {
                  const student = students.find(s => s.ID_MURID === id);
                  if (student) saveStudentCloud({ ...student, STATUS_MURID: 'TIDAK_AKTIF' });
                }}
                onAddStudent={(s) => {
                   let maxIdNum = 0;
                   students.forEach(st => { 
                     const match = st.ID_MURID.match(/M(\d+)/);
                     if (match) {
                       const num = parseInt(match[1]);
                       if (num > maxIdNum) maxIdNum = num;
                     }
                   });
                   const newId = `M${(maxIdNum + 1).toString().padStart(4, '0')}`;
                   saveStudentCloud({ ...s, ID_MURID: newId, STATUS_MURID: 'AKTIF' });
                }} 
                onBulkAddStudents={async (newStds) => {
                  setIsSyncing(true);
                  setSyncError(null);
                  try {
                    let maxIdNum = 0;
                    students.forEach(st => { 
                      const match = st.ID_MURID.match(/M(\d+)/);
                      if (match) {
                        const num = parseInt(match[1]);
                        if (num > maxIdNum) maxIdNum = num;
                      }
                    });

                    const promises = newStds.map((s, index) => {
                      // Logic to check duplicates: same name AND class
                      const existing = students.find(ex => 
                        ex.NAMA_MURID.trim().toUpperCase() === s.NAMA_MURID.trim().toUpperCase() && 
                        ex.KELAS.trim().toUpperCase() === s.KELAS.trim().toUpperCase()
                      );

                      if (existing) {
                        // Update existing
                        return dataService.saveStudent({ 
                          ...existing, 
                          ...s, 
                          ID_MURID: existing.ID_MURID, 
                          STATUS_MURID: 'AKTIF' 
                        } as Student);
                      } else {
                        // Create new
                        const newId = `M${(maxIdNum + 1 + index).toString().padStart(4, '0')}`;
                        return dataService.saveStudent({ ...s, ID_MURID: newId, STATUS_MURID: 'AKTIF' } as Student);
                      }
                    });
                    
                    await Promise.all(promises);
                    setSyncSuccess(`Selesai! Data telah diselaraskan ke Cloud.`);
                    setTimeout(() => setSyncSuccess(null), 4000);
                  } catch (e: any) {
                    let msg = "Gagal import pukal murid.";
                    try {
                        const parsed = JSON.parse(e.message);
                        if (parsed.error.includes("permissions")) {
                            msg = "Log masuk Google (najibluqman5429@gmail.com) diperlukan untuk import pukal.";
                        } else {
                            msg = `Ralat Firestore: ${parsed.error}`;
                        }
                    } catch { msg = e.message || msg; }
                    setSyncError(msg);
                  } finally {
                    setIsSyncing(false);
                  }
                }}
                onBulkAddRecords={async (newRecs) => {
                  setIsSyncing(true);
                  setSyncError(null);
                  try {
                    // Simpan kesemua rekod bacaan lampau ke Cloud
                    const promises = newRecs.map(r => dataService.saveRecord(r));
                    await Promise.all(promises);
                    setSyncSuccess(`Selesai! ${newRecs.length} rekod lama dari bulan-bulan lepas berjaya dimigrasikan.`);
                    setTimeout(() => setSyncSuccess(null), 5000);
                  } catch (e: any) {
                    let msg = "Gagal memigrasi rekod bacaan.";
                    try {
                        const parsed = JSON.parse(e.message);
                        if (parsed.error.includes("permissions")) {
                            msg = "Log masuk Google (najibluqman5429@gmail.com) diperlukan untuk migrasi data.";
                        } else {
                            msg = `Ralat Firestore: ${parsed.error}`;
                        }
                    } catch { msg = e.message || msg; }
                    setSyncError(msg);
                    throw e;
                  } finally {
                    setIsSyncing(false);
                  }
                }}
                availableClasses={availableClasses} 
                isSyncing={isSyncing} 
                onUpdateRecords={setRawRecords}
                onPreviewParent={(child) => {
                  setParentChild(child);
                  setAuthMode('IBU_BAPA');
                  setIsPreviewMode(true);
                }}
              />
            )}
          </div>
        </div>

        <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-sm z-50">
          <nav className="bg-slate-900/95 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] px-4 py-3 flex justify-between items-center shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            {[
              { id: 'input', icon: SparkleIcon, label: 'INPUT', activeColor: 'bg-emerald-500' },
              { id: 'dashboard', icon: BarChartIcon, label: 'ANALISIS', activeColor: 'bg-indigo-500' },
              { id: 'reports', icon: FileTextIcon, label: 'LAPORAN', activeColor: 'bg-sky-500' },
              { id: 'literasi', icon: BookOpenIcon, label: 'LITERASI', activeColor: 'bg-purple-500' },
              { id: 'data', icon: DatabaseIcon, label: 'CLOUD', activeColor: 'bg-slate-700' }
            ].map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button 
                  key={item.id} 
                  onClick={() => setActiveTab(item.id as Tab)} 
                  className={`relative flex flex-col items-center gap-1.5 transition-all duration-300 px-3 py-2 rounded-2xl ${isActive ? `${item.activeColor} text-white shadow-lg scale-110` : 'text-slate-500'}`}
                >
                  <item.icon size={isActive ? 20 : 18} />
                  <span className={`text-[7px] font-black tracking-[0.15em] transition-opacity ${isActive ? 'opacity-100' : 'opacity-60'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </main>
    </div>
  );
};

export default App;
