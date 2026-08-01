
import React, { useMemo } from 'react';
import { 
  User, BookOpen, Clock, Calendar, 
  ChevronRight, Sparkles, GraduationCap,
  MessageSquare
} from 'lucide-react';
import { Student, ReadingRecord } from '../types';

interface ParentViewProps {
  student: Student;
  records: ReadingRecord[];
  onLogout: () => void;
  isDarkMode?: boolean;
  onInstall?: () => void;
  showInstallBtn?: boolean;
}

const ParentView: React.FC<ParentViewProps> = ({ 
  student, 
  records, 
  onLogout, 
  isDarkMode,
  onInstall,
  showInstallBtn
}) => {
  const studentRecords = useMemo(() => {
    return records
      .filter(r => String(r.studentId).trim().toUpperCase() === String(student.ID_MURID).trim().toUpperCase())
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [student, records]);

  const stats = useMemo(() => {
    if (studentRecords.length === 0) return null;
    const latest = studentRecords[0];
    const totalBacaan = studentRecords.length;
    
    return {
      latest,
      totalBacaan
    };
  }, [studentRecords]);

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-[#f8fafc] text-slate-900'} animate-in fade-in duration-500`}>
      {/* Header */}
      <header className={`sticky top-0 z-30 ${isDarkMode ? 'bg-slate-900/80' : 'bg-white/80'} backdrop-blur-xl border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'} p-6`}>
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
             <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isDarkMode ? 'bg-indigo-600' : 'bg-emerald-600'} text-white shadow-lg`}>
                <User size={24} />
             </div>
             <div>
                {showInstallBtn && onInstall && (
                  <button 
                    onClick={onInstall}
                    className={`mb-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${isDarkMode ? 'bg-indigo-600 text-white' : 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'}`}
                  >
                    <Sparkles size={12} /> Pasang Aplikasi
                  </button>
                )}
                <h1 className="text-base md:text-xl font-black uppercase tracking-tight">{student.NAMA_MURID}</h1>
                <p className={`text-[9px] font-black ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest`}>{student.KELAS} • {student.ID_MURID}</p>
             </div>
          </div>
          <button 
            onClick={onLogout} 
            className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isDarkMode ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
          >
            Keluar
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-8 pb-32">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} p-8 rounded-[2.5rem] border-2 shadow-sm transition-all hover:shadow-xl`}>
             <div className="flex items-center gap-3 mb-6">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDarkMode ? 'bg-amber-900/30 text-amber-500' : 'bg-amber-50 text-amber-600'}`}>
                   <BookOpen size={20} />
                </div>
                <h4 className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Status Terkini</h4>
             </div>
             {stats ? (
               <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-3xl font-black">{stats.latest.readingType}</span>
                    {stats.latest.readingType === 'Al-Quran' && stats.latest.juzuk && (
                      <span className={`text-xs font-black px-2.5 py-1 rounded-lg ${isDarkMode ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'}`}>
                        JUZUK {stats.latest.juzuk}
                      </span>
                    )}
                    <span className={`text-lg font-black ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>MS {stats.latest.page}</span>
                  </div>
                  <div className={`inline-flex px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                    stats.latest.readingStatus === 'LANCAR' 
                      ? 'bg-emerald-500 text-white' 
                      : stats.latest.readingStatus === 'KURANG LANCAR'
                        ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20'
                        : 'bg-rose-500 text-white'
                  }`}>
                    {stats.latest.readingStatus || 'LANCAR'}
                  </div>
               </div>
             ) : (
               <p className="text-[11px] font-bold text-slate-400 uppercase italic">Tiada rekod bacaan ditemui</p>
             )}
          </div>

          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} p-8 rounded-[2.5rem] border-2 shadow-sm transition-all hover:shadow-xl`}>
             <div className="flex items-center gap-3 mb-6">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDarkMode ? 'bg-indigo-900/30 text-indigo-500' : 'bg-indigo-50 text-indigo-600'}`}>
                   <Clock size={20} />
                </div>
                <h4 className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Jumlah Bacaan</h4>
             </div>
             <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black">{stats?.totalBacaan || 0}</span>
                <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Rekod Tersimpan</span>
             </div>
          </div>
        </div>

        {/* History */}
        <div className="space-y-6">
           <div className="flex items-center justify-between px-2">
              <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-3">
                 <Sparkles className="text-amber-500" size={18} /> Sejarah Bacaan
              </h3>
              {stats?.latest.isKhatam && (
                <div className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse">
                   <GraduationCap size={14} /> Tahniah! Sudah Khatam
                </div>
              )}
           </div>

           <div className="space-y-4">
              {studentRecords.length > 0 ? studentRecords.map((r, idx) => (
                <div key={r.id} className={`${isDarkMode ? 'bg-slate-900 border-slate-800 hover:bg-slate-800' : 'bg-white border-slate-100 hover:bg-slate-50'} p-6 rounded-[2rem] border-2 transition-all group`}>
                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-5">
                         <div className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center text-center leading-tight ${isDarkMode ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'} font-black uppercase`}>
                            <span className="text-lg">{new Date(r.timestamp).getDate()}</span>
                            <span className="text-[8px] tracking-widest">{new Date(r.timestamp).toLocaleString('ms-MY', { month: 'short' })}</span>
                         </div>
                         <div>
                            <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                               {r.readingType} {r.readingType === 'Al-Quran' && r.juzuk ? `• Juzuk ${r.juzuk}` : ''}
                            </p>
                            <h5 className="text-lg font-black uppercase tracking-tight">Muka Surat {r.page}</h5>
                         </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                         <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${r.readingStatus === 'LANCAR' ? (isDarkMode ? 'bg-emerald-900/30 text-emerald-400' : 'bg-emerald-50 text-emerald-600') : r.readingStatus === 'KURANG LANCAR' ? (isDarkMode ? 'bg-amber-900/30 text-amber-400' : 'bg-amber-50 text-amber-600') : (isDarkMode ? 'bg-rose-900/30 text-rose-400' : 'bg-rose-50 text-rose-600')}`}>
                            {r.readingStatus || 'LANCAR'}
                         </div>
                         <div className={`p-4 rounded-xl ${isDarkMode ? 'bg-slate-800 text-slate-600 group-hover:text-indigo-500' : 'bg-slate-50 text-slate-300 group-hover:text-emerald-500'} transition-all`}>
                            <ChevronRight size={20} />
                         </div>
                      </div>
                   </div>
                   
                   {r.notes && (
                     <div className={`mt-6 p-5 rounded-2xl ${isDarkMode ? 'bg-indigo-900/10 border-indigo-900/30' : 'bg-indigo-50/50 border-indigo-100'} border flex gap-4 transition-all hover:scale-[1.01]`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isDarkMode ? 'bg-indigo-600 text-white' : 'bg-indigo-600 text-white shadow-lg'}`}>
                           <MessageSquare size={18} />
                        </div>
                        <div>
                           <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>Catatan Guru</p>
                           <p className={`text-[11px] font-bold leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{r.notes}</p>
                        </div>
                     </div>
                   )}
                </div>
              )) : (
                <div className="py-32 text-center text-slate-300 font-black text-xs uppercase tracking-widest border-4 border-dashed rounded-[3rem] border-slate-100">
                   Tiada Sejarah Rakaman
                </div>
              )}
           </div>
        </div>
      </main>

      {/* Floating Action for Mobile Logout */}
      <div className="md:hidden fixed bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-xs">
         <button 
           onClick={onLogout}
           className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.25em] shadow-2xl flex items-center justify-center gap-3 active:scale-95 transition-all"
         >
           Tutup Semakan
         </button>
      </div>

      <div className="max-w-4xl mx-auto p-6 text-center pb-32">
         <p className={`text-[8px] font-black uppercase tracking-[0.3em] ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>
           SERQI V2.0 • SK BUKIT RAMBAI, MELAKA 2026•
         </p>
      </div>
    </div>
  );
};

export default ParentView;
