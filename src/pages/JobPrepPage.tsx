import { ArrowLeft, BookOpen, CheckCircle2, CircleDotDashed, Eye, FileText, Folder, FolderPlus, Library, Link2, Pencil, Plus, Save, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ConfirmModal, EmptyState, Modal, PriorityBadge, StatusBadge } from "../components/ui";
import { useAppData } from "../context/AppDataContext";
import { createId, getNowISOString } from "../lib/storage";
import type { GeneralPrepItem, Job, MaterialItem, PrepModule, PrepQA, ResumeItem } from "../types";
import { GENERAL_PREP_CATEGORIES } from "./GeneralPrepPage";
import { MATERIAL_CATEGORIES } from "./MaterialsPage";

const moduleInfo: Record<PrepModule, { label: string; description: string }> = {
  generalQuestions: { label: "通用问题准备", description: "自我介绍、求职动机、优势与职业选择" },
  projectPrep: { label: "项目准备", description: "按项目组织问题，把经历拆到经得住连续追问" },
  businessCases: { label: "行业 / 业务 Case 问题", description: "行业判断、业务分析与方案类问题" },
  reverseQuestions: { label: "反问面试官", description: "理解团队与岗位，也展现自己的判断" },
};

const exampleProjects = ["美团履约策略项目", "京东基金定投复盘项目", "西湖心辰用户分层项目", "凡岛仓网分配模型项目", "审计实习项目", "其他项目"];
type ReferenceType = "generalPrep" | "material" | "resume";

type ReferenceCopyPayload = {
  module: PrepModule;
  projectName?: string;
  question: string;
  answer: string;
  tags?: string[];
  source: "general_prep" | "material" | "resume";
  sourceRef: NonNullable<PrepQA["sourceRef"]>;
};

type GeneralDepositPayload = Pick<GeneralPrepItem, "title" | "category" | "question" | "answer" | "tags">;
type MaterialDepositPayload = Pick<MaterialItem, "title" | "category" | "content" | "tags">;

