import Link from "next/link";
import { Compass } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
        <Compass className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">页面不存在</h1>
      <p className="text-sm text-muted-foreground">
        找不到你要查看的收藏品、乐曲或页面，可能 id 有误或该条目不在当前分区。
      </p>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        返回首页
      </Link>
    </div>
  );
}
