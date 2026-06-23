import { useEffect, useState, type FormEvent } from "react";
import { createId, getNowISOString } from "../lib/storage";
import { SCHEDULE_TYPES, type Job, type Priority, type ScheduleItem, type ScheduleType } from "../types";
import { Modal } from "./ui";

export function ScheduleFormModal({ open, item, jobs, initialJobIds, initialCompany = "", onClose, onSave }: { open: boolean; item?: ScheduleItem | null; jobs: Job[]; initialJobIds?: string[]; initialCompany?: string; onClose: () => void; onSave: (item: ScheduleItem) => void }) {
  const [type, setType] = useState<ScheduleType>("面试");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobIds, setJobIds] = useState<string[]>([]);
  const [priority, setPriority] = useState<Priority>("");
  const [startTime, setStartTime] = useState("");
  const [deadline, setDeadline] = useState("");
  const [locationOrUrl, setLocationOrUrl] = useState("");
  const [status, setStatus] = useState<ScheduleItem["status"]>("未完成");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    setType(item?.type ?? "面试"); setTitle(item?.title ?? ""); setCompany(item?.company ?? initialCompany);
    setJobIds(item?.jobIds ?? initialJobIds ?? []); setPriority(item?.priority ?? ""); setStartTime(item?.startTime ?? "");
    setDeadline(item?.deadline ?? ""); setLocationOrUrl(item?.locationOrUrl ?? ""); setStatus(item?.status ?? "未完成"); setNote(item?.note ?? "");
  }, [initialCompany, initialJobIds, open, item]);

  function handleJobToggle(id: string) {
    const isSelected = jobIds.includes(id);
    const nextIds = isSelected ? jobIds.filter((value) => value !== id) : [...jobIds, id];
    setJobIds(nextIds);
    if (!isSelected && !company.trim()) {
      setCompany(jobs.find((job) => job.id === id)?.company ?? "");
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const now = getNowISOString();
    onSave({
      ...(item ?? { id: createId("schedule"), status: "未完成" as const, createdAt: now }),
      type, title: title.trim(), company: company.trim() || undefined, jobIds,
      priority, startTime: startTime || undefined, deadline: deadline || undefined,
      displayTime: startTime || deadline || undefined,
      locationOrUrl: locationOrUrl.trim() || undefined, status, note: note.trim() || undefined, updatedAt: now,
    });
    onClose();
  }

  return (
    <Modal open={open} title={item ? "编辑事项" : "新增事项"} description="面试、笔试和准备任务，都可以放在这里。" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
          <label><span className="label">类型</span><select className="input" value={type} onChange={(e) => setType(e.target.value as ScheduleType)}>{SCHEDULE_TYPES.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label><span className="label">标题 *</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：产品一面" required autoFocus /></label>
        </div>
        <label><span className="label">关联公司</span><input className="input" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="可只填写公司，不关联岗位" /></label>
        <fieldset>
          <legend className="label">关联岗位 <span className="font-normal text-slate-400">· 可多选</span></legend>
          {jobs.length === 0 ? (
            <div className="rounded-xl bg-slate-50 px-4 py-4 text-sm text-slate-500">暂无可关联岗位，也可以只填写公司。</div>
          ) : (
            <div className="grid max-h-40 gap-2 overflow-y-auto rounded-xl border border-line p-2 sm:grid-cols-2">
              {jobs.map((job) => {
                const checked = jobIds.includes(job.id);
                return <label key={job.id} className={`flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 transition ${checked ? "bg-brand-50" : "hover:bg-slate-50"}`}><input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={checked} onChange={() => handleJobToggle(job.id)} /><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-700">{job.company}</span><span className="block truncate text-xs text-slate-500">{job.position}</span></span></label>;
              })}
            </div>
          )}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="label">开始时间</span><input className="input" type="datetime-local" value={startTime} onInput={(e) => setStartTime(e.currentTarget.value)} /></label>
          <label><span className="label">截止时间</span><input className="input" type="datetime-local" value={deadline} onInput={(e) => setDeadline(e.currentTarget.value)} /></label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="label">优先级</span><select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}><option value="">自动 / 无</option><option value="A">A</option><option value="B">B</option><option value="C">C</option></select></label>
          <label><span className="label">状态</span><select className="input" value={status} onChange={(e) => setStatus(e.target.value as ScheduleItem["status"])}><option value="未完成">未完成</option><option value="已完成">已完成</option><option value="已取消">已取消</option></select></label>
        </div>
        <div>
          <label><span className="label">地点或链接</span><input className="input" value={locationOrUrl} onChange={(e) => setLocationOrUrl(e.target.value)} placeholder="会议链接 / 线下地点" /></label>
        </div>
        <label><span className="label">备注</span><textarea className="input min-h-24 resize-y" value={note} onChange={(e) => setNote(e.target.value)} placeholder="需要携带的材料、面试官信息……" /></label>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary">保存事项</button></div>
      </form>
    </Modal>
  );
}