export function JobPrepPage() {
  const { jobId } = useParams();
  const { data, updateData } = useAppData();
  const job = data.jobs.find((item) => item.id === jobId);
  const relatedResumes = data.resumes.filter((resume) => resume.relatedJobIds?.includes(jobId ?? ""));
  const [activeModule, setActiveModule] = useState<PrepModule>("generalQuestions");
  const [activeProject, setActiveProject] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorProject, setEditorProject] = useState("");
  const [groupOpen, setGroupOpen] = useState(false);
  const [editing, setEditing] = useState<PrepQA | null>(null);
  const [deleting, setDeleting] = useState<PrepQA | null>(null);
  const [drawer, setDrawer] = useState<"jd" | "resume" | null>(null);
  const [activeResumeId, setActiveResumeId] = useState("");
  const [referenceType, setReferenceType] = useState<ReferenceType | null>(null);
  const [depositGeneral, setDepositGeneral] = useState<PrepQA | null>(null);
  const [depositMaterial, setDepositMaterial] = useState<PrepQA | null>(null);

  useEffect(() => {
    if (drawer === "resume" && !relatedResumes.some((resume) => resume.id === activeResumeId)) {
      setActiveResumeId(relatedResumes[0]?.id ?? "");
    }
  }, [activeResumeId, drawer, relatedResumes]);

  if (!job) return <div className="card flex min-h-[65vh] flex-col items-center justify-center p-8 text-center"><h1 className="text-xl font-semibold">岗位不存在</h1><Link className="btn-primary mt-5" to="/jobs">返回岗位管理</Link></div>;
  const currentJob = job;

  const all = [...currentJob.prep.generalQuestions, ...currentJob.prep.projectPrep, ...currentJob.prep.businessCases, ...currentJob.prep.reverseQuestions];
  const done = all.filter((item) => item.status === "done").length;
  const progress = all.length ? Math.round(done / all.length * 100) : 0;
  const projectGroups = [...new Set([...(currentJob.prepProjectGroups ?? []), ...currentJob.prep.projectPrep.map((item) => item.projectName).filter((value): value is string => !!value)])];
  const selectedProject = activeProject && projectGroups.includes(activeProject) ? activeProject : projectGroups[0] ?? "";

  function updateJob(next: Job) {
    updateData((current) => ({ ...current, jobs: current.jobs.map((item) => item.id === next.id ? next : item) }));
  }

  function saveQA(qa: PrepQA) {
    const nextPrep = {
      generalQuestions: currentJob.prep.generalQuestions.filter((item) => item.id !== qa.id),
      projectPrep: currentJob.prep.projectPrep.filter((item) => item.id !== qa.id),
      businessCases: currentJob.prep.businessCases.filter((item) => item.id !== qa.id),
      reverseQuestions: currentJob.prep.reverseQuestions.filter((item) => item.id !== qa.id),
    };
    nextPrep[qa.module] = [qa, ...nextPrep[qa.module]];
    const groups = qa.module === "projectPrep" && qa.projectName ? [...new Set([...(currentJob.prepProjectGroups ?? []), qa.projectName])] : currentJob.prepProjectGroups;
    updateJob({ ...currentJob, prep: nextPrep, prepProjectGroups: groups, updatedAt: getNowISOString() });
    setActiveModule(qa.module);
    if (qa.projectName) setActiveProject(qa.projectName);
  }

  function copyReference(payload: ReferenceCopyPayload) {
    const now = getNowISOString();
    saveQA({
      id: createId("prep"),
      module: payload.module,
      projectName: payload.module === "projectPrep" ? payload.projectName : undefined,
      question: payload.question,
      answer: payload.answer,
      tags: payload.tags ?? [],
      status: "draft",
      source: payload.source,
      sourceRef: payload.sourceRef,
      createdAt: now,
      updatedAt: now,
    });
    setReferenceType(null);
  }

  function addProjectGroup(name: string) {
    const groups = [...new Set([...(currentJob.prepProjectGroups ?? []), name])];
    updateJob({ ...currentJob, prepProjectGroups: groups, updatedAt: getNowISOString() });
    setActiveModule("projectPrep");
    setActiveProject(name);
  }

  function deleteQA() {
    if (!deleting) return;
    updateJob({ ...currentJob, prep: { ...currentJob.prep, [deleting.module]: currentJob.prep[deleting.module].filter((item) => item.id !== deleting.id) }, updatedAt: getNowISOString() });
    setDeleting(null);
  }

  function openNewQA(projectName = "") {
    if (activeModule === "projectPrep" && !projectName && !selectedProject) {
      setGroupOpen(true);
      return;
    }
    setEditing(null);
    setEditorProject(projectName || selectedProject);
    setEditorOpen(true);
  }

  function saveToGeneralPrep(payload: GeneralDepositPayload) {
    if (!depositGeneral) return;
    const source = depositGeneral;
    const now = getNowISOString();
    const created: GeneralPrepItem = {
      id: createId("general"),
      ...payload,
      source: "job_prep",
      sourceRef: { type: "prepQA", id: source.id },
      createdAt: now,
      updatedAt: now,
    };
    updateData((current) => ({
      ...current,
      generalPrep: [created, ...current.generalPrep],
      jobs: current.jobs.map((value) => value.id === currentJob.id ? markPrepQA(value, source.id, { isSavedToGeneralPrep: true }, now) : value),
    }));
    setDepositGeneral(null);
  }

  function saveToMaterialLibrary(payload: MaterialDepositPayload) {
    if (!depositMaterial) return;
    const source = depositMaterial;
    const now = getNowISOString();
    const created: MaterialItem = {
      id: createId("material"),
      ...payload,
      relatedCompany: currentJob.company,
      relatedProject: source.projectName,
      source: "job_prep",
      sourceRef: { type: "prepQA", id: source.id },
      createdAt: now,
      updatedAt: now,
    };
    updateData((current) => ({
      ...current,
      materials: [created, ...current.materials],
      jobs: current.jobs.map((value) => value.id === currentJob.id ? markPrepQA(value, source.id, { isSavedToMaterialLibrary: true }, now) : value),
    }));
    setDepositMaterial(null);
  }

  const cardActions = {
    onEdit: (item: PrepQA) => { setEditing(item); setEditorProject(item.projectName ?? ""); setEditorOpen(true); },
    onDelete: setDeleting,
    onSaveGeneral: setDepositGeneral,
    onSaveMaterial: setDepositMaterial,
  };

  return (
    <>
      <Link className="mb-5 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-ink" to={`/jobs/${currentJob.id}`}><ArrowLeft size={16} />返回岗位详情</Link>
      <div className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div><div className="mb-3 flex flex-wrap items-center gap-2"><StatusBadge status={currentJob.status} /><PriorityBadge priority={currentJob.priority} /></div><p className="eyebrow mb-2">JOB PREPARATION</p><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{currentJob.company}</h1><p className="mt-2 text-sm text-slate-500">{currentJob.position} · 仅针对这个岗位的面试准备</p></div>
        <div className="flex flex-wrap gap-2">{activeModule === "projectPrep" && <button className="btn-secondary" onClick={() => setGroupOpen(true)}><FolderPlus size={16} />新增项目分组</button>}<button className="btn-primary" onClick={() => openNewQA()}><Plus size={17} />新增问答</button></div>
      </div>

      <section className="card mb-6 p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div><h2 className="text-sm font-semibold text-slate-800">资料与引用</h2><p className="mt-1 text-xs leading-5 text-slate-500">查看岗位上下文，或复制一份基础资料到当前岗位后独立修改。</p></div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-secondary" onClick={() => setDrawer("jd")}><Eye size={15} />查看 JD</button>
            <button className="btn-secondary" onClick={() => setDrawer("resume")}><FileText size={15} />关联简历{relatedResumes.length ? ` · ${relatedResumes.length}` : ""}</button>
            <button className="btn-ghost" onClick={() => setReferenceType("generalPrep")}><BookOpen size={15} />引用通用准备</button>
            <button className="btn-ghost" onClick={() => setReferenceType("material")}><Library size={15} />引用素材</button>
            <button className="btn-ghost" onClick={() => setReferenceType("resume")}><Link2 size={15} />引用简历内容</button>
          </div>
        </div>
      </section>

      <section className="card mb-6 p-5 sm:p-6">
        <div className="flex items-end justify-between"><div><p className="text-sm font-medium text-slate-700">岗位专项准备完成度</p><p className="mt-1 text-xs text-slate-500">{done} 项完成 · 共 {all.length} 项</p></div><p className="text-2xl font-semibold text-brand-700">{progress}%</p></div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} /></div>
      </section>

      <div className="mb-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {(Object.keys(moduleInfo) as PrepModule[]).map((key) => {
          const info = moduleInfo[key]; const count = currentJob.prep[key].length;
          return <button key={key} onClick={() => setActiveModule(key)} className={`rounded-2xl border p-4 text-left transition ${activeModule === key ? "border-brand-500 bg-brand-50" : "border-line bg-white hover:border-slate-300"}`}><div className="flex items-start justify-between gap-2"><p className={`text-sm font-semibold leading-5 ${activeModule === key ? "text-brand-700" : "text-slate-700"}`}>{info.label}</p><span className="text-xs text-slate-400">{count}</span></div><p className="mt-1.5 hidden text-xs leading-5 text-slate-500 sm:block">{info.description}</p></button>;
        })}
      </div>

      {activeModule === "projectPrep" ? (
        <ProjectWorkspace groups={projectGroups} items={currentJob.prep.projectPrep} activeProject={selectedProject} onSelect={setActiveProject} onAddGroup={() => setGroupOpen(true)} onAddQA={(project) => openNewQA(project)} {...cardActions} />
      ) : (
        <QAWorkspace module={activeModule} items={currentJob.prep[activeModule]} onAdd={() => openNewQA()} {...cardActions} />
      )}

      <PrepEditorModal open={editorOpen} item={editing} module={activeModule} projectGroups={projectGroups} initialProjectName={editorProject} onClose={() => setEditorOpen(false)} onSave={saveQA} />
      <ProjectGroupModal open={groupOpen} onClose={() => setGroupOpen(false)} onSave={addProjectGroup} />
      <ReferenceCopyModal open={referenceType !== null} type={referenceType ?? "generalPrep"} generalPrep={data.generalPrep} materials={data.materials} resumes={relatedResumes} defaultModule={activeModule} projectGroups={projectGroups} onClose={() => setReferenceType(null)} onSave={copyReference} />
      <GeneralDepositModal open={!!depositGeneral} item={depositGeneral} onClose={() => setDepositGeneral(null)} onSave={saveToGeneralPrep} />
      <MaterialDepositModal open={!!depositMaterial} item={depositMaterial} onClose={() => setDepositMaterial(null)} onSave={saveToMaterialLibrary} />
      <ConfirmModal open={!!deleting} title="删除问答？" description="这条问题和回答将从当前岗位的专项准备中删除。" onClose={() => setDeleting(null)} onConfirm={deleteQA} />
      <SideDrawer open={drawer === "jd"} title="JD 与岗位分析" onClose={() => setDrawer(null)}><JDPanel job={currentJob} /></SideDrawer>
      <SideDrawer open={drawer === "resume"} title="关联简历" onClose={() => setDrawer(null)}><ResumePanel resumes={relatedResumes} activeId={activeResumeId} onSelect={setActiveResumeId} /></SideDrawer>
    </>
  );
}

