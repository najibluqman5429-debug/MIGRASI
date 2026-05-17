import { useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { Users, Trophy, BookOpen, AlertCircle, TrendingUp } from 'lucide-react';
import { Student, ReadingRecord } from '../types';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface DashboardProps {
  students: Student[];
  records: ReadingRecord[];
}

export default function Dashboard({ students, records }: DashboardProps) {
  // Stats calculations
  const year6Students = students.filter(s => s.year === 6);
  const khatamYear6Count = year6Students.filter(s => s.isKhatam).length;
  const kpiPercentage = year6Students.length > 0 ? (khatamYear6Count / year6Students.length) * 100 : 0;
  
  // Murid Perkasa (Year 6 still in Iqra 1-3)
  const muridPerkasa = useMemo(() => {
    return year6Students.filter(s => {
      const lastRec = records.slice().reverse().find(r => r.studentId === s.id);
      if (!lastRec) return true; // No record means starting out?
      return lastRec.type === 'IQRA' && ['Iqra 1', 'Iqra 2', 'Iqra 3'].includes(lastRec.level);
    });
  }, [year6Students, records]);

  // Chart data: Distribution by Level
  const levelDistribution = useMemo(() => {
    const counts: Record<string, number> = { 'Iqra 1-3': 0, 'Iqra 4-6': 0, 'Quran': 0, 'Khatam': 0 };
    students.forEach(s => {
      if (s.isKhatam) {
        counts['Khatam']++;
      } else {
        const lastRec = records.slice().reverse().find(r => r.studentId === s.id);
        if (!lastRec || (lastRec.type === 'IQRA' && ['Iqra 1', 'Iqra 2', 'Iqra 3'].includes(lastRec.level))) {
          counts['Iqra 1-3']++;
        } else if (lastRec.type === 'IQRA') {
          counts['Iqra 4-6']++;
        } else {
          counts['Quran']++;
        }
      }
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [students, records]);

  const COLORS = ['#f43f5e', '#fbbf24', '#10b981', '#fbbf24'];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* KPI Section */}
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="md:col-span-2 bento-card bg-gradient-to-br from-emerald-600 to-emerald-800 text-white border-0"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-sm font-black uppercase tracking-widest opacity-80 mb-1">Sasaran Khatam Tahun 6</h2>
            <p className="text-5xl font-black">KPI {kpiPercentage.toFixed(1)}%</p>
          </div>
          <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md">
            <Trophy className="w-10 h-10 text-white" />
          </div>
        </div>
        
        <div className="relative h-4 bg-white/20 rounded-full overflow-hidden mb-4">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(kpiPercentage, 100)}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="absolute inset-y-0 left-0 bg-white shadow-[0_0_20px_rgba(255,255,255,0.5)]"
          />
        </div>
        <div className="flex justify-between text-xs font-bold uppercase tracking-tighter opacity-80">
          <span>{khatamYear6Count} Murid Khatam</span>
          <span>Sasaran: 60% ({Math.ceil(year6Students.length * 0.6)} Murid)</span>
        </div>
      </motion.div>

      {/* Quick Summary */}
      <div className="bento-card flex flex-col justify-center">
        <div className="flex items-center gap-4 mb-4">
          <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl">
            <Users className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Jumlah Murid</p>
            <p className="text-2xl font-black">{students.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-2xl">
            <TrendingUp className="w-6 h-6 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Rekod Hari Ini</p>
            <p className="text-2xl font-black">
              {records.filter(r => new Date(r.timestamp).toDateString() === new Date().toDateString()).length}
            </p>
          </div>
        </div>
      </div>

      {/* Chart Section */}
      <div className="md:col-span-2 bento-card min-h-[400px]">
        <h3 className="text-xl font-black mb-6 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-emerald-500" />
          Statistik Aliran Bacaan
        </h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={levelDistribution} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 12, fontWeight: 700, fill: '#64748B' }} 
              />
              <YAxis hide />
              <Tooltip 
                cursor={{ fill: '#F1F5F9' }}
                contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
              />
              <Bar dataKey="value" radius={[10, 10, 0, 0]} barSize={50}>
                {levelDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Murid Perkasa Section */}
      <div className="bento-card bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-900/20">
        <h3 className="text-xl font-black mb-6 flex items-center gap-2 text-amber-700 dark:text-amber-400">
          <AlertCircle className="w-6 h-6" />
          Murid Perkasa (Y6)
        </h3>
        <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
          {muridPerkasa.length > 0 ? muridPerkasa.map(s => (
            <div key={s.id} className="p-4 bg-white dark:bg-black/20 rounded-2xl flex items-center justify-between border border-amber-200 dark:border-amber-900/30">
              <div>
                <p className="font-bold">{s.name}</p>
                <p className="text-xs text-amber-600 dark:text-amber-500 font-medium">{s.class}</p>
              </div>
              <div className="px-3 py-1 bg-amber-100 dark:bg-amber-900/50 rounded-full text-[10px] font-black uppercase text-amber-700 dark:text-amber-400">
                Tahun 6
              </div>
            </div>
          )) : (
            <div className="text-center py-10 text-gray-400 italic">Tiada murid dalam kategori ini.</div>
          )}
        </div>
      </div>
    </div>
  );
}
