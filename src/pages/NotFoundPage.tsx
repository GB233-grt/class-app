import { useCallback } from 'react';
import { ArrowLeft, CircleHelp } from 'lucide-react';
import { Button } from '../components/common/Button';

interface NotFoundPageProps {
  homeHref: string;
}

export default function NotFoundPage({ homeHref }: NotFoundPageProps) {
  const returnHome = useCallback(() => {
    window.location.assign(homeHref);
  }, [homeHref]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink-50 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-ink-100 bg-white p-8 text-center shadow-soft">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <CircleHelp className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-5 text-sm font-semibold tracking-widest text-brand-700">404</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink-950">页面不存在</h1>
        <p className="mt-2 text-sm leading-6 text-ink-500">
          这个地址没有对应的页面，可能链接有误或页面已移动。
        </p>
        <Button className="mt-6" onClick={returnHome}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回主页
        </Button>
      </section>
    </main>
  );
}
