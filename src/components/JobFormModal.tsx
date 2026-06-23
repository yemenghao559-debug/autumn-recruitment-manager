import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { createEmptyPrep, createId, getNowISOString, updateJobStatus } from "../lib/storage";
import { JOB_STATUSES, type Job, type JobStatus, type Priority, type ResumeItem } from "../types";
import { Modal } from "./ui";

export function JobFormModal({ open, job, resumes = [], selectedResumeIds = [], onClose, onSave }: { open: boolean; job?: Job | null; resumes?: ResumeItem[]; selectedResumeIds?: string[]; onClose: () => void; onSave: (job: Job, relatedResumeIds: string[]) => void }) {
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  const [status, setStatus] = useState<JobStatus>("待投递");
  const [priority, setPriority] = useState<Priority>("");
  const [applicationUrl, setApplicationUrl] = useState("");
  const [appliedDate, setAppliedDate] = useState("");
  const [priorityNote, setPriorityNote] = useState("");
  const [notes, setNotes] = useState("");
  const [jdText, setJdText] = useState("");
  const [jdUrl, setJdUrl] = useState("");
  const [jdSummary, setJdSummary] = useState("");
  const [jdPlaceholder, setJdPlaceholder] = useState("");
  const [jdImages, setJdImages] = useState<string[]>([]);
  const [relatedResumeIds, setRelatedResumeIds] = useState<string[]>([]);
  const [formError, setFormError] = useState("");
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    if (!open) return;
    setCompany(job?.company ?? "");
    setPosition(job?.position ?? "");
    setStatus(job?.status ?? "待投递");
    setPriority(job?.priority ?? "");
    setApplicationUrl(job?.applicationUrl ?? "");
    setAppliedDate(job?.appliedDate ?? "");
    setPriorityNote(job?.priorityNote ?? "");
    setNotes(job?.notes ?? "");
    setJdText(job?.jd.text ?? "");
    setJdUrl(job?.jd.url ?? "");
    setJdSummary(job?.jd.summary ?? "");
    setJdPlaceholder(job?.jd.placeholder ?? "");
    setJdImages(job?.jd.images ?? []);
    setRelatedResumeIds(selectedResumeIds);
    setFormError("");
    setImageError("");
  }, [open, job]);

  async function handleImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (jdImages.length + files.length > 4) {
      setImageError("最多保存 4 张 JD 图片。");
      return;
    }
    if (files.some((file) => file.size > 1_500_000)) {
      setImageError("单张图片请控制在 1.5 MB 内，避免超出浏览器本地存储空间。");
      return;
    }
    setImageError("");
    const imageData = await Promise.all(files.map(readFileAsDataURL));
    setJdImages((current) => [...current, ...imageData]);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const hasJD = jdText.trim() || jdUrl.trim() || jdSummary.trim() || jdPlaceholder.trim() || jdImages.length > 0;
    if (!hasJD) {
      setFormError("请至少填写一种 JD 信息，或使用“暂无 JD，后续补充”占位。");
      return;
    }

    const now = getNowISOString();
    const jd = {
      text: jdText.trim() || undefined,
      url: jdUrl.trim() || undefined,
      summary: jdSummary.trim() || undefined,
      images: jdImages.length ? jdImages : undefined,
      placeholder: jdPlaceholder.trim() || undefined,
    };

    if (job) {
      const edited: Job = {
        ...job,
        company: company.trim(),
        position: position.trim(),
        status: job.status,
        applicationUrl: applicationUrl.trim(),
        jd,
        appliedDate: appliedDate || undefined,
        priority,
        priorityNote: priorityNote.trim() || undefined,
        notes: notes.trim() || undefined,
        updatedAt: now,
      };
      onSave(updateJobStatus(edited, status, now), relatedResumeIds);
    } else {
      onSave({
        id: createId("job"),
        company: company.trim(),
        position: position.trim(),
        status,
        applicationUrl: applicationUrl.trim(),
        jd,
        appliedDate: appliedDate || undefined,
        priority,
        priorityNote: priorityNote.trim() || undefined,
        notes: notes.trim() || undefined,
        lastStatusUpdatedAt: now,
        prep: createEmptyPrep(),
        timeline: [],
        createdAt: now,
        updatedAt: now,
      }, relatedResumeIds);
    }
    onClose();
  }

  return (
    <Modal open={open} title={job ? "编辑岗位" : "新建岗位"} description="完整信息集中在这里维护，详情页只保留摘要和入口。" onClose={onClose} width="max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <section>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">基本信息</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="label">公司名称 *</span><input className="input" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="例如：字节跳动" required autoFocus /></label>
            <label><span className="label">岗位名称 *</span><input className="input" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="例如：产品经理" required /></label>
            <label><span className="label">当前状态 *</span><select className="input" value={status} onChange={(e) => setStatus(e.target.value as JobStatus)} required>{JOB_STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label><span className="label">优先级</span><select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}><option value="">暂不设置</option><option value="A">A · 核心目标</option><option value="B">B · 重点关注</option><option value="C">C · 常规机会</option></select></label>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label><span className="label">岗位 / 投递链接 *</span><input className="input" type="url" value={applicationUrl} onChange={(e) => setApplicationUrl(e.target.value)} placeholder="https://..." required /></label>
            <label><span className="label">投递日期</span><input className="input" type="date" value={appliedDate} onInput={(e) => setAppliedDate(e.currentTarget.value)} /></label>
          </div>
        </section>

        <section className="rounded-2xl bg-slate-50 p-4 sm:p-5">
          <div className="mb-4"><h3 className="text-sm font-semibold text-slate-800">JD 信息 *</h3><p className="mt-1 text-xs text-slate-500">原文、链接、摘要、图片或占位备注，至少填写一种。</p></div>
          <div className="space-y-4">
            <label><span className="label">JD 原文</span><textarea className="input min-h-28 resize-y" value={jdText} onChange={(e) => setJdText(e.target.value)} placeholder="粘贴岗位职责与任职要求……" /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label><span className="label">JD 链接</span><input className="input" type="url" value={jdUrl} onChange={(e) => setJdUrl(e.target.value)} placeholder="https://..." /></label>
              <label><span className="label">JD 摘要</span><input className="input" value={jdSummary} onChange={(e) => setJdSummary(e.target.value)} placeholder="用一句话概括核心要求" /></label>
            </div>
            <label><span className="label">临时备注 / 占位</span><div className="flex flex-col gap-2 sm:flex-row"><input className="input" value={jdPlaceholder} onChange={(e) => setJdPlaceholder(e.target.value)} placeholder="例如：内推群里的岗位，稍后补 JD" /><button type="button" className="btn-secondary shrink-0" onClick={() => setJdPlaceholder("暂无 JD，后续补充")}>暂无 JD，后续补充</button></div></label>
            <div>
              <span className="label">JD 图片</span>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-brand-500 hover:text-brand-700"><ImagePlus size={17} />添加图片<input className="hidden" type="file" accept="image/*" multiple onChange={handleImages} /></label>
              {imageError && <p className="mt-2 text-xs text-rose-600">{imageError}</p>}
              {jdImages.length > 0 && <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{jdImages.map((image, index) => <div key={`${image.slice(0, 24)}-${index}`} className="group relative overflow-hidden rounded-xl border border-line bg-white"><img src={image} alt={`JD 图片 ${index + 1}`} className="h-24 w-full object-cover" /><button type="button" className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-lg bg-white/90 text-slate-500 shadow hover:text-rose-600" onClick={() => setJdImages((current) => current.filter((_, valueIndex) => valueIndex !== index))} aria-label={`删除 JD 图片 ${index + 1}`}><Trash2 size={14} /></button></div>)}</div>}
            </div>
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">补充信息</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="label">优先级备注</span><textarea className="input min-h-24 resize-y" value={priorityNote} onChange={(e) => setPriorityNote(e.target.value)} placeholder="为什么值得重点投入？" /></label>
            <label><span className="label">备注</span><textarea className="input min-h-24 resize-y" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="内推人、团队信息、待确认问题……" /></label>
          </div>
        </section>

        <section>
          <h3 className="mb-1 text-sm font-semibold text-slate-800">关联简历</h3>
          <p className="mb-3 text-xs text-slate-500">可选择一个或多个简历版本；之后也能在岗位详情或简历管理中调整。</p>
          {resumes.length === 0 ? <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">暂无简历版本，可先保存岗位，之后前往简历管理创建。</p> : <div className="grid gap-2 sm:grid-cols-2">{resumes.map((resume) => <label key={resume.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line px-3.5 py-3 transition hover:border-brand-300 hover:bg-brand-50/30"><input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" checked={relatedResumeIds.includes(resume.id)} onChange={(event) => setRelatedResumeIds((current) => event.target.checked ? [...current, resume.id] : current.filter((id) => id !== resume.id))} /><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-700">{resume.name}</span><span className="mt-0.5 block text-xs text-slate-400">{resume.direction || "未设置类型"}</span></span></label>)}</div>}
        </section>

        {formError && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{formError}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary" type="submit">保存岗位</button></div>
      </form>
    </Modal>
  );
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
