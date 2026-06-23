import { Link } from "react-router-dom";

export function NotFoundPage() {
  return <div className="card flex min-h-[65vh] flex-col items-center justify-center p-8 text-center"><p className="eyebrow">404</p><h1 className="mt-3 text-2xl font-semibold">这条路还没修到这里</h1><p className="mt-2 text-sm text-slate-500">页面不存在，回到作战室继续推进吧。</p><Link className="btn-primary mt-6" to="/">返回首页</Link></div>;
}
