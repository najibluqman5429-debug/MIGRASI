import { useState } from 'react';
import { 
  Plus, 
  Settings, 
  Cloud, 
  Lock, 
  UserPlus, 
  Archive, 
  Search, 
  Save, 
  Trash2, 
  ShieldCheck,
  Smartphone
} from 'lucide-react';
import { Student, ADMIN_PASSWORD } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface DataManagementProps {
  students: Student[];
  setStudents: (students: Student[]) => void;
}

export default function DataManagement({ students, setStudents }: DataManagementProps) {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [gasUrl, setGasUrl] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAdminAuthenticated(true);
    } else {
      alert('Kata laluan salah!');
    }
  };

  const handleAddStudent = () => {
    const name = prompt('Masukkan Nama Murid:');
    const className = prompt('Masukkan Kelas (cth: 6 Bijak):');
    const year = prompt('Masukkan Tahun (1-6):');

    if (name && className && year) {
      const newStudent: Student = {
        id: Math.random().toString(36).substring(7),
        name,
        class: className,
        year: parseInt(year),
        isArchived: false,
        isKhatam: false
      };
      setStudents([...students, newStudent]);
    }
  };

  const toggleArchive = (id: string) => {
    setStudents(students.map(s => s.id === id ? { ...s, isArchived: !s.isArchived } : s));
  };

  if (!isAdminAuthenticated) {
    return (
      <div className="max-w-md mx-auto mt-20">
        <motion.form 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          onSubmit={handleLogin}
          className="bento-card text-center"
        >
          <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-900/30 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Lock className="w-10 h-10 text-indigo-600" />
          </div>
          <h3 className="text-2xl font-black mb-2">Akses Terhad</h3>
          <p className="text-gray-400 font-medium mb-8">Sila masukkan kata laluan admin untuk mengakses tetapan sistem.</p>
          
          <input 
            type="password" 
            placeholder="KATA LALUAN ADMIN"
            className="w-full bg-gray-100 dark:bg-gray-900 p-5 rounded-3xl outline-none focus:ring-4 focus:ring-indigo-500/20 transition-all font-black text-center tracking-[0.5em] mb-6"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          
          <button 
            type="submit"
            className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-3xl shadow-xl shadow-indigo-600/30 transition-all active:scale-95"
          >
            Log Masuk
          </button>
        </motion.form>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Settings Panel */}
      <div className="lg:col-span-1 space-y-8">
        <div className="bento-card">
          <h3 className="text-xl font-black mb-6 flex items-center gap-3">
            <Cloud className="text-indigo-500 w-6 h-6" />
            URL Cloud (GAS)
          </h3>
          <div className="space-y-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Master URL</p>
            <input 
              type="text" 
              placeholder="https://script.google.com/macros/s/..."
              className="w-full bg-gray-100 dark:bg-gray-900 p-5 rounded-3xl outline-none focus:ring-4 focus:ring-indigo-500/20 font-medium text-sm"
              value={gasUrl}
              onChange={(e) => setGasUrl(e.target.value)}
            />
            <button className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl flex items-center justify-center gap-3 shadow-lg shadow-indigo-600/20">
              <Save className="w-5 h-5" />
              Simpan URL
            </button>
          </div>
        </div>

        <div className="bento-card bg-emerald-50 dark:bg-emerald-900/10 border-0">
          <h3 className="text-xl font-black mb-4 flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
            <Smartphone className="w-6 h-6" />
            Aplikasi PWA
          </h3>
          <p className="text-sm font-medium text-emerald-800/70 dark:text-emerald-400/70 mb-6 leading-relaxed">
            Sistem SERQI sedia untuk dipasang pada telefon pintar. Tekan butang 'Add to Home Screen' di browser anda.
          </p>
          <div className="flex gap-2">
             <div className="flex-1 h-2 bg-emerald-200 dark:bg-emerald-800 rounded-full" />
             <div className="flex-1 h-2 bg-emerald-200 dark:bg-emerald-800 rounded-full" />
             <div className="flex-1 h-2 bg-emerald-500 rounded-full" />
          </div>
        </div>
      </div>

      {/* Student Management */}
      <div className="lg:col-span-2 bento-card">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h3 className="text-2xl font-black mb-1">Master Murid</h3>
            <p className="text-gray-400 font-medium">Urus data murid, tambah baru atau arkib yang sudah tamat.</p>
          </div>
          <button 
            onClick={handleAddStudent}
            className="p-5 bg-emerald-500 text-white rounded-[2rem] shadow-xl shadow-emerald-500/20 hover:rotate-90 transition-all active:scale-95"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        <div className="relative mb-8">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Cari murid untuk diuruskan..." 
            className="w-full bg-gray-100 dark:bg-gray-900 pl-14 pr-6 py-5 rounded-3xl outline-none focus:ring-4 focus:ring-indigo-500/20 transition-all font-bold"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
          {students.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase())).map(s => (
            <div key={s.id} className="p-5 bg-gray-50 dark:bg-white/5 rounded-3xl flex items-center justify-between group">
              <div className="flex items-center gap-5">
                <div className={cn(
                  "w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl",
                  s.isArchived ? "bg-gray-200 text-gray-400 dark:bg-gray-800" : "bg-white dark:bg-gray-800 shadow-sm text-indigo-600"
                )}>
                  {s.name.charAt(0)}
                </div>
                <div>
                  <p className={cn("font-black text-lg leading-none", s.isArchived && "text-gray-400 line-through")}>{s.name}</p>
                  <p className="text-xs font-bold text-gray-500 mt-1 uppercase tracking-widest">{s.class} &bull; Tahun {s.year}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => toggleArchive(s.id)}
                  className={cn(
                    "p-4 rounded-2xl transition-all",
                    s.isArchived ? "bg-amber-100 text-amber-600" : "bg-gray-200 dark:bg-white/10 hover:bg-gray-300 dark:hover:bg-white/20"
                  )}
                  title={s.isArchived ? "Aktifkan" : "Arkib"}
                >
                  <Archive className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setStudents(students.filter(stud => stud.id !== s.id))}
                  className="p-4 bg-red-100 text-red-600 rounded-2xl hover:bg-red-200 transition-all"
                  title="Padam Permanent"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
