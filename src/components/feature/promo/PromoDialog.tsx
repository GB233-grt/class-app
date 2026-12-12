/**
 * 启幕宣传页弹窗（纯展示组件）
 *
 * 只负责 UI 与交互，不做任何接口调用、不感知频次策略：
 *   公告目录 / 标题 / 正文 / 配图 / 跳转链接 / 按钮文案 全部由 props 传入。
 *
 * 视觉参考《云·原神》公告：深色标题栏、左侧公告导航、右侧内容区。
 * 交互：公告导航、ESC 关闭、点击遮罩关闭、打开时锁定 body 滚动并把焦点移入弹窗。
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { cn } from '../../../lib/utils';

export interface PromoDialogProps {
  /** 是否展示 */
  open: boolean;
  title: string;
  body: string;
  imageUrl?: string | null;
  linkUrl?: string | null;
  linkLabel?: string | null;
  navigationItems: Array<{ id: string; title: string }>;
  selectedIndex: number;
  onSelect: (index: number) => void;
  /** 点击主按钮（跳转）时触发；由外层负责埋点与跳转 */
  onActivate?: () => void;
  /** 关闭（点关闭按钮 / 遮罩 / ESC） */
  onClose: () => void;
}

/** 正文支持 **关键句** 加粗；其余按纯文本渲染并保留换行 */
function renderBody(text: string) {
  return text.split('**').map((segment, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="font-semibold text-[#0F172A]">
        {segment}
      </strong>
    ) : (
      <span key={index}>{segment}</span>
    ),
  );
}

export function PromoDialog({
  open,
  title,
  body,
  imageUrl,
  linkUrl,
  linkLabel,
  navigationItems,
  selectedIndex,
  onSelect,
  onActivate,
  onClose,
}: PromoDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    if (open) setImageFailed(false);
  }, [open, imageUrl]);

  // 打开时：锁定滚动 + 聚焦弹窗
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // ESC 关闭
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  /** 点遮罩关闭；点内容区不触发 */
  const handleOverlayClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) onClose();
    },
    [onClose],
  );

  if (!open) return null;

  const showImage = Boolean(imageUrl) && !imageFailed;
  const hasLink = Boolean(linkUrl);
  const showNavigation = navigationItems.length > 1;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={handleOverlayClick}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'animate-promo-in relative flex h-[min(84vh,760px)] w-[94vw] max-w-[1160px] flex-col overflow-hidden rounded-md bg-[#f7f5f0] outline-none',
          'shadow-[0_20px_60px_rgba(0,0,0,0.35)]',
        )}
      >
        <div className="flex h-[62px] shrink-0 items-center justify-center border-b-[3px] border-[#5b6473] bg-[#414b5b] px-4 text-white">
          <h2 className="text-center text-lg font-semibold tracking-wide sm:text-xl">
            《云·原神》公告
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-[#d8d5ca] bg-[#f8f6ef] text-[#414b5b] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          {showNavigation && (
            <nav
              aria-label="公告目录"
              className="flex shrink-0 gap-2 overflow-x-auto border-b border-[#d9d4ca] bg-[#ece9e1] p-3 sm:w-[245px] sm:flex-col sm:gap-2 sm:overflow-x-visible sm:overflow-y-auto sm:border-b-0 sm:border-r sm:p-5"
            >
              {navigationItems.map((item, index) => {
                const selected = index === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => onSelect(index)}
                    className={cn(
                      'min-h-[54px] min-w-[190px] rounded border px-4 py-3 text-left text-sm font-semibold leading-6 transition-colors sm:min-w-0 sm:text-base',
                      selected
                        ? 'border-[#d7cfc2] bg-[#fffdfa] text-[#4c5666] shadow-sm'
                        : 'border-[#e4dfd6] bg-[#f8f6f2] text-[#737b87] hover:bg-white',
                    )}
                  >
                    {item.title}
                  </button>
                );
              })}
            </nav>
          )}

          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-7">
            <h1
              id={titleId}
              className="border-b border-[#e5e0d8] pb-4 text-xl font-bold leading-snug text-[#55565a] sm:text-[26px]"
            >
              {title}
            </h1>

            {showImage && (
              <img
                src={imageUrl as string}
                alt=""
                loading="eager"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="mt-5 max-h-[300px] w-full bg-white object-contain"
              />
            )}

            <p className="mt-5 whitespace-pre-line text-[15px] leading-[1.9] text-[#666666] sm:text-base">
              {renderBody(body)}
            </p>

            {hasLink && (
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={onActivate}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#c69a62] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#b58850] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c69a62]/50"
                >
                  {linkLabel || '了解更多'}
                  <ExternalLink className="h-4 w-4" />
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
