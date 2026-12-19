import Link from "next/link";
import { ProductPreview } from "@/components/ProductPreview";
import { Button } from "@/components/ui";

const BENTO = [
  {
    title: "输出规格包",
    body: "按 Remake 产品默认导出：亚马逊主图视频（16:9 · 30s）、TikTok & Reels（9:16 · 15s）、独立站 PDP（1:1 · 20s）。仅作产品取向标注，不是平台实时政策校验。",
    meta: "16:9 · 9:16 · 1:1",
    wide: true,
  },
  {
    title: "品牌叠加层",
    body: "可选 Logo、卖点/价格字幕与片尾 CTA。生成后可调整并重新导出 MP4，无需再次提交给模型服务商。",
    meta: "仅后处理",
    wide: false,
  },
  {
    title: "入队前花费上限",
    body: "查看桩费用预估，设置硬性花费上限并确认后再入队。超上限任务不会提交。取消仅停止本地轮询——服务商仍可能计费。",
    meta: "硬上限 · 积分透明",
    wide: false,
  },
  {
    title: "自助网页流程",
    body: "卖家无需自备 API Key。登录后上传素材、异步入队、查看状态，并在工作台下载复刻 MP4。",
    meta: "异步队列 · MP4 下载",
    wide: true,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-16 sm:space-y-20">
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
        <div className="animate-fade-up space-y-6">
          <p className="text-xs font-semibold tracking-[0.14em] text-[var(--fg-muted)]">
            面向跨境卖家的封闭测试
          </p>
          <h1 className="font-display text-[2.65rem] font-semibold leading-[1.08] tracking-tight text-[var(--fg)] sm:text-5xl lg:text-[3.35rem]">
            Remake
          </h1>
          <p className="max-w-md text-base leading-relaxed text-[var(--fg-muted)] sm:text-lg">
            用参考视频和你的商品图生成复刻
            MP4——可选输出规格与品牌叠加，并在任务运行前确认花费上限。
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/signup">
              <Button type="button" className="px-5 py-2.5">
                进入工作台
              </Button>
            </Link>
            <Link href="/login">
              <Button type="button" variant="secondary" className="px-5 py-2.5">
                登录
              </Button>
            </Link>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[var(--fg-subtle)]">
            新账号赠送 2 次成功试用。本地/开发环境可通过入门积分包发放额外积分——尚未接入真实支付。
          </p>
        </div>

        <div className="animate-fade-up-delay-1 min-w-0">
          <ProductPreview />
        </div>
      </section>

      <section className="animate-fade-up-delay-2 space-y-5">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--fg)]">
            首发能力
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
            只展示 Remake 今天真正交付的卖家流程，不做未上线功能的宣传面板。
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {BENTO.map((card, index) => (
            <article
              key={card.title}
              className={`group relative overflow-hidden rounded-remake border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-soft transition hover:border-[var(--border-strong)] hover:shadow-panel ${
                card.wide ? "sm:col-span-2 lg:col-span-4" : "lg:col-span-2"
              } ${index === 1 ? "lg:col-span-2" : ""} ${
                index === 2 ? "lg:col-span-2" : ""
              }`}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent opacity-0 transition group-hover:opacity-100" />
              <p className="tabular text-[11px] font-semibold tracking-wide text-[var(--accent)]">
                {card.meta}
              </p>
              <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-[var(--fg)]">
                {card.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                {card.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="animate-fade-up-delay-3 grid gap-4 rounded-remake border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-soft sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--fg)]">
            从工作台开始
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--fg-muted)]">
            注册账号，上传参考视频与商品图，选择规格包，确认花费上限，异步任务成功后即可下载复刻结果。
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup">
            <Button type="button">创建账号</Button>
          </Link>
          <Link href="/jobs">
            <Button type="button" variant="secondary">
              查看任务
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
