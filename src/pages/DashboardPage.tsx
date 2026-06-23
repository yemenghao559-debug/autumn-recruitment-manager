import { ArrowRight, BriefcaseBusiness, CalendarClock, CheckCircle2, CircleDashed, Database, ExternalLink, MapPin, Plus, Send, Star, Trophy, XCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { JobFormModal } from "../components/JobFormModal";
import { ScheduleFormModal } from "../components/ScheduleFormModal";
import { EmptyState, PageHeader, PriorityBadge } from "../components/ui";
import { useAppData } from "../context/AppDataContext";
import { getPriorityRank, getScheduleDisplayTime, getSchedulePriority, getScheduleTimeValue } from "../lib/storage";
import type { Job, ScheduleItem } from "../types";

const INTERVIEW_STATUSES = ["一面", "二面", "三面/终面", "HR 面", "OC"];
const FINISHED_STATUSES = ["已挂/感谢信", "已放弃"];

export function DashboardPage() {
  const { data, updateData } = useAppData();
  const [jobOpen, setJobOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const now = Date.now();
  const weekRange = getCurrentWeekRange();

  const upcoming = data.schedules
    .filter((item) => {
      const value = getScheduleTimeValue(item);
      if (item.status !== "未完成" || !value) return false;
      const time = new Date(value).getTime();
      return !Number.isNaN(time) && time >= now;
    })
    .sort((a, b) => getPriorityRank(getSchedulePriority(a, data.jobs)) - getPriorityRank(getSchedulePriority(b, data.jobs)) || scheduleTime(a) - scheduleTime(b));

  const appliedCount = data.jobs.filter((job) => job.appliedDate || job.status !== "待投递").length;
  const activeCount = data.jobs.filter((job) => !["待投递", "Offer", ...FINISHED_STATUSES].includes(job.status)).length;
  const writtenCount = data.jobs.filter((job) => job.status === "笔试/测评").length;
  const interviewCount = data.jobs.filter((job) => INTERVIEW_STATUSES.includes(job.status)).length;
  const offerCount = data.jobs.filter((job) => job.status === "Offer").length;
  const finishedCount = data.jobs.filter((job) => FINISHED_STATUSES.includes(job.status)).length;
  const priorityACount = data.jobs.filter((job) => job.priority === "A").length;
  const thisWeekAssessmentCount = data.schedules.filter((item) => {
    const value = getScheduleTimeValue(item);
    if (!value || item.status === "已取消" || !["面试", "笔试", "测评"].includes(item.type)) return false;
    const time = new Date(value).getTime();
    return !Number.isNaN(time) && time >= weekRange.start && time < weekRange.end;
  }).length;

  function saveJob(job: Job) {
    updateData((current) => ({ ...current, jobs: [job, ...current.jobs] }));
  }

  function saveSchedule(item: ScheduleItem) {
    updateData((current) => ({ ...current, schedules: [item, ...current.schedules] }));
  }

  return (
    <>
      <PageHeader eyebrow="OVERVIEW" title="今天，推进哪一步？" description="只看接下来真正要发生的事，以及整个秋招进程的轻量信号。" />

      <section>
        <div className="mb-3 flex items-end justify-between gap-4"><div><h2 className="font-semibold">待办与日程</h2><p className="mt-1 text-sm text-slate-500">按优先级和时间排列，仅展示尚未发生的事项</p></div><Link className="btn-ghost shrink-0" to="/schedules">查看全部<ArrowRight size={15} /></Link></div>
        {upcoming.length === 0 ? (
          <EmptyState title="眼前没有待办" description="已完成、已取消、已过期和未设置时间的事项都不会出现在这里。" action={<button className="btn-primary" onClick={() => setScheduleOpen(true)}><Plus size={16} />新建有时间的事项</button>} />
        ) : (
          <div className="space-y-3">
            {upcoming.map((item) => <UpcomingCard key={item.id} item={item} jobs={data.jobs} />)}
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="mb-3"><h2 className="font-semibold">总览仪表盘</h2><p className="mt-1 text-sm text-slate-500">一眼看清当前漏斗，不展开岗位细节</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric icon={<Send size={18} />} label="累计投递岗位" value={appliedCount} hint="已离开待投递" />
          <Metric icon={<CircleDashed size={18} />} label="进行中岗位" value={activeCount} hint="仍在推进" tone="blue" />
          <Metric icon={<CheckCircle2 size={18} />} label="笔试 / 测评" value={writtenCount} hint="当前岗位阶段" tone="violet" />
          <Metric icon={<CalendarClock size={18} />} label="面试中岗位" value={interviewCount} hint="含 OC" tone="amber" />
          <Metric icon={<Trophy size={18} />} label="Offer" value={offerCount} hint="已获得" tone="green" />
          <Metric icon={<XCircle size={18} />} label="已结束岗位" value={finishedCount} hint="已挂或放弃" tone="rose" />
          <Metric icon={<Star size={18} />} label="A 优先级岗位" value={priorityACount} hint="核心目标" tone="amber" />
          <Metric icon={<BriefcaseBusiness size={18} />} label="本周面试 / 笔试" value={thisWeekAssessmentCount} hint="含测评事项" tone="blue" />
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3"><h2 className="font-semibold">快捷入口</h2><p className="mt-1 text-sm text-slate-500">把常用动作放在手边</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickAction icon={<Plus size={18} />} title="新建岗位" description="记录一个新机会" onClick={() => setJobOpen(true)} />
          <QuickAction icon={<BriefcaseBusiness size={18} />} title="岗位管理" description="查看全部投递进度" to="/jobs" />
          <QuickAction icon={<CalendarClock size={18} />} title="新建事项" description="安排面试或准备任务" onClick={() => setScheduleOpen(true)} />
          <QuickAction icon={<Database size={18} />} title="数据导入导出" description="备份或恢复本地数据" to="/settings" />
        </div>
      </section>

      <JobFormModal open={jobOpen} onClose={() => setJobOpen(false)} onSave={saveJob} />
      <ScheduleFormModal open={scheduleOpen} jobs={data.jobs} onClose={() => setScheduleOpen(false)} onSave={saveSchedule} />
    </>
  );
}

function UpcomingCard({ item, jobs }: { item: ScheduleItem; jobs: Job[] }) {
  const priority = getSchedulePriority(item, jobs);
  const relatedJobs = jobs.filter((job) => item.jobIds?.includes(job.id));
  const company = item.company || [...new Set(relatedJobs.map((job) => job.company))].join("、");
  return (
    <article className="card p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><CalendarClock size={18} /></div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{item.type}</span><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700">{item.status}</span><PriorityBadge priority={priority} />{!priority && <span className="text-[11px] text-slate-400">无优先级</span>}</div>
            <h3 className="mt-2 text-sm font-semibold sm:text-base">{item.title}</h3>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">{company && <span>{company}</span>}{relatedJobs.map((job) => <Link key={job.id} to={`/jobs/${job.id}`} className="rounded-md bg-brand-50 px-2 py-1 text-brand-700 hover:underline">{job.position}</Link>)}</div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-t border-line pt-3 text-xs text-slate-500 sm:max-w-[42%] sm:justify-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <span className="font-medium text-slate-700">{getScheduleDisplayTime(item)}</span>
          {item.locationOrUrl && (/^https?:\/\//.test(item.locationOrUrl) ? <a href={item.locationOrUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-600 hover:underline"><ExternalLink size={12} />打开链接</a> : <span className="inline-flex items-center gap-1"><MapPin size={12} />{item.locationOrUrl}</span>)}
        </div>
      </div>
    </article>
  );
}

type MetricTone = "slate" | "blue" | "amber" | "green" | "rose" | "violet";

function Metric({ icon, label, value, hint, tone = "slate" }: { icon: ReactNode; label: string; value: number; hint: string; tone?: MetricTone }) {
  const styles: Record<MetricTone, string> = { slate: "bg-slate-100 text-slate-600", blue: "bg-blue-50 text-blue-600", amber: "bg-amber-50 text-amber-600", green: "bg-emerald-50 text-emerald-600", rose: "bg-rose-50 text-rose-600", violet: "bg-violet-50 text-violet-600" };
  return <div className="card p-4 sm:p-5"><div className={`mb-4 grid h-9 w-9 place-items-center rounded-xl ${styles[tone]}`}>{icon}</div><p className="text-2xl font-semibold tracking-tight">{value}</p><p className="mt-2 text-sm font-medium text-slate-700">{label}</p><p className="mt-1 text-xs text-slate-400">{hint}</p></div>;
}

function QuickAction({ icon, title, description, to, onClick }: { icon: ReactNode; title: string; description: string; to?: string; onClick?: () => void }) {
  const content = <><div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700">{icon}</div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-700">{title}</p><p className="mt-1 text-xs text-slate-500">{description}</p></div><ArrowRight size={15} className="text-slate-300" /></>;
  const className = "card flex w-full items-center gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:border-slate-300";
  return to ? <Link to={to} className={className}>{content}</Link> : <button className={className} onClick={onClick}>{content}</button>;
}

function scheduleTime(item: ScheduleItem) {
  const value = getScheduleTimeValue(item);
  if (!value) return Number.MAX_SAFE_INTEGER;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
}

function getCurrentWeekRange() {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const day = start.getDay();
  start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { start: start.getTime(), end: end.getTime() };
}
