import { Database, Download, FileJson, HardDrive, ShieldCheck, Sparkles, Trash2, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ConfirmModal, Modal, PageHeader } from "../components/ui";
import { useAppData } from "../context/AppDataContext";
import { APP_DATA_VERSION, getDefaultAppData, getNowISOString, isValidAppData, normalizeAppData } from "../lib/storage";
import { createDemoAppData } from "../lib/sampleData";
import type { AppData } from "../types";

export function SettingsPage() {
  const { data, replaceData } = useAppData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteValue, setPasteValue] = useState("");
  const [pasteError, setPasteError] = useState("");
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const prepCount = data.jobs.reduce((count, job) => count + Object.values(job.prep).flat().length, 0);

  function exportData() {
    const exportPayload: AppData = { ...data, version: APP_DATA_VERSION, exportedAt: getNowISOString() };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `job-hunting-data-${formatDateStamp(new Date())}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setMessage({ tone: "success", text: "JSON 备份已导出。" });
  }

  async function importData(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!prepareImport(await file.text())) {
      setMessage({ tone: "error", text: "导入失败：文件不是有效的秋招作战室 JSON 数据。" });
    }
    event.target.value = "";
  }

  function prepareImport(text: string) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (!isValidAppData(parsed)) return false;
      setPendingImport(normalizeAppData(parsed));
      setImportOpen(true);
      setMessage(null);
      return true;
    } catch {
      return false;
    }
  }

  function submitPastedJSON(event: FormEvent) {
    event.preventDefault();
    if (!prepareImport(pasteValue)) {
      setPasteError("JSON 校验失败：需要有效的 version、jobs 数组和 schedules 数组。");
      return;
    }
    setPasteOpen(false);
    setPasteValue("");
    setPasteError("");
  }

  function confirmImport() {
    if (!pendingImport) return;
    replaceData(pendingImport);
    setImportOpen(false);
    setMessage({ tone: "success", text: `导入成功：${pendingImport.jobs.length} 个岗位，${pendingImport.schedules.length} 个事项。` });
    setPendingImport(null);
  }

  function clearData() {
    replaceData(getDefaultAppData());
    setClearOpen(false);
    setMessage({ tone: "success", text: "本地数据已清空。" });
  }

  function generateDemoData() {
    replaceData(createDemoAppData());
    setDemoOpen(false);
    setMessage({ tone: "success", text: "演示数据已生成：可以从首页开始体验完整流程。" });
  }

  return (
    <>
      <PageHeader eyebrow="SETTINGS" title="设置与数据" description="所有内容只保存在当前浏览器。定期导出一份 JSON，是很朴素但很可靠的安全感。" />

      {message && <div role="status" className={`mb-5 rounded-xl border px-4 py-3 text-sm ${message.tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>{message.text}</div>}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600"><FileJson size={21} /></div><div><h2 className="font-semibold">JSON 备份</h2><p className="mt-1 text-sm leading-6 text-slate-500">导出包含岗位、事项、专项准备、通用准备、素材、简历和设置的完整数据。导入会覆盖当前浏览器中的全部数据。</p></div></div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button className="btn-primary" onClick={exportData}><Download size={16} />导出 JSON</button>
              <button className="btn-secondary" onClick={() => fileRef.current?.click()}><Upload size={16} />导入并覆盖</button>
              <button className="btn-ghost" onClick={() => { setPasteValue(""); setPasteError(""); setPasteOpen(true); }}>粘贴 JSON</button>
              <input ref={fileRef} className="hidden" type="file" accept="application/json,.json" onChange={importData} />
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-600"><Sparkles size={20} /></div><div className="flex-1"><h2 className="font-semibold">演示数据</h2><p className="mt-1 text-sm leading-6 text-slate-500">生成一套完整秋招样本，包含多状态岗位、未来事项、专项准备、通用准备、素材和关联简历。时间会以今天为基准重新计算。</p><button className="btn-secondary mt-5" onClick={() => setDemoOpen(true)}><Sparkles size={16} />一键生成演示数据</button></div></div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-600"><Trash2 size={20} /></div><div className="flex-1"><h2 className="font-semibold">清空本地数据</h2><p className="mt-1 text-sm leading-6 text-slate-500">删除当前浏览器内的所有岗位、准备内容和事项。建议先导出备份。</p><button className="mt-5 inline-flex items-center rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50" onClick={() => setClearOpen(true)}>清空全部数据</button></div></div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <div className="flex items-center gap-2"><Database size={17} className="text-brand-600" /><h2 className="font-semibold">当前数据</h2></div>
            <dl className="mt-5 space-y-4"><DataRow label="岗位" value={data.jobs.length} /><DataRow label="事项" value={data.schedules.length} /><DataRow label="岗位专项准备" value={prepCount} /><DataRow label="通用准备" value={data.generalPrep.length} /><DataRow label="素材" value={data.materials.length} /><DataRow label="简历版本" value={data.resumes.length} /><DataRow label="数据版本" value={data.version} /></dl>
          </section>
          <section className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
            <div className="flex items-center gap-2 text-brand-700"><ShieldCheck size={17} /><h2 className="text-sm font-semibold">本地优先</h2></div>
            <p className="mt-2 text-xs leading-5 text-brand-700/75">没有账号、后端或云同步。数据不会离开这个浏览器，除非你主动导出文件。</p>
          </section>
          <section className="rounded-2xl border border-line bg-white/60 p-5">
            <div className="flex items-center gap-2 text-slate-600"><HardDrive size={17} /><h2 className="text-sm font-semibold">存储位置</h2></div>
            <p className="mt-2 text-xs leading-5 text-slate-500">浏览器 LocalStorage。清理浏览器网站数据可能会一并删除，请保留 JSON 备份。</p>
          </section>
        </aside>
      </div>

      <ConfirmModal open={clearOpen} title="清空所有数据？" description="岗位、事项、准备内容、素材、简历和设置都会被删除，且无法撤销。建议先导出 JSON 备份。" confirmLabel="确认清空" onClose={() => setClearOpen(false)} onConfirm={clearData} />
      <ConfirmModal open={demoOpen} title="生成演示数据？" description="将使用一套新的演示数据覆盖当前浏览器中的全部内容。若已有真实数据，请先导出 JSON 备份。" confirmLabel="生成并覆盖" danger={false} onClose={() => setDemoOpen(false)} onConfirm={generateDemoData} />
      <Modal open={pasteOpen} title="粘贴 JSON 导入" description="粘贴完整 AppData；校验通过后仍需二次确认才会覆盖。" onClose={() => setPasteOpen(false)} width="max-w-2xl"><form onSubmit={submitPastedJSON}><label><span className="label">AppData JSON</span><textarea className="input min-h-72 resize-y font-mono text-xs" value={pasteValue} onChange={(e) => setPasteValue(e.target.value)} placeholder={'{"version":"0.3.0","jobs":[],"schedules":[],"settings":{}}'} required autoFocus /></label>{pasteError && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{pasteError}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setPasteOpen(false)}>取消</button><button className="btn-primary">校验并继续</button></div></form></Modal>
      <ConfirmModal open={importOpen} title="覆盖导入当前数据？" description={`即将导入 ${pendingImport?.jobs.length ?? 0} 个岗位和 ${pendingImport?.schedules.length ?? 0} 个事项。当前本地数据将被完整覆盖，此操作无法撤销。`} confirmLabel="确认覆盖导入" onClose={() => { setImportOpen(false); setPendingImport(null); }} onConfirm={confirmImport} />
    </>
  );
}

function formatDateStamp(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function DataRow({ label, value }: { label: string; value: string | number }) {
  return <div className="flex items-center justify-between border-b border-line pb-3 last:border-0 last:pb-0"><dt className="text-sm text-slate-500">{label}</dt><dd className="text-sm font-semibold text-ink">{value}</dd></div>;
}
