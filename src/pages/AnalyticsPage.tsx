import { useEffect, useMemo, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { BarChart3 } from 'lucide-react';
import { CATEGORY_DEFINITIONS } from '../constants/campus';
import { useAuth } from '../context/AuthContext';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  LineController,
  LineElement,
  PointElement,
  Filler,
  Tooltip,
  Legend
);

export function AnalyticsPage() {
  const { complaints, complaintsLoading } = useAuth();

  const barCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pieCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lineCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const deptCounts = useMemo(() => {
    return CATEGORY_DEFINITIONS.map((def) => ({
      label: def.departmentName.replace(' Administration', ''),
      fullName: def.departmentName,
      total: complaints.filter((c) => c.assignedDepartmentId === def.departmentId).length,
      pending: complaints.filter(
        (c) => c.assignedDepartmentId === def.departmentId && c.status === 'Pending'
      ).length,
      inProgress: complaints.filter(
        (c) => c.assignedDepartmentId === def.departmentId && c.status === 'In Progress'
      ).length,
      resolved: complaints.filter(
        (c) => c.assignedDepartmentId === def.departmentId && c.status === 'Resolved'
      ).length,
      rejected: complaints.filter(
        (c) => c.assignedDepartmentId === def.departmentId && c.status === 'Rejected'
      ).length,
    }));
  }, [complaints]);

  const statusCounts = useMemo(() => {
    return {
      Pending: complaints.filter((c) => c.status === 'Pending').length,
      'In Progress': complaints.filter((c) => c.status === 'In Progress').length,
      Resolved: complaints.filter((c) => c.status === 'Resolved').length,
      Rejected: complaints.filter((c) => c.status === 'Rejected').length,
    };
  }, [complaints]);

  const timeSeries = useMemo(() => {
    const map = new Map<string, number>();
    const sorted = [...complaints].sort((a, b) => {
      const da = a.submissionDate?.toDate ? a.submissionDate.toDate().getTime() : 0;
      const db = b.submissionDate?.toDate ? b.submissionDate.toDate().getTime() : 0;
      return da - db;
    });
    for (const c of sorted) {
      const d = c.submissionDate?.toDate ? c.submissionDate.toDate() : new Date();
      const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      map.set(key, (map.get(key) || 0) + 1);
    }
    return {
      labels: Array.from(map.keys()),
      values: Array.from(map.values()),
    };
  }, [complaints]);

  // 1. Bar Chart: Complaints by Department
  useEffect(() => {
    if (!barCanvasRef.current || complaints.length === 0) return;
    const chart = new Chart(barCanvasRef.current, {
      type: 'bar',
      data: {
        labels: deptCounts.map((d) => d.label),
        datasets: [
          {
            label: 'Complaints Received',
            data: deptCounts.map((d) => d.total),
            backgroundColor: ['#1D4ED8', '#2563EB', '#3B82F6', '#0F172A'],
            borderRadius: 6,
            maxBarThickness: 48,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            grid: { color: '#F1F5F9' },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [deptCounts, complaints.length]);

  // 2. Pie / Doughnut Chart: Status Distribution
  useEffect(() => {
    if (!pieCanvasRef.current || complaints.length === 0) return;
    const chart = new Chart(pieCanvasRef.current, {
      type: 'doughnut',
      data: {
        labels: ['Pending', 'In Progress', 'Resolved', 'Rejected'],
        datasets: [
          {
            data: [
              statusCounts.Pending,
              statusCounts['In Progress'],
              statusCounts.Resolved,
              statusCounts.Rejected,
            ],
            backgroundColor: ['#D97706', '#1D4ED8', '#15803D', '#DC2626'],
            borderWidth: 2,
            borderColor: '#FFFFFF',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, padding: 16 },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [statusCounts, complaints.length]);

  // 3. Line Chart: Complaints Submitted Over Time
  useEffect(() => {
    if (!lineCanvasRef.current || complaints.length === 0) return;
    const chart = new Chart(lineCanvasRef.current, {
      type: 'line',
      data: {
        labels: timeSeries.labels,
        datasets: [
          {
            label: 'Submissions',
            data: timeSeries.values,
            borderColor: '#1D4ED8',
            backgroundColor: 'rgba(29, 78, 216, 0.1)',
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointBackgroundColor: '#1D4ED8',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            grid: { color: '#F1F5F9' },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [timeSeries, complaints.length]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Analytics &amp; Graphical Reports
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Live Chart.js visualizations computed directly from Firestore complaint records.
        </p>
      </div>

      {complaintsLoading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
          Loading Firestore analytics...
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="font-display font-semibold text-slate-900 text-base">
            No complaint data to chart yet
          </h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Graphical department distributions, status breakdowns, and submission trends populate
            automatically as soon as students submit complaints.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display font-bold text-base text-slate-900 mb-1">
                Complaints Received by Department
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Total volume routed to each university administration desk
              </p>
              <div className="h-72">
                <canvas ref={barCanvasRef} />
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display font-bold text-base text-slate-900 mb-1">
                Complaint Status Distribution
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Share of Pending, In Progress, Resolved, and Rejected cases
              </p>
              <div className="h-72">
                <canvas ref={pieCanvasRef} />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display font-bold text-base text-slate-900 mb-1">
              Complaints Submitted Over Time
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Chronological submission volume across all categories
            </p>
            <div className="h-72">
              <canvas ref={lineCanvasRef} />
            </div>
          </div>

          {/* Detailed Department Metrics Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                Department Performance Breakdown
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Department</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                    <th className="py-3 px-4 text-right">In Progress</th>
                    <th className="py-3 px-4 text-right">Resolved</th>
                    <th className="py-3 px-4 text-right">Rejected</th>
                    <th className="py-3 px-6 text-right">Resolution %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {deptCounts.map((row) => {
                    const rate = row.total > 0 ? Math.round((row.resolved / row.total) * 100) : 0;
                    return (
                      <tr key={row.fullName}>
                        <td className="py-3.5 px-6 font-medium text-slate-900">{row.fullName}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {row.total}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-700">
                          {row.pending}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-700">
                          {row.inProgress}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                          {row.resolved}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-red-700">
                          {row.rejected}
                        </td>
                        <td className="py-3.5 px-6 text-right font-mono tabular-nums font-semibold">
                          {rate}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
