import Link from "next/link";
import { Card } from "@/components/ui";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-[var(--fg-muted)]">
          法律信息
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          隐私政策
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
          Remake 在封闭测试脚手架中如何处理账号与素材数据。
        </p>
      </div>

      <Card className="space-y-4 text-sm leading-relaxed text-[var(--fg-muted)]">
        <p>
          Remake 会将邮箱、密码哈希、会话令牌、上传素材与任务元数据保存在本地
          SQLite，以及开发环境下的{" "}
          <code className="text-[var(--fg)]">data/</code> 磁盘目录中。
        </p>
        <p>
          你上传的素材（参考视频、商品图、可选品牌
          Logo）在正式模型 API 锁定后，日后可能发送至选定的视频服务商。服务商名称与目的地尚未确定。
        </p>
        <p>
          本脚手架未接入第三方分析、广告像素或支付服务。会话 Cookie
          仅用于身份验证。
        </p>
        <p>
          你需自行对上传的参考视频与商品素材负责，包括是否具备相应使用权利。
        </p>
      </Card>

      <p className="text-sm text-[var(--fg-muted)]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          返回 Remake
        </Link>
        {" · "}
        <Link href="/terms" className="text-[var(--accent)] hover:underline">
          使用条款
        </Link>
      </p>
    </div>
  );
}
