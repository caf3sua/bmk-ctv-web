import { Fragment, useCallback, useEffect, useState } from 'react';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import {
  exportHoldTracking,
  getEmployeeHoldDetail,
  getHoldTracking,
} from '../services/api/serviceFees';
import type {
  HoldLedgerRecord,
  HoldTrackingRow,
  ServiceFeeSplitItem,
} from '../types/serviceFee';

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];
const PAGE_SIZE_OPTIONS = [20, 50, 100];
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function fmtMoney(v: number): string {
  return Math.round(v || 0).toLocaleString('vi-VN');
}

function fmtPeriod(p: string): string {
  if (p && p.length === 6 && /^\d{6}$/.test(p)) {
    return `${p.slice(4)}/${p.slice(0, 4)}`;
  }
  return p || '—';
}

function fmtDate(d?: string | null): string {
  if (!d) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return d;
}

export default function HoldTrackingPage() {
  const [year, setYear] = useState<number>(2026);
  const [onlyWithActivity, setOnlyWithActivity] = useState<boolean>(true);
  const [status, setStatus] = useState<string>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  const [rows, setRows] = useState<HoldTrackingRow[]>([]);
  const [summary, setSummary] = useState<{ totalHold?: number; totalRelease?: number; totalRemaining?: number }>({});
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [loading, setLoading] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [detail, setDetail] = useState<{
    employeeCode: string;
    fullName: string;
    holds: HoldLedgerRecord[];
    splits: ServiceFeeSplitItem[];
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getHoldTracking({
        year,
        search: search || undefined,
        onlyWithActivity,
        status: status || undefined,
        page,
        pageSize,
      });
      setRows(res.items);
      setSummary(res.summary || {});
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu theo dõi HOLD/HOÀN');
    } finally {
      setLoading(false);
    }
  }, [year, search, onlyWithActivity, status, page, pageSize]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportHoldTracking(year, onlyWithActivity);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xuất Excel thất bại');
    } finally {
      setExporting(false);
    }
  };

  const openDetail = async (row: HoldTrackingRow) => {
    try {
      const res = await getEmployeeHoldDetail(row.employeeCode, year);
      setDetail({
        employeeCode: row.employeeCode,
        fullName: row.fullName,
        holds: res.holds,
        splits: res.splits,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được chi tiết FIFO');
    }
  };

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Theo dõi Hoàn &amp; Hold KPIs</h1>
            <p className="mt-1 text-sm text-slate-500">
              Tổng hợp 12 tháng HOLD/HOÀN theo từng CTV. Click vào dòng để xem chi tiết hoàn bù FIFO từng kỳ.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="rounded-lg bg-house-green px-4 py-2 text-sm font-medium text-white hover:bg-house-green/90 disabled:opacity-60"
            >
              {exporting ? 'Đang xuất...' : 'Export Excel'}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Tổng HOLD KPIs ({year})</p>
            <p className="mt-1 text-lg font-bold text-amber-700">{fmtMoney(summary.totalHold ?? 0)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Tổng HOÀN KPIs ({year})</p>
            <p className="mt-1 text-lg font-bold text-sky-700">{fmtMoney(summary.totalRelease ?? 0)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Còn lại (HOLD - HOÀN)</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{fmtMoney(summary.totalRemaining ?? 0)}</p>
          </div>
        </div>

        {/* Filters & Matrix */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
            <input
              type="text"
              placeholder="Tìm MNV, họ tên, MST..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-house-green focus:outline-none"
            />
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="OPEN">Chưa hoàn (OPEN)</option>
              <option value="PARTIAL">Hoàn một phần</option>
              <option value="RELEASED">Đã hoàn đủ</option>
              <option value="OVER_RELEASED">Hoàn vượt (từ năm trước)</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={onlyWithActivity}
                onChange={(e) => {
                  setOnlyWithActivity(e.target.checked);
                  setPage(1);
                }}
              />
              Chỉ hiện CTV có phát sinh HOLD/HOÀN
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-max border-separate border-spacing-0 text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th rowSpan={2} className="sticky left-0 z-20 w-[48px] min-w-[48px] max-w-[48px] border-t border-b border-r border-slate-200 bg-amber-100 px-2 py-2 text-center">STT</th>
                  <th rowSpan={2} className="sticky left-[48px] z-20 w-[80px] min-w-[80px] max-w-[80px] border-t border-b border-r border-slate-200 bg-amber-100 px-2 py-2 text-center">MNV</th>
                  <th rowSpan={2} className="sticky left-[128px] z-20 min-w-[190px] border-t border-b border-r border-slate-300 bg-amber-100 px-3 py-2 text-left">Họ và tên</th>
                  <th rowSpan={2} className="border-t border-b border-r border-slate-200 bg-amber-100 px-2.5 py-2">MST</th>
                  <th rowSpan={2} className="border-t border-b border-r border-slate-200 bg-amber-100 px-2.5 py-2 text-right">Phí HĐ</th>
                  {MONTHS.map((m) => (
                    <th key={m} colSpan={2} className="border-t border-b border-r border-slate-200 bg-slate-100 px-2 py-1.5 text-center font-semibold">
                      Tháng {m}
                    </th>
                  ))}
                  <th colSpan={3} className="border-t border-b border-r border-slate-200 bg-indigo-50 px-2 py-1.5 text-center font-semibold">
                    Tổng hợp {year}
                  </th>
                </tr>
                <tr className="text-[11px]">
                  {MONTHS.map((m) => (
                    <Fragment key={`hdr-m-${m}`}>
                      <th className="border-b border-r border-slate-200 bg-yellow-100 px-2 py-1 text-right font-medium">HOLD</th>
                      <th className="border-b border-r border-slate-200 bg-sky-100 px-2 py-1 text-right font-medium">HOÀN</th>
                    </Fragment>
                  ))}
                  <th className="border-b border-r border-slate-200 bg-indigo-50 px-2 py-1 text-right font-semibold">Tổng HOLD</th>
                  <th className="border-b border-r border-slate-200 bg-indigo-50 px-2 py-1 text-right font-semibold">Tổng HOÀN</th>
                  <th className="border-b border-r border-slate-200 bg-indigo-50 px-2 py-1 text-right font-semibold">Còn lại</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={32} className="px-4 py-10 text-center text-slate-500">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={32} className="px-4 py-10 text-center text-slate-500">
                      Không có dữ liệu phù hợp.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r.employeeCode}
                      onClick={() => void openDetail(r)}
                      className="group cursor-pointer hover:bg-slate-50"
                    >
                      <td className="sticky left-0 z-10 w-[48px] min-w-[48px] max-w-[48px] border-b border-r border-slate-200 bg-white px-2 py-1.5 text-center group-hover:bg-slate-50">{r.stt}</td>
                      <td className="sticky left-[48px] z-10 w-[80px] min-w-[80px] max-w-[80px] border-b border-r border-slate-200 bg-white px-2 py-1.5 text-center font-mono font-medium group-hover:bg-slate-50">{r.employeeCode}</td>
                      <td className="sticky left-[128px] z-10 min-w-[190px] border-b border-r border-slate-300 bg-white px-3 py-1.5 whitespace-nowrap group-hover:bg-slate-50">{r.fullName}</td>
                      <td className="border-b border-r border-slate-200 px-2.5 py-1.5 whitespace-nowrap">{r.taxCode}</td>
                      <td className="border-b border-r border-slate-200 px-2.5 py-1.5 text-right">{fmtMoney(r.contractFee)}</td>
                      {MONTHS.map((m) => {
                        const cell = r.months[String(m)] ?? { hold: 0, release: 0 };
                        return (
                          <Fragment key={`cell-${r.employeeCode}-${m}`}>
                            <td className={`border-b border-r border-slate-200 px-2 py-1.5 text-right ${cell.hold > 0 ? 'bg-yellow-50 font-medium text-amber-800' : 'text-slate-300'}`}>
                              {cell.hold > 0 ? fmtMoney(cell.hold) : '0'}
                            </td>
                            <td className={`border-b border-r border-slate-200 px-2 py-1.5 text-right ${cell.release > 0 ? 'bg-sky-50 font-medium text-sky-800' : 'text-slate-300'}`}>
                              {cell.release > 0 ? fmtMoney(cell.release) : '0'}
                            </td>
                          </Fragment>
                        );
                      })}
                      <td className="border-b border-r border-slate-200 bg-indigo-50/40 px-2 py-1.5 text-right font-semibold">{fmtMoney(r.totalHold)}</td>
                      <td className="border-b border-r border-slate-200 bg-indigo-50/40 px-2 py-1.5 text-right font-semibold">{fmtMoney(r.totalRelease)}</td>
                      <td className={`border-b border-r border-slate-200 bg-indigo-50/40 px-2 py-1.5 text-right font-bold ${r.remaining < 0 ? 'text-rose-600' : r.remaining > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {fmtMoney(r.remaining)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Tổng cộng: <strong className="text-slate-800">{fmtMoney(total)}</strong> CTV</span>
              <span>•</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
              >
                {PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt} / trang
                  </option>
                ))}
              </select>
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      </div>

      {/* FIFO Detail Modal */}
      {detail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setDetail(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Sổ cái HOLD/HOÀN (FIFO) — {detail.employeeCode} ({detail.fullName})
                </h2>
                <p className="text-xs text-slate-500">Năm {year}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {detail.holds.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Chưa có bản ghi HOLD trong năm {year} (hoặc chưa bấm &quot;Tách chi phí&quot;).
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {detail.holds.map((h) => (
                  <div key={h.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">Kỳ HOLD: {fmtPeriod(h.holdPeriod)}</span>
                        <span className="text-slate-500">
                          • Ngày BMK TT: <strong className="font-medium text-slate-700">{fmtDate(h.paymentDate)}</strong>
                        </span>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        h.status === 'RELEASED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : h.status === 'PARTIAL'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                      }`}>
                        {h.status === 'RELEASED' ? 'Đã hoàn đủ' : h.status === 'PARTIAL' ? 'Hoàn một phần' : 'Chưa hoàn'}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <div>HOLD: <strong>{fmtMoney(h.holdAmount)}</strong></div>
                      <div>Đã hoàn: <strong className="text-sky-700">{fmtMoney(h.releasedAmount)}</strong></div>
                      <div>Còn lại: <strong className="text-amber-700">{fmtMoney(h.remainingAmount)}</strong></div>
                    </div>
                    {h.allocations.length > 0 && (
                      <div className="mt-2 border-t border-slate-100 pt-2 text-slate-600">
                        <span className="font-medium">Được hoàn bởi:</span>{' '}
                        {h.allocations.map((a, i) => (
                          <span key={i} className="mr-2 mb-1 inline-block rounded bg-sky-50 px-1.5 py-0.5 text-sky-800">
                            {fmtPeriod(a.releasePeriod)}
                            {a.paymentDate ? ` (TT: ${fmtDate(a.paymentDate)})` : ''}: {fmtMoney(a.amount)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
