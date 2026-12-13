import { useEffect, useId, useState } from 'react';
import { Download, X } from 'lucide-react';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallAppButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState('');
  const helpId = useId();

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)');
    const updateInstalled = () => setInstalled(standalone.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
      setHelp('');
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
      setHelp('');
    };
    updateInstalled();
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    standalone.addEventListener('change', updateInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      standalone.removeEventListener('change', updateInstalled);
    };
  }, []);

  const install = async () => {
    if (!prompt) {
      const embedded = window.self !== window.top;
      const preview = !import.meta.env.PROD ||
        /^(?:id-preview|preview)(?:-[a-z0-9]+)?--/.test(window.location.hostname);
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      setHelp(embedded || preview
        ? 'لتثبيت التطبيق، افتح رابط التطبيق المنشور في متصفح الهاتف خارج المعاينة، ثم اضغط «تنزيل التطبيق».'
        : ios
          ? 'افتح التطبيق في Safari، اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية» وأكّد الإضافة.'
          : 'من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». إذا لم يظهر الخيار، جرّب فتح الرابط في Chrome أو Edge.');
      return;
    }
    setBusy(true);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setHelp('تعذّر فتح نافذة التثبيت. جرّب خيار «تثبيت التطبيق» من قائمة المتصفح.');
    } finally {
      setPrompt(null);
      setBusy(false);
    }
  };

  if (installed) return null;

  return (
    <div className="absolute left-4 top-6 sm:left-6 sm:top-8 z-10">
      <button
        type="button"
        onClick={install}
        disabled={busy}
        aria-describedby={help ? helpId : undefined}
        className="flex w-24 sm:w-auto flex-col sm:flex-row items-center justify-center gap-1 rounded-xl border border-border bg-secondary px-2 py-2 text-xs font-bold text-secondary-foreground shadow-sm transition hover:bg-accent disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{busy ? 'جاري التثبيت...' : 'تنزيل التطبيق'}</span>
      </button>
      {help && (
        <div id={helpId} role="status" className="absolute left-0 top-full mt-2 w-60 max-w-[calc(100vw-5rem)] rounded-xl border border-border bg-popover p-3 text-sm leading-relaxed text-popover-foreground shadow-lg">
          <button type="button" aria-label="إغلاق إرشادات التثبيت" onClick={() => setHelp('')} className="mb-1 flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          {help}
        </div>
      )}
    </div>
  );
}