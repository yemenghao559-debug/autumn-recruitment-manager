import { BriefcaseBusiness, Columns3, LayoutList, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { JobFormModal } from "../components/JobFormModal";
import { ConfirmModal, EmptyState, PageHeader, PriorityBadge, StatusBadge } from "../components/ui";
import { useAppData } from "../context/AppDataContext";
import { getPriorityRank } from "../lib/storage";
import { JOB_STATUSES, type Job, type JobStatus } from "../types";

type ViewMode = "list" | "board";

export function JobsPage() {
  const { data, updateData } = useAppData();
  const [view, setView] = useState<ViewMode>("list");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState<Job | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<JobStatus | "全部">("全部");

  const searched = useMemo(() => data.jobs.filter((job) => `${job.company} ${job.position}`.toLowerCase().includes(query.trim().toLowerCase())), [data.jobs, query]);
  const filtered = useMemo(() => searched.filter((job) => status === "全部" || job.status === status).sort((a, b) => getPriorityRank(a.priority) - getPriorityRank(b.priority) || statusTime(b) - statusTime(a)), [searched, status]);

  function saveJob(job: Job, relatedResumeIds: string[]) {
    updateData((current) => {
      const exists = current.jobs.some((item) => item.id === job.id);
      return {
        ...current,
        jobs: exists ? current.jobs.map((item) => item.id === job.id ? job : item) : [job, ...current.jobs],
        resumes: current.resumes.map((resume) => {
          const previousIds = resume.relatedJobIds ?? [];
          const shouldLink = relatedResumeIds.includes(resume.id);
          const nextIds = shouldLink ? Array.from(new Set([...previousIds, job.id])) : previousIds.filter((id) => id !== job.id);
          const changed = nextIds.length !== previousIds.length || nextIds.some((id, index) => id !== previousIds[index]);
          return changed ? { ...resume, relatedJobIds: nextIds, updatedAt: job.updatedAt } : resume;
        }),
      };
    });
  }

  function deleteJob() {
    if (!deleting) return;
    updateData((current) => ({
      ...current,
      jobs: current.jobs.filter((job) => job.id !== deleting.id),
      schedules: current.schedules.map((item) => ({ ...item, jobIds: item.jobIds?.filter((id) => id !== deleting.id) })),
      resumes: current.resumes.map((resume) => ({ ...resume, relatedJobIds: resume.relatedJobIds?.filter((id) => id !== deleting.id) })),
    }));
    setDeleting(null);
  }

  return (
    <>
      <PageHeader eyebrow="OPPORTUNITIES" title="岗位管理" description={`共 ${data.jobs.length} 个岗位。列表适合快速浏览，看板适合观察整个投递漏斗。`} actions={<button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={17} />新建岗位</button>} />

      {data.jobs.length > 0 && <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative min-w-0 flex-1"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} /><input className="input pl-10" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索公司或岗位" aria-label="搜索岗位" /></label>
        {view === "list" && <select className="input lg:w-44" value={status} onChange={(e) => setStatus(e.target.value as JobStatus | "全部")} aria-label="筛选岗位状态"><option value="全部">全部状态</option>{JOB_STATUSES.map((value) => <option key={value}>{value}</option>)}</select>}
        <div className="flex shrink-0 rounded-xl border border-line bg-white p-1">
          <button className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition lg:flex-none ${view === "list" ? "bg-ink text-white" : "text-slate-500 hover:bg-slate-50"}`} onClick={() => setView("list")}><LayoutList size={15} />列表</button>
          <button className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition lg:flex-none ${view === "board" ? "bg-ink text-white" : "text-slate-500 hover:bg-slate-50"}`} onClick={() => setView("board")}><Columns3 size={15} />看板</button>
        </div>
      </div>}

      {data.jobs.length === 0 ? (
        <EmptyState icon={<BriefcaseBusiness size={23} />} title="岗位库等待第一条记录" description="记录公司、岗位、链接和 JD，后续进展就有了清晰的落点。" action={<button className="btn-primary" onClick={() => setFormOpen(true)}><Plus size={16} />新建第一个岗位</button>} />
      ) : view === "list" ? (
        filtered.length === 0 ? <EmptyState title="没有匹配的岗位" description="换个关键词或筛选条件试试。" action={<button className="btn-secondary" onClick={() => { setQuery(""); setStatus("全部"); }}>清除筛选</button>} /> : <JobList jobs={filtered} onEdit={(job) => { setEditing(job); setFormOpen(true); }} onDelete={setDeleting} />
      ) : (
        <JobBoard jobs={searched} onEdit={(job) => { setEditing(job); setFormOpen(true); }} onDelete={setDeleting} />
      )}

      <JobFormModal open={formOpen} job={editing} resumes={data.resumes} selectedResumeIds={editing ? data.resumes.filter((resume) => resume.relatedJobIds?.includes(editing.id)).map((resume) => resume.id) : []} onClose={() => setFormOpen(false)} onSave={saveJob} />
      <ConfirmModal open={!!deleting} title="删除岗位？" description={`“${deleting?.company ?? ""} · ${deleting?.position ?? ""}”的详情、timeline 和专项准备都会被删除。关联事项会保留，但不再关联此岗位。`} onClose={() => setDeleting(null)} onConfirm={deleteJob} />
    </>
  );
}

