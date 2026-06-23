import type { AppData, GeneralPrepItem, Job, JobPrep, MaterialItem, PrepModule, PrepQA, ResumeItem, ScheduleItem } from "../types";
import { APP_DATA_VERSION, createId, getNowISOString } from "./storage";

export function createDemoAppData(): AppData {
  const now = getNowISOString();

  const ids = {
    byteJob: createId("job"),
    meituanJob: createId("job"),
    jdJob: createId("job"),
    aliJob: createId("job"),
    redJob: createId("job"),
    tencentJob: createId("job"),
    generalResume: createId("resume"),
    strategyResume: createId("resume"),
    businessResume: createId("resume"),
    dataResume: createId("resume"),
    selfIntro: createId("general"),
    starFramework: createId("general"),
    sqlChecklist: createId("general"),
    retentionCase: createId("general"),
    reverseQuestions: createId("general"),
    deliveryMaterial: createId("material"),
    growthMaterial: createId("material"),
    experimentMaterial: createId("material"),
    interviewMaterial: createId("material"),
    companyMaterial: createId("material"),
    industryMaterial: createId("material"),
  };

  const generalPrep: GeneralPrepItem[] = [
    { id: ids.selfIntro, title: "一分钟自我介绍 · 数据策略版", category: "通用自我介绍", question: "请做一分钟自我介绍", answer: "我会从分析能力、业务理解和项目落地三个维度介绍自己，并用一项量化成果收尾。", tags: ["自我介绍", "数据策略"], source: "manual", createdAt: now, updatedAt: now },
    { id: ids.starFramework, title: "STAR 行为题表达框架", category: "行为面试题", content: "背景控制在 20%，重点讲清目标、关键行动、个人判断、量化结果与复盘。", tags: ["STAR", "行为面试"], source: "manual", createdAt: now, updatedAt: now },
    { id: ids.sqlChecklist, title: "SQL 高频题复习清单", category: "SQL / Python / 业务分析题", content: "窗口函数、连续登录、留存率、TopN、漏斗转化、同比环比和分组去重。", tags: ["SQL", "数据分析"], source: "manual", createdAt: now, updatedAt: now },
    { id: ids.retentionCase, title: "留存下降分析框架", category: "商业分析方向准备", question: "新用户次日留存下降怎么分析？", answer: "先确认口径与数据质量，再从渠道、用户结构、产品路径和外部因素逐层拆解。", tags: ["留存", "Case"], source: "manual", createdAt: now, updatedAt: now },
    { id: ids.reverseQuestions, title: "反问面试官问题库", category: "反问问题库", content: "团队当前最重要的业务目标是什么？新人前三个月的成功标准是什么？", tags: ["反问"], source: "manual", createdAt: now, updatedAt: now },
  ];

  const materials: MaterialItem[] = [
    { id: ids.deliveryMaterial, title: "履约异常定位事实", category: "项目素材", content: "将超时率按城市、商圈、时段、天气和运力供需拆解，定位晚高峰运力缺口。", tags: ["履约", "指标拆解"], relatedCompany: "美团", relatedProject: "履约策略项目", source: "manual", createdAt: now, updatedAt: now },
    { id: ids.growthMaterial, title: "新用户增长实验片段", category: "业务案例", content: "通过首日关键行为引导实验，新用户次日留存提升 2.4 个百分点。", tags: ["增长", "实验"], relatedProject: "用户增长实验", source: "manual", createdAt: now, updatedAt: now },
    { id: ids.experimentMaterial, title: "A/B 测试检查清单", category: "优秀回答片段", content: "明确随机化单位、样本量、实验周期、主指标、护栏指标与显著性。", tags: ["A/B测试", "方法"], source: "manual", createdAt: now, updatedAt: now },
    { id: ids.interviewMaterial, title: "一次面试复盘", category: "面试复盘沉淀", content: "项目结果讲得清楚，但个人判断与方案取舍不足，下次补充备选方案对比。", tags: ["复盘", "项目"], source: "manual", createdAt: now, updatedAt: now },
    { id: ids.companyMaterial, title: "小红书商业化业务速记", category: "公司素材", content: "关注广告、品牌营销与交易闭环，回答中要平衡用户体验和商业效率。", tags: ["小红书", "商业化"], relatedCompany: "小红书", source: "manual", createdAt: now, updatedAt: now },
    { id: ids.industryMaterial, title: "本地生活行业观察", category: "行业素材", content: "供给密度、履约网络和补贴效率共同影响用户体验与平台增长。", tags: ["本地生活", "行业"], source: "manual", createdAt: now, updatedAt: now },
  ];

  const bytePrep = emptyPrep();
  bytePrep.generalQuestions.push(makeQA("generalQuestions", "为什么选择数据分析方向？", "我希望用数据把模糊业务问题转化为可验证假设，并推动实际决策。", ["求职动机", "数据分析"], now));
  bytePrep.projectPrep.push(makeQA("projectPrep", "如何介绍用户分层项目？", "从业务目标、特征体系、分层方法、策略应用和结果复盘五部分展开。", ["项目", "用户分层"], now, "resume", { type: "resume", id: ids.dataResume }, { projectName: "用户分层项目" }));
  bytePrep.businessCases.push(makeQA("businessCases", "如何判断新功能是否提升留存？", "先定义留存口径，再设计分层对照与显著性检验，最后结合护栏指标判断。", ["A/B测试", "留存"], now, "material", { type: "material", id: ids.experimentMaterial }));
  bytePrep.reverseQuestions.push(makeQA("reverseQuestions", "团队如何衡量分析结论的业务落地？", "希望了解团队从洞察到策略执行的协作机制。", ["反问"], now, "general_prep", { type: "generalPrep", id: ids.reverseQuestions }));

  const meituanPrep = emptyPrep();
  meituanPrep.generalQuestions.push(makeQA("generalQuestions", "请做一分钟自我介绍", "聚焦策略运营、项目推进和量化复盘三条主线。", ["自我介绍"], now, "general_prep", { type: "generalPrep", id: ids.selfIntro }));
  meituanPrep.projectPrep.push(makeQA("projectPrep", "履约异常如何定位？", "先拆时效链路，再按城市、商圈、时段与运力分层定位异常。", ["履约", "策略"], now, "material", { type: "material", id: ids.deliveryMaterial }, { projectName: "履约策略项目", isSavedToMaterialLibrary: true }));

  const aliPrep = emptyPrep();
  aliPrep.generalQuestions.push(makeQA("generalQuestions", "为什么选择用户增长？", "我喜欢把用户洞察、实验设计和机制迭代结合起来。", ["增长", "动机"], now));
  aliPrep.businessCases.push(makeQA("businessCases", "新用户次日留存下降怎么分析？", "从渠道结构、首日行为、产品体验与口径变化四层排查。", ["留存", "增长"], now, "general_prep", { type: "generalPrep", id: ids.retentionCase }));

  const tencentPrep = emptyPrep();
  tencentPrep.generalQuestions.push(makeQA("generalQuestions", "你最突出的优势是什么？", "能够在不确定信息下快速拆解问题，并用数据验证关键判断。", ["优势"], now, "manual", undefined, { status: "done", isSavedToGeneralPrep: true }));

  const jobs: Job[] = [
    makeJob(ids.byteJob, "字节跳动", "数据分析实习生", "一面", "A", dateOnly(-12), { text: "负责业务指标体系建设、专题分析和实验评估；熟练使用 SQL 与 Python。", url: "https://example.com/jd/byte", summary: "业务分析、实验评估、SQL / Python" }, bytePrep, ["用户分层项目"], "重点准备实验设计与业务判断", now),
    makeJob(ids.meituanJob, "美团", "策略运营校招生", "笔试/测评", "A", dateOnly(-6), { text: "围绕履约体验开展策略分析与运营落地，推动跨团队项目。", summary: "履约策略与跨部门推进" }, meituanPrep, ["履约策略项目"], "内推岗位", now),
    makeJob(ids.jdJob, "京东", "商业分析管培生", "已投递", "B", dateOnly(-3), { summary: "经营分析与财务模型", placeholder: "暂无完整 JD，后续补充" }, emptyPrep(), [], "关注零售业务理解", now),
    makeJob(ids.aliJob, "阿里淘天", "用户增长策略", "二面", "A", dateOnly(-18), { text: "负责用户增长策略、活动分析和增长实验。", summary: "增长策略与实验" }, aliPrep, [], "二面关注增长案例", now),
    makeJob(ids.redJob, "小红书", "商业产品运营", "待投递", "B", undefined, { text: "负责商业产品运营、客户洞察与产品优化。", summary: "商业产品与客户运营" }, emptyPrep(), [], "三天内完成定制简历", now),
    makeJob(ids.tencentJob, "腾讯", "数据策略分析", "Offer", "A", dateOnly(-25), { text: "支持业务战略分析、经营诊断和重点项目。", summary: "战略分析与经营诊断" }, tencentPrep, [], "等待正式 Offer 邮件", now),
  ];

  const resumes: ResumeItem[] = [
    { id: ids.generalResume, name: "通用简历 v3", direction: "通用简历", content: "教育经历\n项目经历\n实习经历\n技能：SQL、Python、Excel", relatedJobIds: [ids.jdJob, ids.redJob], note: "适合早期快速投递", createdAt: now, updatedAt: now },
    { id: ids.strategyResume, name: "策略运营版 v2", direction: "策略运营版简历", content: "突出履约策略、用户运营和跨部门项目推进，保留量化结果。", relatedJobIds: [ids.meituanJob, ids.aliJob], note: "强调策略落地", createdAt: now, updatedAt: now },
    { id: ids.businessResume, name: "商业分析版 v2", direction: "商业分析版简历", content: "突出经营分析、指标体系、商业模型和管理层汇报经验。", relatedJobIds: [ids.jdJob, ids.tencentJob], createdAt: now, updatedAt: now },
    { id: ids.dataResume, name: "数据分析版 v4", direction: "数据分析版简历", content: "突出 SQL、Python、实验设计、用户分层与可视化分析。", relatedJobIds: [ids.byteJob], note: "字节岗位定制基础版", createdAt: now, updatedAt: now },
  ];

  const schedules: ScheduleItem[] = [
    makeSchedule("面试", "字节一面 · 数据分析", now, { company: "字节跳动", jobIds: [ids.byteJob], startTime: dateTime(1, 14), deadline: dateTime(1, 15), locationOrUrl: "https://meeting.example.com/byte", note: "准备实验设计与 SQL 追问" }),
    makeSchedule("准备任务", "整理增长 Case", now, { company: "阿里淘天", jobIds: [ids.aliJob], priority: "A", deadline: dateTime(1, 22), note: "覆盖留存下降与活动 ROI" }),
    makeSchedule("笔试", "美团在线笔试", now, { company: "美团", jobIds: [ids.meituanJob], deadline: dateTime(2, 20), locationOrUrl: "https://exam.example.com/meituan" }),
    makeSchedule("投递任务", "投递小红书商业产品运营", now, { company: "小红书", jobIds: [ids.redJob], priority: "B", deadline: dateTime(3, 18) }),
    makeSchedule("面试", "阿里二面 · 用户增长", now, { company: "阿里淘天", jobIds: [ids.aliJob], startTime: dateTime(4, 10, 30), locationOrUrl: "杭州西溪园区 / 线上" }),
    makeSchedule("测评", "商业分析性格测评", now, { company: "京东", jobIds: [ids.jdJob], deadline: dateTime(5, 23, 30) }),
    makeSchedule("其他", "复盘本周投递漏斗", now, { priority: "C", startTime: dateTime(6, 19, 30) }),
    makeSchedule("准备任务", "更新 SQL 错题集", now, { priority: "B", deadline: dateTime(8, 21) }),
    makeSchedule("投递任务", "补充京东投递信息", now, { company: "京东", jobIds: [ids.jdJob], note: "未设置时间，不会进入首页待办" }),
    { ...makeSchedule("准备任务", "完成简历第一轮校对", now, { priority: "B", deadline: dateTime(-1, 18) }), status: "已完成" },
  ];

  return { version: APP_DATA_VERSION, jobs, schedules, generalPrep, materials, resumes, settings: { theme: "light" } };
}

