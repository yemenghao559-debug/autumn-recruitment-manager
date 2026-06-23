import { Ban, CalendarDays, Check, Circle, Clock3, ExternalLink, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ScheduleFormModal } from "../components/ScheduleFormModal";
import { ConfirmModal, EmptyState, PageHeader, PriorityBadge } from "../components/ui";
import { useAppData } from "../context/AppDataContext";
import { getNowISOString, getPriorityRank, getScheduleDisplayTime, getSchedulePriority, getScheduleTimeValue } from "../lib/storage";
import type { Job, ScheduleItem } from "../types";

type Filter = "未完成" | "已完成" | "已取消" | "全部";

export function SchedulesPage() {
  const { data, updateData } = useAppData();
  const [filter, setFilter] = useState<Filter>("未完成");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [deleting, setDeleting] = useState<ScheduleItem | null>(null);
  const items = useMemo(() => data.schedules
    .filter((item) => filter === "全部" || item.status === filter)
    .sort((a, b) => getPriorityRank(getSchedulePriority(a, data.jobs)) - getPriorityRank(getSchedulePriority(b, data.jobs)) || scheduleTime(a) - scheduleTime(b)), [data.jobs, data.schedules, filter]);

  function saveItem(item: ScheduleItem) {
    updateData((current) => {
      const exists = current.schedules.some((value) => value.id === item.id);
      return { ...current, schedules: exists ? current.schedules.map((value) => value.id === item.id ? item : value) : [item, ...current.schedules] };
    });
  }

  function setStatus(item: ScheduleItem, status: ScheduleItem["status"]) {
    saveItem({ ...item, status, updatedAt: getNowISOString() });
  }

  function deleteItem() {
    if (!deleting) return;
    updateData((current) => ({ ...current, schedules: current.schedules.filter((item) => item.id !== deleting.id) }));
    setDeleting(null);
  }

  return (
    <>
      <PageHeader eyebrow="SCHEDULE" title="事项管理" description="把有时间压力的事情单独拎出来：面试、笔试、截止日期，以及真正要完成的准备任务。" actions={<button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={17} />新增事项</button>} />

      {data.schedules.length > 0 && <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1 sm:w-fit">{(["未完成", "已完成", "已取消", "全部"] as Filter[]).map((value) => <button key={value} onClick={() => setFilter(value)} className={`shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition ${filter === value ? "bg-ink text-white" : "text-slate-500 hover:bg-slate-50 hover:text-ink"}`}>{value}<span className="ml-1.5 text-xs opacity-60">{value === "全部" ? data.schedules.length : data.schedules.filter((item) => item.status === value).length}</span></button>)}</div>}

      {data.schedules.length === 0 ? (
        <EmptyState icon={<CalendarDays size={22} />} title="还没有任何事项" description="从下一场面试、一个笔试截止时间，或今天要完成的准备任务开始。" action={<button className="btn-primary" onClick={() => setFormOpen(true)}><Plus size={16} />新增第一个事项</button>} />
      ) : items.length === 0 ? (
        <EmptyState title={`没有${filter}事项`} description="这个分组目前是空的。" action={<button className="btn-secondary" onClick={() => setFilter("全部")}>查看全部</button>} />
      ) : (
        <div className="space-y-3">
          {items.map((item) => <ScheduleCard key={item.id} item={item} jobs={data.jobs} onEdit={() => { setEditing(item); setFormOpen(true); }} onDelete={() => setDeleting(item)} onStatus={(status) => setStatus(item, status)} />)}
        </div>
      )}

      <ScheduleFormModal open={formOpen} item={editing} jobs={data.jobs} onClose={() => setFormOpen(false)} onSave={saveItem} />
      <ConfirmModal open={!!deleting} title="删除事项？" description={`“${deleting?.title ?? ""}”将被永久删除。`} onClose={() => setDeleting(null)} onConfirm={deleteItem} />
    </>
  );
}

function ScheduleCard({ item, jobs, onEdit, onDelete, onStatus }: { item: ScheduleItem; jobs: Job[]; onEdit: () => void; onDelete: () => void; onStatus: (status: ScheduleItem["status"]) => void }) {
  const relatedJobs = jobs.filter((job) => item.jobIds?.includes(job.id));
  const company = item.company || [...new Set(relatedJobs.map((job) => job.company))].join("、");
  const time = getScheduleDisplayTime(item);
  const isDone = item.status !== "未完成";
  const statusStyle = item.status === "已完成" ? "bg-emerald-50 text-emerald-700" : item.status === "已取消" ? "bg-slate-100 text-slate-500" : "bg-blue-50 text-blue-700";
  return (
    <article className={`card group flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${isDone ? "opacity-65" : ""}`}>
      <button onClick={() => onStatus(item.status === "未完成" ? "已完成" : "未完成")} className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${item.status === "已完成" ? "bg-emerald-100 text-emerald-700" : item.status === "已取消" ? "bg-slate-100 text-slate-500" : "bg-slate-100 text-slate-400 hover:bg-brand-50 hover:text-brand-600"}`} aria-label={item.status === "未完成" ? "标记为已完成" : "恢复为未完成"}>{item.status === "已完成" ? <Check size={18} /> : item.status === "已取消" ? <X size={18} /> : <Circle size={17} />}</button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{item.type}</span><span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyle}`}>{item.status}</span><PriorityBadge priority={getSchedulePriority(item, jobs)} /><h2 className={`text-sm font-semibold sm:text-base ${isDone ? "line-through decoration-slate-300" : ""}`}>{item.title}</h2></div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500"><span className="flex items-center gap-1.5"><Clock3 size={13} />{time}</span>{company && <span>{company}</span>}{relatedJobs.map((job) => <Link key={job.id} className="rounded-md bg-brand-50 px-2 py-1 text-brand-700 hover:underline" to={`/jobs/${job.id}`}>{job.position}</Link>)}{item.locationOrUrl && (/^https?:\/\//.test(item.locationOrUrl) ? <a className="inline-flex items-center gap-1 text-brand-600 hover:underline" href={item.locationOrUrl} target="_blank" rel="noreferrer">打开链接<ExternalLink size={11} /></a> : <span>{item.locationOrUrl}</span>)}</div>
        {item.note && <p className="mt-2 text-xs leading-5 text-slate-400">{item.note}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto sm:opacity-0 sm:transition sm:group-hover:opacity-100">{item.status !== "未完成" && <button className="btn-ghost !p-2" onClick={() => onStatus("未完成")} aria-label="恢复为未完成"><RotateCcw size={15} /></button>}<button className="btn-ghost !p-2" onClick={onEdit} aria-label="编辑"><Pencil size={15} /></button>{item.status === "未完成" && <button className="btn-ghost !p-2" onClick={() => onStatus("已取消")} aria-label="取消事项"><Ban size={15} /></button>}<button className="btn-ghost !p-2 hover:!text-rose-600" onClick={onDelete} aria-label="删除"><Trash2 size={15} /></button></div>
    </article>
  );
}

function scheduleTime(item: ScheduleItem) {
  const value = getScheduleTimeValue(item);
  if (!value) return Number.MAX_SAFE_INTEGER;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}
