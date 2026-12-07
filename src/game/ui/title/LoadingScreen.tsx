import { Spinner } from '@/ui/Spinner';
import { Crest } from './theme';
import { Div, P } from '@/ui/web';

export function LoadingScreen({ message, overlay = false }: { message: string; overlay?: boolean }) {
  return (
    <Div
      className={`${overlay ? 'absolute inset-0 z-50' : 'relative h-full w-full'} flex flex-col items-center justify-center gap-5 bg-[radial-gradient(120%_70%_at_50%_30%,#25448f_0%,#152856_50%,#081127_100%)] text-center`}
      aria-live="polite"
    >
      <Div className="relative items-center justify-center h-28 w-28">
        <Spinner size={112} className="border-[3px] border-gold-400/15 border-t-gold-300" />
        <Crest size={58} />
      </Div>
      <Div>
        <P className="font-display text-2xl font-bold tracking-wide text-gold-200">Halwick</P>
        <P className="mt-1 px-8 text-sm font-semibold text-parchment-300">{message}</P>
      </Div>
    </Div>
  );
}