function emptyPrep(): JobPrep {
  return { generalQuestions: [], projectPrep: [], businessCases: [], reverseQuestions: [] };
}

function makeQA(module: PrepModule, question: string, answer: string, tags: string[], now: string, source: PrepQA["source"] = "manual", sourceRef?: PrepQA["sourceRef"], extra: Partial<PrepQA> = {}): PrepQA {
  return { id: createId("prep"), module, question, answer, tags, status: "draft", source, sourceRef, createdAt: now, updatedAt: now, ...extra };
}

function makeJob(id: string, company: string, position: string, status: Job["status"], priority: Job["priority"], appliedDate: string | undefined, jd: Job["jd"], prep: JobPrep, prepProjectGroups: string[], notes: string, now: string): Job {
  return {
    id, company, position, status, priority, appliedDate, jd, prep, prepProjectGroups, notes,
    applicationUrl: `https://example.com/jobs/${id}`,
    lastStatusUpdatedAt: now,
    timeline: [{ id: createId("timeline"), date: now, type: "status_change", title: `状态更新：演示数据 → ${status}`, note: "一键生成的演示记录" }],
    createdAt: now,
    updatedAt: now,
  };
}

function makeSchedule(type: ScheduleItem["type"], title: string, now: string, fields: Partial<ScheduleItem>): ScheduleItem {
  return { id: createId("schedule"), type, title, status: "未完成", createdAt: now, updatedAt: now, ...fields };
}

function dateOnly(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dateTime(offsetDays: number, hour: number, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  date.setHours(hour, minute, 0, 0);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}
