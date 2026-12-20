import { useCallback, useEffect, useRef, useState } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import {
  getStandardWorkdays,
  importStandardWorkdays,
  updateStandardWorkdays,
} from '../services/api/serviceFees';

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export default function StandardWorkdaysPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [year, setYear] = useState<number>(2026);
  const [months, setMonths] = useState<Record<string, string>>({});
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [updatedBy, setUpdatedBy] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [importing, setImporting] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = useCallback(async (targetYear: number) => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await getStandardWorkdays(targetYear);
      const next: Record<string, string> = {};
      MONTHS.forEach((m) => {
        const v = res.months[String(m)];
        next[String(m)] = v !== null && v !== undefined ? String(v) : '';
      });
      setMonths(next);
      setUpdatedAt(res.updatedAt ?? null);
      setUpdatedBy(res.updatedBy ?? null);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không tải được cấu hình ngày công chuẩn',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(year);
  }, [year, loadData]);

  const handleSave = async () => {
    if (!isAdmin) return;
    setSaving(true);
    setMessage(null);
    try {
      const payload: Record<string, number | null> = {};
      for (const m of MONTHS) {
        const raw = (months[String(m)] ?? '').trim();
        if (!raw) {
          payload[String(m)] = null;
        } else {
          const num = Number(raw);
          if (Number.isNaN(num) || num <= 0 || num > 31) {
            setMessage({ type: 'error', text: `Ngày công tháng ${m} phải là số trong khoảng (0, 31]` });
            setSaving(false);
            return;
          }
          payload[String(m)] = num;
        }
      }
      const res = await updateStandardWorkdays(year, payload);
      setUpdatedAt(res.updatedAt ?? null);
      setUpdatedBy(res.updatedBy ?? null);
      setMessage({ type: 'success', text: `Đã lưu cấu hình ngày công chuẩn năm ${year}.` });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Lưu cấu hình thất bại',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleImportFile = async (file: File) => {
    if (!isAdmin) return;
    setImporting(true);
    setMessage(null);
    try {
      const res = await importStandardWorkdays(year, file);
      const next: Record<string, string> = {};
      MONTHS.forEach((m) => {
        const v = res.months[String(m)];
        next[String(m)] = v !== null && v !== undefined ? String(v) : '';
      });
      setMonths(next);
      setUpdatedAt(res.updatedAt ?? null);
      setUpdatedBy(res.updatedBy ?? null);
      setMessage({ type: 'success', text: `Đã import ngày công chuẩn năm ${year} từ ${file.name}.` });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Import file thất bại',
      });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Cấu hình ngày công chuẩn</h1>
            <p className="mt-1 text-sm text-slate-500">
              Dùng để xác định CTV nghỉ việc khi ngày công thực tế vượt ngày công chuẩn của tháng.
              {!isAdmin && ' (Chế độ chỉ xem — chỉ Admin mới có quyền chỉnh sửa)'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-house-green focus:outline-none"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>
            {isAdmin && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xlsm"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleImportFile(f);
                  }}
                />
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {importing ? 'Đang import...' : 'Import Excel'}
                </button>
                <button
                  type="button"
                  disabled={saving || loading}
                  onClick={() => void handleSave()}
                  className="rounded-lg bg-house-green px-4 py-2 text-sm font-medium text-white hover:bg-house-green/90 disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
                </button>
              </>
            )}
          </div>
        </div>

        {message && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              message.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Đang tải dữ liệu...</div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {MONTHS.map((m) => {
                  const rawVal = (months[String(m)] ?? '').trim();
                  const isMissing = !rawVal;
                  return (
                    <label
                      key={m}
                      className={`flex flex-col gap-1.5 rounded-lg border p-3 transition-colors ${
                        isMissing
                          ? 'border-rose-400 bg-rose-50/40'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide">
                        <span className={isMissing ? 'text-rose-700' : 'text-slate-600'}>
                          Tháng {m}/{year}
                        </span>
                        {isMissing && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold normal-case text-rose-700">
                            Chưa nhập
                          </span>
                        )}
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="31"
                        disabled={!isAdmin}
                        value={months[String(m)] ?? ''}
                        placeholder="Chưa chốt"
                        onChange={(e) =>
                          setMonths((prev) => ({ ...prev, [String(m)]: e.target.value }))
                        }
                        className={`rounded-md border bg-white px-3 py-2 text-sm font-semibold focus:outline-none disabled:bg-slate-100 disabled:text-slate-600 ${
                          isMissing
                            ? 'border-rose-400 text-rose-900 placeholder:text-rose-400 focus:border-rose-500'
                            : 'border-slate-300 text-slate-900 focus:border-house-green'
                        }`}
                      />
                    </label>
                  );
                })}
              </div>
              {(updatedAt || updatedBy) && (
                <p className="mt-4 text-xs text-slate-500">
                  Cập nhật lần cuối: {updatedAt ? new Date(updatedAt).toLocaleString('vi-VN') : '—'}
                  {updatedBy ? ` bởi ${updatedBy}` : ''}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
