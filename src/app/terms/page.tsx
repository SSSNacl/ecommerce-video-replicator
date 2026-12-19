import Link from "next/link";
import { Card } from "@/components/ui";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-[var(--fg-muted)]">
          法律信息
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          使用条款
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
          Remake 封闭测试的产品预期说明。
        </p>
      </div>

      <Card className="space-y-4 text-sm leading-relaxed text-[var(--fg-muted)]">
        <p>
          Remake
          是面向跨境卖家的自助工具：根据参考视频与你的商品图生成复刻视频。它不承诺「复刻他人广告」一定合法，也不承诺转化、排名或销售结果。
        </p>
        <p>
          产品中显示的费用预估在接入正式付费服务商前为桩数据。你必须在任务入队前确认花费上限。预估超过上限的任务不会被提交。
        </p>
        <p>
          取消任务仅停止 Remake
          的本地轮询。若服务商已接受任务，仍可能产生费用。相同输入再次提交并不保证免费——复用同一{" "}
          <code className="text-[var(--fg)]">job_id</code>{" "}
          会返回已有任务；使用新的任务 ID 会创建新任务。
        </p>
        <p>
          输出规格包是 Remake
          面向常见场景的产品默认值，不是对亚马逊、TikTok、Reels
          或独立站上传政策的实时校验。品牌叠加层是对复刻结果的轻量后处理，不是完整时间线剪辑器。
        </p>
        <p>
          试用积分（新账号 2 次成功生成）以及本地发放的入门积分仅用于开发与封闭测试。尚未接入真实支付。
        </p>
      </Card>

      <p className="text-sm text-[var(--fg-muted)]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          返回 Remake
        </Link>
        {" · "}
        <Link href="/privacy" className="text-[var(--accent)] hover:underline">
          隐私政策
        </Link>
      </p>
    </div>
  );
}
