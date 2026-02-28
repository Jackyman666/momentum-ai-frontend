type SubmitPageProps = {
  params: Promise<{ goalId: string }>
}

// 递交页面（占位）：后续在这里接真正的提交逻辑。
export default async function SubmitResultPage({ params }: SubmitPageProps) {
  const { goalId } = await params

  return (
    <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-3xl flex-col gap-4 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold">递交结果</h1>
      <p className="text-sm opacity-80">目标 ID：{goalId}</p>
      <section className="rounded-xl border border-black/10 p-4 text-sm dark:border-white/15">
        这里预留递交逻辑（例如提交到评审、数据库写入、状态流转）。当前先保留空壳。
      </section>
      <button
        type="button"
        className="inline-flex h-10 w-fit items-center justify-center rounded-lg border border-black/15 px-4 text-sm dark:border-white/20"
      >
        提交（待实现）
      </button>
    </main>
  )
}
