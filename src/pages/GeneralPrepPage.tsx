import { BookOpenCheck, FileText, MessageSquareText, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ConfirmModal, EmptyState, Modal, PageHeader } from "../components/ui";
import { useAppData } from "../context/AppDataContext";
import { createId, getNowISOString } from "../lib/storage";
import type { GeneralPrepItem } from "../types";

export const GENERAL_PREP_CATEGORIES = ["通用自我介绍", "项目经历讲法", "行为面试题", "宝洁八大问", "专业问题", "策略运营方向准备", "商业分析方向准备", "数据分析方向准备", "SQL / Python / 业务分析题", "反问问题库", "其他通用问题"];

export function GeneralPrepPage() {
  const { data, updateData } = useAppData();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("全部分类");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<GeneralPrepItem | null>(null);
  const [deleting, setDeleting] = useState<GeneralPrepItem | null>(null);
  const items = useMemo(() => data.generalPrep.filter((item) => {
    const keyword = query.trim().toLowerCase();
    const searchable = `${item.title} ${(item.tags ?? []).join(" ")}`.toLowerCase();
    return (!keyword || searchable.includes(keyword)) && (category === "全部分类" || item.category === category);
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [category, data.generalPrep, query]);

  function saveItem(item: GeneralPrepItem) {
    updateData((current) => {
      const exists = current.generalPrep.some((value) => value.id === item.id);
      return { ...current, generalPrep: exists ? current.generalPrep.map((value) => value.id === item.id ? item : value) : [item, ...current.generalPrep] };
    });
  }

  function deleteItem() {
    if (!deleting) return;
    updateData((current) => ({ ...current, generalPrep: current.generalPrep.filter((item) => item.id !== deleting.id) }));
    setDeleting(null);
  }

  return <>
    <PageHeader eyebrow="GENERAL PREP" title="通用准备" description="沉淀可以直接复用的成品回答、表达框架和求职准备内容。" actions={<button className="btn-primary" onClick={() => { setEditing(null); setEditorOpen(true); }}><Plus size={17} />新建通用准备</button>} />
    {data.generalPrep.length > 0 && <div className="mb-5 flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-10" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索标题或标签" aria-label="搜索通用准备" /></label><select className="input sm:w-56" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="筛选通用准备分类"><option>全部分类</option>{GENERAL_PREP_CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select></div>}
    {data.generalPrep.length === 0 ? <EmptyState icon={<BookOpenCheck size={22} />} title="还没有通用准备" description="从一份成熟的自我介绍、项目讲法或行为面试回答开始。" action={<button className="btn-primary" onClick={() => setEditorOpen(true)}>新建第一条内容</button>} /> : items.length === 0 ? <EmptyState title="没有匹配内容" description="换个关键词或分类试试。" action={<button className="btn-secondary" onClick={() => { setQuery(""); setCategory("全部分类"); }}>清除筛选</button>} /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((item) => <GeneralPrepCard key={item.id} item={item} onEdit={() => { setEditing(item); setEditorOpen(true); }} onDelete={() => setDeleting(item)} />)}</div>}
    <GeneralPrepFormModal open={editorOpen} item={editing} onClose={() => setEditorOpen(false)} onSave={saveItem} />
    <ConfirmModal open={!!deleting} title="删除通用准备？" description={`“${deleting?.title ?? ""}”将被永久删除。`} onClose={() => setDeleting(null)} onConfirm={deleteItem} />
  </>;
}

function GeneralPrepCard({ item, onEdit, onDelete }: { item: GeneralPrepItem; onEdit: () => void; onDelete: () => void }) {
  const summary = item.content || item.answer || item.question || "暂无内容";
  const isQA = !!(item.question || item.answer);
  return <article className="card group flex min-h-56 flex-col p-5"><div className="flex items-start justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">{item.category}</span><span className="inline-flex items-center gap-1 text-[11px] text-slate-400">{isQA ? <MessageSquareText size={12} /> : <FileText size={12} />}{isQA ? "问答" : "文档"}</span></div><div className="flex opacity-100 sm:opacity-0 sm:group-hover:opacity-100"><button className="btn-ghost !p-2" onClick={onEdit} aria-label={`编辑通用准备 ${item.title}`}><Pencil size={15} /></button><button className="btn-ghost !p-2 hover:!text-rose-600" onClick={onDelete} aria-label={`删除通用准备 ${item.title}`}><Trash2 size={15} /></button></div></div><h2 className="mt-4 text-base font-semibold leading-6">{item.title}</h2><p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{summary}</p>{item.tags && item.tags.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{item.tags.map((tag) => <span key={tag} className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] text-slate-500">#{tag}</span>)}</div>}<p className="mt-auto pt-5 text-[11px] text-slate-400">更新于 {formatDate(item.updatedAt)}</p></article>;
}

function GeneralPrepFormModal({ open, item, onClose, onSave }: { open: boolean; item: GeneralPrepItem | null; onClose: () => void; onSave: (item: GeneralPrepItem) => void }) {
  const [title, setTitle] = useState(""); const [category, setCategory] = useState(GENERAL_PREP_CATEGORIES[0]); const [mode, setMode] = useState<"qa" | "document">("qa"); const [question, setQuestion] = useState(""); const [answer, setAnswer] = useState(""); const [content, setContent] = useState(""); const [tags, setTags] = useState("");
  useEffect(() => { if (!open) return; setTitle(item?.title ?? ""); setCategory(item?.category ?? GENERAL_PREP_CATEGORIES[0]); setMode(item?.content && !item.question && !item.answer ? "document" : "qa"); setQuestion(item?.question ?? ""); setAnswer(item?.answer ?? ""); setContent(item?.content ?? ""); setTags(item?.tags?.join(", ") ?? ""); }, [item, open]);
  function submit(event: FormEvent) { event.preventDefault(); const now = getNowISOString(); onSave({ id: item?.id ?? createId("general"), title: title.trim(), category, question: mode === "qa" ? question.trim() || undefined : undefined, answer: mode === "qa" ? answer.trim() || undefined : undefined, content: mode === "document" ? content.trim() : undefined, tags: tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean), source: item?.source ?? "manual", sourceRef: item?.sourceRef, createdAt: item?.createdAt ?? now, updatedAt: now }); onClose(); }
  return <Modal open={open} title={item ? "编辑通用准备" : "新建通用准备"} description="这里保存可直接复用的成品内容，而不是零散素材。" onClose={onClose} width="max-w-2xl"><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label><span className="label">标题 *</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus /></label><label><span className="label">分类 *</span><select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>{GENERAL_PREP_CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select></label></div><fieldset><legend className="label">内容形式</legend><div className="grid grid-cols-2 gap-2"><button type="button" className={`rounded-xl border px-4 py-3 text-sm font-medium ${mode === "qa" ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line text-slate-500"}`} onClick={() => setMode("qa")}>问答式</button><button type="button" className={`rounded-xl border px-4 py-3 text-sm font-medium ${mode === "document" ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line text-slate-500"}`} onClick={() => setMode("document")}>自由文档</button></div></fieldset>{mode === "qa" ? <><label><span className="label">问题 *</span><textarea className="input min-h-20" value={question} onChange={(e) => setQuestion(e.target.value)} required /></label><label><span className="label">回答 *</span><textarea className="input min-h-48 resize-y" value={answer} onChange={(e) => setAnswer(e.target.value)} required /></label></> : <label><span className="label">正文 *</span><textarea className="input min-h-64 resize-y" value={content} onChange={(e) => setContent(e.target.value)} required /></label>}<label><span className="label">标签</span><input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="多个标签用逗号分隔" /></label><div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary">保存内容</button></div></form></Modal>;
}

function formatDate(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date); }
