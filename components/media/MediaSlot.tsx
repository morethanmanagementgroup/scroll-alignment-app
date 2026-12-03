import Image from 'next/image'
import { Ratio } from '@/lib/media/assets'
import { getMediaAsset } from '@/lib/media/server'
import { IS_PREVIEW } from '@/lib/launch/config'

const RATIO_CLASS: Record<Ratio, string> = {
  '21/9': 'aspect-[21/9]',
  '16/9': 'aspect-video',
  '4/5': 'aspect-[4/5]',
  '9/16': 'aspect-[9/16]',
  '3/4': 'aspect-[3/4]',
  '1/1': 'aspect-square',
}

const MOBILE_RATIO_CLASS: Record<Ratio, string> = {
  '21/9': 'max-md:aspect-[21/9]',
  '16/9': 'max-md:aspect-video',
  '4/5': 'max-md:aspect-[4/5]',
  '9/16': 'max-md:aspect-[9/16]',
  '3/4': 'max-md:aspect-[3/4]',
  '1/1': 'max-md:aspect-square',
}

interface Props {
  slot: string
  tone?: 'scroll' | 'brainz'
  /** Fill the parent instead of keeping the slot's ratio (for full-bleed heroes). */
  fill?: boolean
  priority?: boolean
  className?: string
  sizes?: string
}

/**
 * A replaceable image/video container. Renders the approved asset for
 * the slot, or a clearly labelled placeholder until one is approved.
 */
export default async function MediaSlot({ slot, tone = 'scroll', fill, priority, className = '', sizes = '100vw' }: Props) {
  const a = await getMediaAsset(slot)
  const shape = fill
    ? 'absolute inset-0'
    : `relative ${RATIO_CLASS[a.ratio]} ${a.mobileRatio ? MOBILE_RATIO_CLASS[a.mobileRatio] : ''}`
  const supplied = !!(a.src || a.videoSrc)
  const pending = supplied && !a.approved && IS_PREVIEW
  const ready = supplied && (a.approved || pending)

  if (!ready) {
    return (
      <div
        className={`${shape} overflow-hidden ${tone === 'brainz' ? 'placeholder-brainz' : 'placeholder-scroll'} ${className}`}
        role="img"
        aria-label={`${a.alt || 'Image'} (placeholder)`}
        data-slot={slot}
      >
        <div className="absolute inset-0 grain opacity-60" aria-hidden />
        <div className="absolute left-3 bottom-3 right-3 flex flex-wrap items-end justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em] opacity-70">
          <span>Placeholder · {a.ratio}{a.mobileRatio ? ` / ${a.mobileRatio} mobile` : ''}</span>
          <span className="truncate max-w-full">{a.assetName ?? slot}</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`${shape} overflow-hidden ${className}`} data-slot={slot}>
      {a.videoSrc ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: a.focal || 'center' }}
          src={a.videoSrc}
          poster={a.poster}
          autoPlay
          muted
          loop
          playsInline
          aria-label={a.alt}
        />
      ) : (
        <>
          {a.mobileSrc && (
            <Image src={a.mobileSrc} alt={a.alt} fill priority={priority} sizes="100vw" className="object-cover md:hidden" style={{ objectPosition: a.mobileFocal || a.focal || 'center' }} />
          )}
          <Image
            src={a.src!}
            alt={a.alt}
            fill
            priority={priority}
            sizes={sizes}
            className={`object-cover ${a.mobileSrc ? 'max-md:hidden' : ''} focal-img`}
            style={{ ['--focal' as string]: a.focal || 'center', ['--focal-m' as string]: a.mobileFocal || a.focal || 'center' }}
          />
        </>
      )}
      {pending && (
        <span className="absolute right-3 top-3 bg-amber-500/90 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-black">
          Pending approval · preview only
        </span>
      )}
      {a.conceptNote && (
        <span className="absolute left-3 top-3 bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-white/80">
          {a.conceptNote}
        </span>
      )}
    </div>
  )
}
