import { AlignLeft, ArrowLeft, CalendarPlus, ChevronRight, Clock3, ExternalLink, FileText, FileUser, Image as ImageIcon, Link as LinkIcon, MessageSquareText, Pencil, Plus, Sparkles, Trash2, UserRoundCheck } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { JobFormModal } from "../components/JobFormModal";
import { ScheduleFormModal } from "../components/ScheduleFormModal";
import { ConfirmModal, Modal, PriorityBadge, StatusBadge } from "../components/ui";
import { useAppData } from "../context/AppDataContext";
import { calculateAppliedDays, createId, getNowISOString, updateJobStatus } from "../lib/storage";
import { JOB_STATUSES, type Job, type JobStatus, type ResumeItem, type ScheduleItem, type TimelineItem } from "../types";

const prepModules = [
  { key: "generalQuestions" as const, label: "通用问题准备" },
  { key: "projectPrep" as const, label: "项目准备" },
  { key: "businessCases" as const, label: "行业 / 业务 Case 问题" },
  { key: "reverseQuestions" as const, label: "反问面试官" },
];

export function JobDetailPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { data, updateData } = useAppData();
  const job = data.jobs.find((item) => item.id === jobId);
  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [resumeLinksOpen, setResumeLinksOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const initialJobIds = useMemo(() => jobId ? [jobId] : [], [jobId]);

  if (!job) {
    return <div className="card flex min-h-[65vh] flex-col items-center justify-center p-8 text-center"><p className="eyebrow">NOT FOUND</p><h1 className="mt-3 text-2xl font-semibold">没有找到这个岗位</h1><p className="mt-2 text-sm text-slate-500">它可能已经被删除，或链接不完整。</p><Link className="btn-primary mt-6" to="/jobs">返回岗位管理</Link></div>;
  }

  const appliedDays = calculateAppliedDays(job.appliedDate);
  const timeline = [...job.timeline].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const interviewCount = job.interviews?.length ?? 0;
  const relatedResumes = data.resumes.filter((resume) => resume.relatedJobIds?.includes(job.id));
  const jdSignals = [
    { label: "文本", present: !!job.jd.text, icon: <AlignLeft size={13} /> },
    { label: "链接", present: !!job.jd.url, icon: <LinkIcon size={13} /> },
    { label: "摘要", present: !!job.jd.summary, icon: <FileText size={13} /> },
    { label: "图片", present: !!job.jd.images?.length, icon: <ImageIcon size={13} /> },
    { label: "占位备注", present: !!job.jd.placeholder, icon: <MessageSquareText size={13} /> },
  ];

  function saveJob(next: Job) {
    updateData((current) => ({ ...current, jobs: current.jobs.map((item) => item.id === next.id ? next : item) }));
  }

  function changeStatus(status: JobStatus) {
    if (!job) return;
    saveJob(updateJobStatus(job, status));
  }

  function addTimeline(item: TimelineItem) {
    if (!job) return;
    saveJob({ ...job, timeline: [item, ...job.timeline], updatedAt: getNowISOString() });
  }

  function removeTimeline(id: string) {
    if (!job) return;
    saveJob({ ...job, timeline: job.timeline.filter((item) => item.id !== id), updatedAt: getNowISOString() });
  }

  function addSchedule(item: ScheduleItem) {
    updateData((current) => ({ ...current, schedules: [item, ...current.schedules] }));
  }

  function deleteJob() {
    if (!job) return;
    updateData((current) => ({
      ...current,
      jobs: current.jobs.filter((item) => item.id !== job.id),
      schedules: current.schedules.map((item) => ({ ...item, jobIds: item.jobIds?.filter((id) => id !== job.id) })),
    }));
    navigate("/jobs");
  }

  function saveResumeLinks(resumeIds: string[]) {
    if (!job) return;
    const now = getNowISOString();
    updateData((current) => ({
      ...current,
      jobs: current.jobs.map((item) => item.id === job.id ? { ...item, updatedAt: now } : item),
      resumes: current.resumes.map((resume) => {
        const currentIds = resume.relatedJobIds ?? [];
        const nextIds = resumeIds.includes(resume.id) ? [...new Set([...currentIds, job.id])] : currentIds.filter((id) => id !== job.id);
        return { ...resume, relatedJobIds: nextIds, updatedAt: now };
      }),
    }));
  }

  return (
    <>
      <Link className="mb-5 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-ink" to="/jobs"><ArrowLeft size={16} />返回岗位列表</Link>

      <header className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={job.status} /><PriorityBadge priority={job.priority} /></div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">{job.company}</h1>
          <p className="mt-1.5 text-base text-slate-500">{job.position}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Clock3 size={13} />最近状态更新：{formatDateTime(job.lastStatusUpdatedAt || job.updatedAt)}</span>
            {appliedDays !== null && job.status !== "待投递" && <span>已投递 {appliedDays} 天</span>}
            {job.applicationUrl && <a className="inline-flex items-center gap-1 text-brand-600 hover:underline" href={job.applicationUrl} target="_blank" rel="noreferrer">打开岗位链接<ExternalLink size={11} /></a>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => setStatusOpen(true)}><Pencil size={16} />修改状态</button>
          <button className="btn-secondary" onClick={() => setScheduleOpen(true)}><CalendarPlus size={16} />新增事项</button>
          <button className="btn-secondary" onClick={() => setTimelineOpen(true)}><Plus size={16} />新增 timeline</button>
          <Link className="btn-primary" to={`/jobs/${job.id}/prep`}><Sparkles size={16} />专项准备</Link>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="grid gap-4 md:grid-cols-2">
          <section className="card flex min-h-64 flex-col p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600"><FileText size={18} /></div><div><h2 className="font-semibold">JD 信息</h2><p className="mt-0.5 text-xs text-slate-500">已保存内容摘要</p></div></div><button className="btn-ghost !p-2" onClick={() => setEditOpen(true)} aria-label="编辑 JD 信息"><Pencil size={15} /></button></div>
            <div className="mt-5 flex flex-wrap gap-2">{jdSignals.map((item) => <span key={item.label} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs ${item.present ? "bg-brand-50 text-brand-700" : "bg-slate-50 text-slate-400"}`}>{item.icon}{item.label}{item.present ? " · 有" : " · 无"}</span>)}</div>
            {job.jd.summary ? <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-600">{job.jd.summary}</p> : job.jd.placeholder ? <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-700">{job.jd.placeholder}</p> : job.jd.text ? <p className="mt-4 text-sm text-slate-500">已保存 {job.jd.text.length} 字 JD 原文</p> : null}
            {job.jd.images && job.jd.images.length > 0 && <div className="mt-4 flex gap-2">{job.jd.images.slice(0, 3).map((image, index) => <img key={index} src={image} alt={`JD 图片 ${index + 1}`} className="h-14 w-14 rounded-lg border border-line object-cover" />)}{job.jd.images.length > 3 && <div className="grid h-14 w-14 place-items-center rounded-lg bg-slate-100 text-xs text-slate-500">+{job.jd.images.length - 3}</div>}</div>}
            <div className="mt-auto flex items-center justify-between pt-5">{job.jd.url ? <a className="inline-flex items-center gap-1 text-xs text-brand-600 hover:underline" href={job.jd.url} target="_blank" rel="noreferrer">打开 JD 链接<ExternalLink size={11} /></a> : <span />}<button className="text-xs font-medium text-slate-500 hover:text-brand-700" onClick={() => setEditOpen(true)}>编辑 JD</button></div>
          </section>

          <Link to={`/jobs/${job.id}/prep`} className="card group flex min-h-64 flex-col p-5 transition hover:-translate-y-0.5 hover:border-slate-300 sm:p-6">
            <div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700"><Sparkles size={18} /></div><div><h2 className="font-semibold">岗位专项准备</h2><p className="mt-0.5 text-xs text-slate-500">四个岗位专属模块</p></div></div><ChevronRight size={17} className="text-slate-300 transition group-hover:translate-x-0.5" /></div>
            <div className="mt-5 space-y-3">{prepModules.map((module) => <div key={module.key} className="flex items-center justify-between border-b border-line pb-2.5 last:border-0"><span className="text-sm text-slate-600">{module.label}</span><span className="text-sm font-semibold text-slate-800">{job.prep[module.key].length}</span></div>)}</div>
            <p className="mt-auto pt-4 text-xs font-medium text-brand-700">进入专项准备</p>
          </Link>

          <section className="card flex min-h-56 flex-col p-5 sm:p-6">
            <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600"><UserRoundCheck size={18} /></div><div><h2 className="font-semibold">面试记录</h2><p className="mt-0.5 text-xs text-slate-500">{interviewCount} 条基础记录</p></div></div>
            {interviewCount === 0 ? <div className="mt-5 flex flex-1 items-center justify-center rounded-xl bg-slate-50 px-4 py-7 text-center text-sm leading-6 text-slate-500">MVP1 暂保留轻量入口；当前可用 timeline 记录面试节点。</div> : <div className="mt-5 space-y-2">{job.interviews?.slice(0, 3).map((record) => <div key={record.id} className="rounded-xl bg-slate-50 px-3.5 py-3"><p className="text-sm font-medium">{record.round || "面试记录"}</p><p className="mt-1 text-xs text-slate-500">{record.date || "时间未记录"}{record.result ? ` · ${record.result}` : ""}</p></div>)}</div>}
          </section>

          <section className="card flex min-h-56 flex-col p-5 sm:p-6">
            <div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-50 text-cyan-700"><FileUser size={18} /></div><div><h2 className="font-semibold">关联简历</h2><p className="mt-0.5 text-xs text-slate-500">{relatedResumes.length} 个简历版本</p></div></div><button className="btn-ghost !p-2" onClick={() => setResumeLinksOpen(true)} aria-label="编辑关联简历"><Pencil size={15} /></button></div>
            {relatedResumes.length ? <div className="mt-5 space-y-2">{relatedResumes.map((resume) => <Link key={resume.id} to="/resumes" className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700"><span>{resume.name}</span><ChevronRight size={14} /></Link>)}</div> : <div className="mt-5 flex flex-1 items-center justify-center rounded-xl bg-slate-50 px-4 py-7 text-center text-sm leading-6 text-slate-500">还没有关联简历，可从简历管理页创建版本。</div>}
            <div className="mt-auto flex items-center justify-between pt-4"><Link className="text-xs font-medium text-brand-700" to="/resumes">前往简历管理</Link><button className="text-xs font-medium text-slate-500 hover:text-brand-700" onClick={() => setResumeLinksOpen(true)}>编辑关联</button></div>
          </section>

          <section className="card flex min-h-56 flex-col p-5 sm:p-6">
            <div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600"><MessageSquareText size={18} /></div><div><h2 className="font-semibold">备注</h2><p className="mt-0.5 text-xs text-slate-500">岗位相关补充信息</p></div></div><button className="btn-ghost !p-2" onClick={() => setNotesOpen(true)} aria-label="编辑备注"><Pencil size={15} /></button></div>
            {job.notes ? <p className="mt-5 line-clamp-5 whitespace-pre-wrap text-sm leading-6 text-slate-600">{job.notes}</p> : <div className="mt-5 flex flex-1 items-center justify-center rounded-xl bg-slate-50 px-4 py-7 text-center text-sm text-slate-500">还没有备注</div>}
            <button className="mt-auto self-start pt-4 text-xs font-medium text-brand-700" onClick={() => setNotesOpen(true)}>{job.notes ? "编辑备注" : "添加备注"}</button>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-5">
            <div className="flex items-center justify-between"><div><h2 className="font-semibold">最近 timeline</h2><p className="mt-1 text-xs text-slate-500">最多展示 5 条</p></div><button className="btn-ghost !p-2" onClick={() => setTimelineOpen(true)} aria-label="添加 timeline"><Plus size={18} /></button></div>
            {timeline.length === 0 ? <div className="mt-5 rounded-xl bg-slate-50 px-4 py-7 text-center text-sm text-slate-500">还没有进展记录</div> : <div className="mt-5 space-y-5">{timeline.map((item) => <div key={item.id} className="group relative pl-5 before:absolute before:left-0 before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-brand-500"><div className="flex items-start justify-between gap-2"><div><p className="text-sm font-medium leading-5">{item.title}</p><p className="mt-1 text-[11px] text-slate-400">{formatDateTime(item.date)} · {item.type}</p>{item.note && <p className="mt-2 text-xs leading-5 text-slate-500">{item.note}</p>}</div><button className="text-slate-300 opacity-100 transition hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100" onClick={() => removeTimeline(item.id)} aria-label={`删除 timeline ${item.title}`}><Trash2 size={13} /></button></div></div>)}</div>}
          </section>

          {job.priorityNote && <section className="rounded-2xl border border-amber-100 bg-amber-50 p-5"><p className="text-xs font-semibold text-amber-700">优先级备注</p><p className="mt-2 text-sm leading-6 text-amber-800/80">{job.priorityNote}</p></section>}
          <button className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-rose-50 hover:text-rose-600" onClick={() => setDeleteOpen(true)}><Trash2 size={15} />删除这个岗位</button>
        </aside>
      </div>

      <JobFormModal open={editOpen} job={job} onClose={() => setEditOpen(false)} onSave={saveJob} />
      <StatusModal open={statusOpen} current={job.status} onClose={() => setStatusOpen(false)} onSave={changeStatus} />
      <ScheduleFormModal open={scheduleOpen} jobs={data.jobs} initialJobIds={initialJobIds} initialCompany={job.company} onClose={() => setScheduleOpen(false)} onSave={addSchedule} />
      <TimelineModal open={timelineOpen} onClose={() => setTimelineOpen(false)} onSave={addTimeline} />
      <NotesModal open={notesOpen} notes={job.notes ?? ""} onClose={() => setNotesOpen(false)} onSave={(notes) => saveJob({ ...job, notes: notes || undefined, updatedAt: getNowISOString() })} />
      <ResumeLinksModal open={resumeLinksOpen} resumes={data.resumes} selectedIds={relatedResumes.map((resume) => resume.id)} onClose={() => setResumeLinksOpen(false)} onSave={saveResumeLinks} />
      <ConfirmModal open={deleteOpen} title="删除岗位？" description={`“${job.company} · ${job.position}”的详情、timeline 和专项准备都会被删除，此操作无法撤销。`} onClose={() => setDeleteOpen(false)} onConfirm={deleteJob} />
    </>
  );
}

function StatusModal({ open, current, onClose, onSave }: { open: boolean; current: JobStatus; onClose: () => void; onSave: (status: JobStatus) => void }) {
  const [status, setStatus] = useState<JobStatus>(current);
  useEffect(() => { if (open) setStatus(current); }, [current, open]);
  function submit(event: FormEvent) { event.preventDefault(); onSave(status); onClose(); }
  return <Modal open={open} title="修改岗位状态" description="状态变化会自动记录到 timeline。" onClose={onClose} width="max-w-md"><form onSubmit={submit}><label><span className="label">新状态</span><select className="input" value={status} onChange={(e) => setStatus(e.target.value as JobStatus)}>{JOB_STATUSES.map((value) => <option key={value}>{value}</option>)}</select></label><div className="mt-6 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary" disabled={status === current}>确认修改</button></div></form></Modal>;
}

function TimelineModal({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (item: TimelineItem) => void }) {
  const [date, setDate] = useState("");
  const [type, setType] = useState("manual");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => { if (open) { setDate(getLocalDateTimeValue()); setType("manual"); setTitle(""); setNote(""); } }, [open]);
  function submit(event: FormEvent) { event.preventDefault(); onSave({ id: createId("timeline"), date, type: type.trim(), title: title.trim(), note: note.trim() }); onClose(); }
  return <Modal open={open} title="新增 timeline 记录" onClose={onClose}><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label><span className="label">时间</span><input className="input" type="datetime-local" value={date} onInput={(e) => setDate(e.currentTarget.value)} required /></label><label><span className="label">类型</span><input className="input" value={type} onChange={(e) => setType(e.target.value)} placeholder="例如：interview、follow_up" required /></label></div><label><span className="label">标题</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="发生了什么？" required autoFocus /></label><label><span className="label">备注</span><textarea className="input min-h-24" value={note} onChange={(e) => setNote(e.target.value)} placeholder="可选" /></label><div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary">添加记录</button></div></form></Modal>;
}

function NotesModal({ open, notes, onClose, onSave }: { open: boolean; notes: string; onClose: () => void; onSave: (notes: string) => void }) {
  const [value, setValue] = useState(notes);
  useEffect(() => { if (open) setValue(notes); }, [notes, open]);
  function submit(event: FormEvent) { event.preventDefault(); onSave(value.trim()); onClose(); }
  return <Modal open={open} title="编辑岗位备注" onClose={onClose}><form onSubmit={submit}><label><span className="label">备注</span><textarea className="input min-h-48 resize-y" value={value} onChange={(e) => setValue(e.target.value)} placeholder="内推人、团队信息、待确认问题……" autoFocus /></label><div className="mt-5 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary">保存备注</button></div></form></Modal>;
}

function ResumeLinksModal({ open, resumes, selectedIds, onClose, onSave }: { open: boolean; resumes: ResumeItem[]; selectedIds: string[]; onClose: () => void; onSave: (ids: string[]) => void }) {
  const [ids, setIds] = useState<string[]>(selectedIds);
  useEffect(() => { if (open) setIds(selectedIds); }, [open, selectedIds]);
  function toggle(id: string) { setIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]); }
  function submit(event: FormEvent) { event.preventDefault(); onSave(ids); onClose(); }
  return <Modal open={open} title="编辑关联简历" description="选择要用于当前岗位的一个或多个简历版本。" onClose={onClose}><form onSubmit={submit}>{resumes.length ? <div className="space-y-2">{resumes.map((resume) => { const checked = ids.includes(resume.id); return <label key={resume.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 ${checked ? "border-brand-500 bg-brand-50" : "border-line"}`}><input type="checkbox" checked={checked} onChange={() => toggle(resume.id)} className="mt-0.5 h-4 w-4 accent-brand-600" /><span><span className="block text-sm font-medium">{resume.name}</span><span className="mt-1 block text-xs text-slate-500">{resume.direction || "未设置类型"}</span></span></label>; })}</div> : <div className="rounded-xl bg-slate-50 px-4 py-8 text-center"><p className="text-sm text-slate-500">还没有简历版本</p><Link className="btn-primary mt-4" to="/resumes" onClick={onClose}>前往创建简历</Link></div>}<div className="mt-6 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary" disabled={!resumes.length}>保存关联</button></div></form></Modal>;
}

function formatDateTime(value?: string) {
  if (!value) return "未记录";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

function getLocalDateTimeValue() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