type CardActions = { onEdit: (item: PrepQA) => void; onDelete: (item: PrepQA) => void; onSaveGeneral: (item: PrepQA) => void; onSaveMaterial: (item: PrepQA) => void };

function QAWorkspace({ module, items, onAdd, ...actions }: { module: PrepModule; items: PrepQA[]; onAdd: () => void } & CardActions) {
  if (!items.length) return <EmptyState icon={<Sparkles size={22} />} title={`${moduleInfo[module].label}还没有问答`} description={moduleInfo[module].description} action={<button className="btn-primary" onClick={onAdd}>新增第一条问答</button>} />;
  return <div className="grid gap-4 lg:grid-cols-2">{items.map((item) => <PrepCard key={item.id} item={item} onEdit={() => actions.onEdit(item)} onDelete={() => actions.onDelete(item)} onSaveGeneral={() => actions.onSaveGeneral(item)} onSaveMaterial={() => actions.onSaveMaterial(item)} />)}</div>;
}

function ProjectWorkspace({ groups, items, activeProject, onSelect, onAddGroup, onAddQA, ...actions }: { groups: string[]; items: PrepQA[]; activeProject: string; onSelect: (name: string) => void; onAddGroup: () => void; onAddQA: (name: string) => void } & CardActions) {
  if (!groups.length) return <EmptyState icon={<FolderPlus size={22} />} title="先建立一个项目分组" description="项目准备按具体经历组织；创建分组后，再在项目下新增问题。" action={<button className="btn-primary" onClick={onAddGroup}>新增项目分组</button>} />;
  const projectItems = items.filter((item) => item.projectName === activeProject);
  return <div><div className="mb-4 flex gap-2 overflow-x-auto pb-1">{groups.map((group) => <button key={group} onClick={() => onSelect(group)} className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${activeProject === group ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-white text-slate-600 hover:border-slate-300"}`}><Folder size={15} />{group}<span className="text-xs opacity-60">{items.filter((item) => item.projectName === group).length}</span></button>)}</div><div className="mb-4 flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3"><div><p className="text-sm font-semibold">{activeProject}</p><p className="mt-1 text-xs text-slate-500">{projectItems.length} 条项目问答</p></div><button className="btn-primary" onClick={() => onAddQA(activeProject)}><Plus size={15} />在此项目新增问答</button></div>{projectItems.length ? <div className="grid gap-4 lg:grid-cols-2">{projectItems.map((item) => <PrepCard key={item.id} item={item} onEdit={() => actions.onEdit(item)} onDelete={() => actions.onDelete(item)} onSaveGeneral={() => actions.onSaveGeneral(item)} onSaveMaterial={() => actions.onSaveMaterial(item)} />)}</div> : <EmptyState title="这个项目还没有问题" description="从项目背景、个人贡献、关键决策或结果复盘开始整理。" action={<button className="btn-primary" onClick={() => onAddQA(activeProject)}>新增第一条项目问答</button>} />}</div>;
}

function PrepCard({ item, onEdit, onDelete, onSaveGeneral, onSaveMaterial }: { item: PrepQA; onEdit: () => void; onDelete: () => void; onSaveGeneral: () => void; onSaveMaterial: () => void }) {
  const status = item.status === "done" ? { label: "已完成", icon: <CheckCircle2 size={14} />, style: "bg-emerald-50 text-emerald-700" } : item.status === "needs_update" ? { label: "需优化", icon: <CircleDotDashed size={14} />, style: "bg-amber-50 text-amber-700" } : { label: "待完善", icon: <CircleDotDashed size={14} />, style: "bg-slate-100 text-slate-600" };
  const source = sourceLabel(item.source);
  return <article className="card group flex flex-col p-5"><div className="flex items-start justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${status.style}`}>{status.icon}{status.label}</span>{source && <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs text-blue-700">来源 · {source}</span>}</div><div className="flex opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"><button className="btn-ghost !p-2" onClick={onEdit} aria-label={`编辑问答 ${item.question}`}><Pencil size={15} /></button><button className="btn-ghost !p-2 hover:!text-rose-600" onClick={onDelete} aria-label={`删除问答 ${item.question}`}><Trash2 size={15} /></button></div></div><h3 className="mt-4 text-base font-semibold leading-7">{item.question}</h3><p className="mt-3 line-clamp-6 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.answer}</p>{item.tags && item.tags.length > 0 && <div className="mt-5 flex flex-wrap gap-1.5">{item.tags.map((tag) => <span key={tag} className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] text-slate-500">#{tag}</span>)}</div>}<div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4"><button className="btn-ghost !px-2.5 !py-2 text-xs" disabled={item.isSavedToGeneralPrep} onClick={onSaveGeneral}><BookOpen size={14} />{item.isSavedToGeneralPrep ? "已沉淀到通用准备" : "沉淀到通用准备"}</button><button className="btn-ghost !px-2.5 !py-2 text-xs" disabled={item.isSavedToMaterialLibrary} onClick={onSaveMaterial}><Library size={14} />{item.isSavedToMaterialLibrary ? "已沉淀到素材库" : "沉淀到素材库"}</button></div><p className="mt-auto pt-4 text-[11px] text-slate-400">更新于 {formatDateTime(item.updatedAt)}</p></article>;
}

function PrepEditorModal({ open, item, module, projectGroups, initialProjectName, onClose, onSave }: { open: boolean; item: PrepQA | null; module: PrepModule; projectGroups: string[]; initialProjectName: string; onClose: () => void; onSave: (item: PrepQA) => void }) {
  const [projectName, setProjectName] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState<PrepQA["status"]>("draft");
  useEffect(() => { if (!open) return; setProjectName(item?.projectName ?? initialProjectName ?? projectGroups[0] ?? ""); setQuestion(item?.question ?? ""); setAnswer(item?.answer ?? ""); setTags(item?.tags?.join(", ") ?? ""); setStatus(item?.status ?? "draft"); }, [initialProjectName, item, open, projectGroups]);
  function submit(event: FormEvent) { event.preventDefault(); const now = getNowISOString(); onSave({ id: item?.id ?? createId("prep"), module, projectName: module === "projectPrep" ? projectName : undefined, question: question.trim(), answer: answer.trim(), tags: tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean), status, source: item?.source ?? "manual", sourceRef: item?.sourceRef, isSavedToGeneralPrep: item?.isSavedToGeneralPrep, isSavedToMaterialLibrary: item?.isSavedToMaterialLibrary, aiSuggestions: item?.aiSuggestions, createdAt: item?.createdAt ?? now, updatedAt: now }); onClose(); }
  return <Modal open={open} title={item ? `编辑 · ${moduleInfo[module].label}` : `新增 · ${moduleInfo[module].label}`} description="问题、回答和标签都只属于当前岗位。" onClose={onClose} width="max-w-2xl"><form onSubmit={submit} className="space-y-4">{module === "projectPrep" && <label><span className="label">项目分组 *</span><select className="input" value={projectName} onChange={(e) => setProjectName(e.target.value)} required>{projectGroups.map((group) => <option key={group}>{group}</option>)}</select></label>}<label><span className="label">状态</span><select className="input" value={status} onChange={(e) => setStatus(e.target.value as PrepQA["status"])}><option value="draft">待完善</option><option value="done">已完成</option><option value="needs_update">需优化</option></select></label><label><span className="label">问题 *</span><textarea className="input min-h-24 resize-y" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="面试官可能会怎么问？" required autoFocus /></label><label><span className="label">回答 *</span><textarea className="input min-h-48 resize-y" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="用自己的语言整理答案。" required /></label><label><span className="label">标签</span><input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="多个标签用逗号分隔" /></label><div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary">保存问答</button></div></form></Modal>;
}

function ProjectGroupModal({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState("");
  useEffect(() => { if (open) setName(""); }, [open]);
  function submit(event: FormEvent) { event.preventDefault(); const value = name.trim(); if (!value) return; onSave(value); onClose(); }
  return <Modal open={open} title="新增项目分组" description="项目分组仅用于当前岗位的项目准备。" onClose={onClose}><form onSubmit={submit}><label><span className="label">项目名称 *</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="输入项目名称" required autoFocus /></label><div className="mt-4"><p className="mb-2 text-xs text-slate-500">示例项目</p><div className="flex flex-wrap gap-2">{exampleProjects.map((project) => <button key={project} type="button" className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-brand-50 hover:text-brand-700" onClick={() => setName(project)}>{project}</button>)}</div></div><div className="mt-6 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary">保存项目分组</button></div></form></Modal>;
}

function ReferenceCopyModal({ open, type, generalPrep, materials, resumes, defaultModule, projectGroups, onClose, onSave }: { open: boolean; type: ReferenceType; generalPrep: GeneralPrepItem[]; materials: MaterialItem[]; resumes: ResumeItem[]; defaultModule: PrepModule; projectGroups: string[]; onClose: () => void; onSave: (payload: ReferenceCopyPayload) => void }) {
  const [sourceId, setSourceId] = useState("");
  const [module, setModule] = useState<PrepModule>(defaultModule);
  const [projectName, setProjectName] = useState("");
  const options = type === "generalPrep" ? generalPrep.map((item) => ({ id: item.id, label: item.title, detail: item.category })) : type === "material" ? materials.map((item) => ({ id: item.id, label: item.title, detail: item.category })) : resumes.map((item) => ({ id: item.id, label: item.name, detail: item.direction || "未设置类型" }));
  useEffect(() => { if (!open) return; setSourceId(options[0]?.id ?? ""); setModule(defaultModule); setProjectName(projectGroups[0] ?? ""); }, [defaultModule, open, projectGroups, type]);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (type === "generalPrep") {
      const item = generalPrep.find((value) => value.id === sourceId); if (!item) return;
      onSave({ module, projectName: module === "projectPrep" ? projectName.trim() : undefined, question: item.question?.trim() || item.title, answer: item.answer?.trim() || item.content?.trim() || "（原内容暂无正文）", tags: item.tags, source: "general_prep", sourceRef: { type: "generalPrep", id: item.id } });
    } else if (type === "material") {
      const item = materials.find((value) => value.id === sourceId); if (!item) return;
      onSave({ module, projectName: module === "projectPrep" ? projectName.trim() : undefined, question: item.title, answer: item.content, tags: item.tags, source: "material", sourceRef: { type: "material", id: item.id } });
    } else {
      const item = resumes.find((value) => value.id === sourceId); if (!item) return;
      onSave({ module, projectName: module === "projectPrep" ? projectName.trim() : undefined, question: `简历内容：${item.name}`, answer: item.content?.trim() || item.note?.trim() || "（该简历暂未维护文本内容）", tags: item.direction ? [item.direction] : [], source: "resume", sourceRef: { type: "resume", id: item.id } });
    }
  }
  const title = type === "generalPrep" ? "引用通用准备" : type === "material" ? "引用素材" : "引用简历内容";
  const emptyText = type === "generalPrep" ? "暂无通用准备内容。" : type === "material" ? "素材库还是空的。" : "当前岗位没有关联简历。";
  return <Modal open={open} title={title} description="系统会复制一份内容到当前岗位，后续修改不会影响原资料。" onClose={onClose} width="max-w-2xl">{options.length === 0 ? <div className="rounded-2xl bg-slate-50 px-5 py-10 text-center"><p className="text-sm text-slate-500">{emptyText}</p><Link className="btn-secondary mt-4" to={type === "generalPrep" ? "/general-prep" : type === "material" ? "/materials" : "/resumes"}>前往管理</Link></div> : <form onSubmit={submit} className="space-y-4"><label><span className="label">选择来源 *</span><select className="input" value={sourceId} onChange={(event) => setSourceId(event.target.value)} required>{options.map((item) => <option key={item.id} value={item.id}>{item.label} · {item.detail}</option>)}</select></label><label><span className="label">目标模块 *</span><select className="input" value={module} onChange={(event) => setModule(event.target.value as PrepModule)}>{(Object.keys(moduleInfo) as PrepModule[]).map((key) => <option key={key} value={key}>{moduleInfo[key].label}</option>)}</select></label>{module === "projectPrep" && <label><span className="label">项目分组 *</span><input className="input" value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="输入或沿用项目分组名称" required /></label>}<div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary"><Plus size={15} />复制到专项准备</button></div></form>}</Modal>;
}

function GeneralDepositModal({ open, item, onClose, onSave }: { open: boolean; item: PrepQA | null; onClose: () => void; onSave: (payload: GeneralDepositPayload) => void }) {
  const [title, setTitle] = useState(""); const [category, setCategory] = useState(GENERAL_PREP_CATEGORIES[0]); const [question, setQuestion] = useState(""); const [answer, setAnswer] = useState(""); const [tags, setTags] = useState("");
  useEffect(() => { if (!open || !item) return; setTitle(item.question); setCategory(GENERAL_PREP_CATEGORIES[0]); setQuestion(item.question); setAnswer(item.answer); setTags(item.tags?.join(", ") ?? ""); }, [item, open]);
  function submit(event: FormEvent) { event.preventDefault(); onSave({ title: title.trim(), category, question: question.trim(), answer: answer.trim(), tags: splitTags(tags) }); }
  return <Modal open={open} title="沉淀到通用准备" description="创建一条新的成品内容；当前岗位问答会继续保留。" onClose={onClose} width="max-w-2xl"><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label><span className="label">标题 *</span><input className="input" value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus /></label><label><span className="label">分类 *</span><select className="input" value={category} onChange={(event) => setCategory(event.target.value)}>{GENERAL_PREP_CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select></label></div><label><span className="label">问题 *</span><textarea className="input min-h-20" value={question} onChange={(event) => setQuestion(event.target.value)} required /></label><label><span className="label">回答 *</span><textarea className="input min-h-48 resize-y" value={answer} onChange={(event) => setAnswer(event.target.value)} required /></label><label><span className="label">标签</span><input className="input" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="多个标签用逗号分隔" /></label><div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary"><Save size={15} />创建通用准备</button></div></form></Modal>;
}

function MaterialDepositModal({ open, item, onClose, onSave }: { open: boolean; item: PrepQA | null; onClose: () => void; onSave: (payload: MaterialDepositPayload) => void }) {
  const [title, setTitle] = useState(""); const [category, setCategory] = useState(MATERIAL_CATEGORIES[0]); const [content, setContent] = useState(""); const [tags, setTags] = useState("");
  useEffect(() => { if (!open || !item) return; setTitle(item.question); setCategory(MATERIAL_CATEGORIES[0]); setContent(`问题：${item.question}\n\n回答：${item.answer}`); setTags(item.tags?.join(", ") ?? ""); }, [item, open]);
  function submit(event: FormEvent) { event.preventDefault(); onSave({ title: title.trim(), category, content: content.trim(), tags: splitTags(tags) }); }
  return <Modal open={open} title="沉淀到素材库" description="创建一条新的素材；当前岗位问答会继续保留。" onClose={onClose} width="max-w-2xl"><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label><span className="label">标题 *</span><input className="input" value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus /></label><label><span className="label">分类 *</span><select className="input" value={category} onChange={(event) => setCategory(event.target.value)}>{MATERIAL_CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select></label></div><label><span className="label">内容 *</span><textarea className="input min-h-64 resize-y" value={content} onChange={(event) => setContent(event.target.value)} required /></label><label><span className="label">标签</span><input className="input" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="多个标签用逗号分隔" /></label><div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>取消</button><button className="btn-primary"><Save size={15} />创建素材</button></div></form></Modal>;
}

function SideDrawer({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={title}><button className="absolute inset-0 bg-slate-950/25 backdrop-blur-[1px]" onClick={onClose} aria-label="关闭资料抽屉遮罩" /><aside className="absolute inset-y-0 right-0 w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl sm:p-7"><div className="mb-6 flex items-center justify-between gap-4"><h2 className="text-lg font-semibold">{title}</h2><button className="btn-ghost !p-2" onClick={onClose} aria-label="关闭资料抽屉"><X size={19} /></button></div>{children}</aside></div>;
}

function JDPanel({ job }: { job: Job }) {
  const analysis = job.jdAnalysis?.content || job.jdAnalysis?.aiGenerated;
  return <div className="space-y-5"><InfoBlock label="JD 摘要" content={job.jd.summary} /><InfoBlock label="JD 原文" content={job.jd.text} preserve /><InfoBlock label="占位备注" content={job.jd.placeholder} />{job.jd.url && <section><p className="label">JD 链接</p><a className="mt-2 inline-flex items-center gap-2 break-all text-sm text-brand-700 hover:underline" href={job.jd.url} target="_blank" rel="noreferrer"><Link2 size={14} />{job.jd.url}</a></section>}<InfoBlock label="JD 分析" content={analysis} preserve />{!job.jd.text && !job.jd.url && !job.jd.summary && !job.jd.placeholder && !analysis && <div className="rounded-2xl bg-slate-50 px-5 py-10 text-center text-sm text-slate-500">这个岗位还没有保存 JD 信息。</div>}</div>;
}

function ResumePanel({ resumes, activeId, onSelect }: { resumes: ResumeItem[]; activeId: string; onSelect: (id: string) => void }) {
  if (!resumes.length) return <div className="rounded-2xl bg-slate-50 px-5 py-10 text-center"><p className="text-sm text-slate-500">当前岗位还没有关联简历。</p><Link className="btn-secondary mt-4" to="/resumes">前往简历管理</Link></div>;
  const selected = resumes.find((resume) => resume.id === activeId) ?? resumes[0];
  return <div className="space-y-5">{resumes.length > 1 && <label><span className="label">切换简历版本</span><select className="input" value={selected.id} onChange={(event) => onSelect(event.target.value)}>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.name}</option>)}</select></label>}<section className="rounded-2xl border border-line p-5"><h3 className="font-semibold">{selected.name}</h3><p className="mt-1 text-xs text-slate-400">{selected.direction || "未设置简历类型"}</p><div className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-600">{selected.content || "这份简历暂未维护文本内容。"}</div>{selected.note && <div className="mt-5 border-t border-line pt-4"><p className="label">备注</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-500">{selected.note}</p></div>}</section></div>;
}

function InfoBlock({ label, content, preserve = false }: { label: string; content?: string; preserve?: boolean }) {
  if (!content) return null;
  return <section><p className="label">{label}</p><div className={`mt-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-600 ${preserve ? "whitespace-pre-wrap" : ""}`}>{content}</div></section>;
}

function markPrepQA(job: Job, qaId: string, patch: Partial<PrepQA>, now: string): Job {
  return {
    ...job,
    prep: {
      generalQuestions: job.prep.generalQuestions.map((item) => item.id === qaId ? { ...item, ...patch, updatedAt: now } : item),
      projectPrep: job.prep.projectPrep.map((item) => item.id === qaId ? { ...item, ...patch, updatedAt: now } : item),
      businessCases: job.prep.businessCases.map((item) => item.id === qaId ? { ...item, ...patch, updatedAt: now } : item),
      reverseQuestions: job.prep.reverseQuestions.map((item) => item.id === qaId ? { ...item, ...patch, updatedAt: now } : item),
    },
    updatedAt: now,
  };
}

function splitTags(value: string) { return value.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean); }
function sourceLabel(source: PrepQA["source"]) { return source === "general_prep" ? "通用准备" : source === "material" ? "素材库" : source === "resume" ? "简历" : source === "json_import" ? "JSON 导入" : ""; }
function formatDateTime(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date); }