function JobList({ jobs, onEdit, onDelete }: { jobs: Job[]; onEdit: (job: Job) => void; onDelete: (job: Job) => void }) {
  return <div className="space-y-3">{jobs.map((job) => <article key={job.id} className="card group flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"><Link to={`/jobs/${job.id}`} className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="truncate text-base font-semibold">{job.company}</h2><span className="text-slate-300">·</span><p className="truncate text-sm text-slate-600">{job.position}</p></div><div className="mt-3 flex flex-wrap items-center gap-3"><StatusBadge status={job.status} /><PriorityBadge priority={job.priority} />{!job.priority && <span className="text-xs text-slate-400">无优先级</span>}<span className="text-xs text-slate-400">状态更新于 {formatDateTime(job.lastStatusUpdatedAt)}</span></div></Link><div className="flex shrink-0 self-end opacity-100 transition sm:self-auto sm:opacity-0 sm:group-hover:opacity-100"><button className="btn-ghost !p-2" onClick={() => onEdit(job)} aria-label={`编辑 ${job.company} ${job.position}`}><Pencil size={15} /></button><button className="btn-ghost !p-2 hover:!text-rose-600" onClick={() => onDelete(job)} aria-label={`删除 ${job.company} ${job.position}`}><Trash2 size={15} /></button></div></article>)}</div>;
}

function JobBoard({ jobs, onEdit, onDelete }: { jobs: Job[]; onEdit: (job: Job) => void; onDelete: (job: Job) => void }) {
  return <div className="overflow-x-auto pb-4"><div className="grid min-w-max auto-cols-[280px] grid-flow-col gap-4">{JOB_STATUSES.map((status) => {
    const columnJobs = jobs.filter((job) => job.status === status).sort((a, b) => getPriorityRank(a.priority) - getPriorityRank(b.priority) || statusTime(b) - statusTime(a));
    return <section key={status} className="rounded-2xl bg-slate-100/70 p-3"><div className="mb-3 flex items-center justify-between px-1"><h2 className="text-sm font-semibold text-slate-700">{status}</h2><span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">{columnJobs.length}</span></div><div className="space-y-2">{columnJobs.length === 0 ? <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400">暂无岗位</div> : columnJobs.map((job) => <article key={job.id} className="group rounded-xl border border-line bg-white p-4 shadow-sm"><Link to={`/jobs/${job.id}`}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-sm font-semibold">{job.company}</h3><p className="mt-1 truncate text-xs text-slate-500">{job.position}</p></div><PriorityBadge priority={job.priority} /></div><p className="mt-3 text-[11px] text-slate-400">更新于 {formatDateTime(job.lastStatusUpdatedAt)}</p></Link><div className="mt-3 flex justify-end border-t border-line pt-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"><button className="btn-ghost !p-1.5" onClick={() => onEdit(job)} aria-label={`编辑 ${job.company} ${job.position}`}><Pencil size={14} /></button><button className="btn-ghost !p-1.5 hover:!text-rose-600" onClick={() => onDelete(job)} aria-label={`删除 ${job.company} ${job.position}`}><Trash2 size={14} /></button></div></article>)}</div></section>;
  })}</div></div>;
}

function formatDateTime(value?: string) {
  if (!value) return "未记录";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

function statusTime(job: Job) {
  const time = new Date(job.lastStatusUpdatedAt || job.updatedAt).getTime();
  return Number.isNaN(time) ? 0 : time;
}
