import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  BookOpen, 
  FileText, 
  Settings, 
  Moon, 
  Sun, 
  RefreshCw, 
  Maximize2,
  ChevronRight,
  Search,
  Plus,
  Users,
  Trophy,
  AlertCircle
} from 'lucide-react';
import { cn, formatDate } from './lib/utils';
import { MOCK_STUDENTS, MOCK_RECORDS } from './mockData';
import { Student, ReadingRecord, AppState } from './types';

// Components (We will create these next)
import Dashboard from './components/Dashboard';
import InputForm from './components/InputForm';
import Reports from './components/Reports';
import DataManagement from './components/DataManagement';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'input' | 'reports' | 'data'>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [students, setStudents] = useState<Student[]>(MOCK_STUDENTS);
  const [records, setRecords] = useState<ReadingRecord[]>(MOCK_RECORDS);

  useEffect(() => {
    // Sync with local storage
    const saved = localStorage.getItem('serqi_state');
    if (saved) {
      const parsed = JSON.parse(saved);
      // setStudents(parsed.students);
      // setRecords(parsed.records);
    }
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark');
  };

  const syncData = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 2000);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'input', label: 'Input Rekod', icon: BookOpen },
    { id: 'reports', label: 'Laporan', icon: FileText },
    { id: 'data', label: 'Pengurusan Data', icon: Settings },
  ] as const;

  return (
    <div className={cn(
      "min-h-screen bg-gray-50 text-gray-900 transition-colors duration-500",
      "dark:bg-gray-950 dark:text-white"
    )}>
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-indigo-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <motion.header 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="glass-panel rounded-[2rem] p-6 mb-8 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 bg-emerald-500 rounded-3xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
               <span className="text-white font-black text-2xl tracking-tighter">SQ</span>
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">SERQI</h1>
              <p className="text-sm font-medium text-gray-400 dark:text-gray-500">{formatDate(new Date())}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={syncData}
              className="p-4 rounded-2xl hover:bg-white/50 dark:hover:bg-white/10 transition-colors relative group"
            >
              <RefreshCw className={cn("w-6 h-6 text-gray-500", isSyncing && "animate-spin")} />
            </button>
            <button 
              onClick={toggleFullscreen}
              className="p-4 rounded-2xl hover:bg-white/50 dark:hover:bg-white/10 transition-colors"
            >
              <Maximize2 className="w-6 h-6 text-gray-500" />
            </button>
            <button 
              onClick={toggleDarkMode}
              className="p-4 rounded-2xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 transition-all hover:scale-105"
            >
              {isDarkMode ? <Sun className="w-6 h-6 text-amber-400" /> : <Moon className="w-6 h-6 text-indigo-500" />}
            </button>
          </div>
        </motion.header>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-3 mb-10 overflow-x-auto pb-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "flex items-center gap-3 px-8 py-5 rounded-[2rem] text-sm font-bold transition-all duration-300 whitespace-nowrap",
                activeTab === item.id 
                  ? "tab-active" 
                  : "glass-panel hover:bg-white dark:hover:bg-white/10 text-gray-500 dark:text-gray-400"
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <main>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {activeTab === 'dashboard' && <Dashboard students={students} records={records} />}
              {activeTab === 'input' && <InputForm students={students} onAddRecord={(r) => setRecords(prev => [...prev, r])} />}
              {activeTab === 'reports' && <Reports students={students} records={records} />}
              {activeTab === 'data' && <DataManagement students={students} setStudents={setStudents} />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="mt-20 py-8 text-center text-gray-400 text-xs font-medium tracking-widest uppercase">
          &copy; {new Date().getFullYear()} SERQI MasterCopy &bull; Membina Generasi Al-Quran
        </footer>
      </div>
    </div>
  );
}

