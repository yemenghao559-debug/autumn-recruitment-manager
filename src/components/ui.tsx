import { Inbox, X } from "lucide-react";
import type { ReactNode } from "react";
import type { JobStatus, Priority } from "../types";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="card flex min-h-60 flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">{icon ?? <Inbox size={22} />}</div>
      <h3 className="font-semibold text-ink">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({ open, title, description, children, onClose, width = "max-w-xl" }: { open: boolean; title: string; description?: string; children: ReactNode; onClose: () => void; width?: string }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 bg-slate-950/30 backdrop-blur-[2px]" onClick={onClose} aria-label="关闭弹窗遮罩" />
      <div className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6 ${width}`}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div><h2 className="text-lg font-semibold text-ink">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500">{description}</p>}</div>
          <button type="button" className="btn-ghost !p-2" onClick={onClose} aria-label="关闭"><X size={19} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const statusStyles: Record<JobStatus, string> = {
  "待投递": "bg-slate-100 text-slate-600",
  "已投递": "bg-blue-50 text-blue-700",
  "笔试/测评": "bg-violet-50 text-violet-700",
  "一面": "bg-amber-50 text-amber-700",
  "二面": "bg-orange-50 text-orange-700",
  "三面/终面": "bg-rose-50 text-rose-700",
  "HR 面": "bg-pink-50 text-pink-700",
  "OC": "bg-teal-50 text-teal-700",
  "Offer": "bg-emerald-100 text-emerald-800",
  "已入池": "bg-cyan-50 text-cyan-700",
  "已挂/感谢信": "bg-slate-100 text-slate-500",
  "已放弃": "bg-slate-100 text-slate-400",
};

export function StatusBadge({ status }: { status: JobStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}>{status}</span>;
}

export function PriorityBadge({ priority }: { priority?: Priority }) {
  if (!priority) return null;
  const styles = priority === "A" ? "bg-rose-50 text-rose-700" : priority === "B" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600";
  return <span className={`inline-grid h-7 w-7 place-items-center rounded-lg text-xs font-semibold ${styles}`}>{priority}</span>;
}

export function ConfirmModal({ open, title, description, confirmLabel = "确认删除", danger = true, onConfirm, onClose }: { open: boolean; title: string; description: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={open} title={title} onClose={onClose} width="max-w-md">
      <p className="text-sm leading-6 text-slate-600">{description}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>取消</button>
        <button className={danger ? "inline-flex items-center rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-700" : "btn-primary"} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}
