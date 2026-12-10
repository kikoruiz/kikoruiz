import {
  useState,
  CSSProperties,
  forwardRef,
  type JSX,
  type MouseEvent,
  type TransitionEvent
} from 'react'
import Link from 'next/link'
import {useRouter} from 'next/router'
import NextImage from 'next/image'
import {getAspectRatioClassName} from 'lib/utils'
import {ImageFallbackStyle} from 'types/gallery'

interface ImageProps {
  src: string
  url?: string
  shallowUrl?: string
  alt: string
  className?: string
  style?: CSSProperties
  aspectRatio?: string
  objectFit?: 'cover' | 'contain'
  sizes: string
  needsPreload?: boolean
  isLazy?: boolean
  fallbackStyle: ImageFallbackStyle | object
  isRounded?: boolean
  isFullRounded?: boolean
  isHidden?: boolean
  scrollToTop?: boolean
  onLoad?: () => void
  children?: JSX.Element
}

function Image(
  {
    src,
    url,
    shallowUrl,
    alt,
    className = '',
    style = {},
    aspectRatio,
    objectFit = 'cover',
    sizes,
    needsPreload,
    isLazy = true,
    fallbackStyle,
    isRounded,
    isFullRounded,
    isHidden = false,
    scrollToTop = false,
    onLoad = () => {},
    children
  }: ImageProps,
  ref
) {
  const isLink = Boolean(url)
  const router = useRouter()
  const {push, pathname, query} = router
  const [isLoaded, setIsLoaded] = useState(false)
  // The placeholder stays under the photo until the photo has faded in. Taking
  // it away as soon as the photo loaded left the tile empty for the whole fade.
  const [hasFadedIn, setHasFadedIn] = useState(false)
  const wrapperClassName = `relative${isRounded ? ' rounded-sm' : ''}`
  const isFullSize = sizes === '100vw'
  // What is preloaded is what the page is about to paint first, so it is
  // visible from the server's markup: waiting for the JavaScript to say it has
  // loaded keeps it transparent, and that is not painted as far as the browser
  // is concerned, which puts the largest paint after the hydration.
  const isShown = (isLoaded || needsPreload) && !isHidden
  const imageStyle = {
    ...style,
    ...(isRounded || isFullRounded
      ? {
          WebkitMaskImage: '-webkit-radial-gradient(white, black)'
        }
      : {})
  }

  function handleImageLoad() {
    setIsLoaded(true)
    // A preloaded photo is already opaque, so it never fades and has nothing to
    // wait for.
    if (needsPreload) setHasFadedIn(true)
    onLoad()
  }

  // The fade is the only transition on the photo, and where it ends is what the
  // photo is now: shown after a fade-in, hidden after a fade-out. One that is
  // cancelled, because the tile got hidden halfway, jumps to that same end, so
  // it counts as finished too and the placeholder does not outstay it. The
  // property is read from the native event because React only gives the end of
  // a transition its own event type, and the cancelled one has no property.
  function handleTransitionEnd(event: TransitionEvent<HTMLImageElement>) {
    if (event.nativeEvent.propertyName === 'opacity') setHasFadedIn(isShown)
  }

  // The link points at the picture's own page so crawlers get a real URL, while
  // a plain click opens the viewer over the current one and masks the address
  // bar with that same URL. Modified clicks are left alone, so opening in a new
  // tab lands on the page itself.
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    event.preventDefault()
    // Pushing the literal pathname made the dev server request a page chunk
    // named after it (e.g. "nocturnas.js" instead of the already loaded
    // "[slug].js"), 404 on that, and fall back to a full navigation. Pushing
    // the route object instead targets the mounted page directly, so there is
    // nothing to resolve and nothing to fall back from.
    const [, search] = shallowUrl.split('?')
    push(
      {
        pathname,
        query: {...query, ...Object.fromEntries(new URLSearchParams(search))}
      },
      url,
      {shallow: true, scroll: false}
    )
  }

  const content = (
    <>
      <div
        aria-hidden
        className={`absolute inset-0 -z-10 h-full w-full ${
          isFullSize ? 'blur-3xl' : 'blur-2xl'
        }${hasFadedIn && !isHidden ? ' hidden' : ''}${isFullRounded ? ' rounded-full' : ''}`}
        // No `transform: translate3d(0, 0, 0)` here to force a layer: WebKit
        // does not paint a layer of its own inside CSS columns past the first,
        // which left every placeholder outside the first column as an empty gap.
        style={fallbackStyle as CSSProperties}
      />

      <NextImage
        ref={ref}
        src={src}
        alt={alt}
        className={`${objectFit === 'contain' ? 'object-contain' : 'object-cover'} transition-opacity duration-300 ${isShown ? 'opacity-100' : 'opacity-0'}`}
        preload={needsPreload}
        fetchPriority={needsPreload ? 'high' : undefined}
        loading={isLazy && !needsPreload ? 'lazy' : 'eager'}
        onLoad={handleImageLoad}
        onTransitionEnd={handleTransitionEnd}
        onTransitionCancel={handleTransitionEnd}
        sizes={sizes}
        fill
      />

      {children}
    </>
  )
  const aspectRatioClassName = getAspectRatioClassName(aspectRatio)
  const aspectClassName = aspectRatioClassName ? ` ${aspectRatioClassName}` : ''

  return isLink ? (
    <Link
      href={url}
      title={alt}
      className={`${
        className ? `${className} ` : ''
      }${wrapperClassName}${aspectClassName}`}
      style={imageStyle}
      scroll={scrollToTop}
      {...(shallowUrl && {onClick: handleClick, prefetch: false})}
    >
      {content}
    </Link>
  ) : (
    <figure
      className={`${
        className ? `${className} ` : ''
      }${wrapperClassName}${aspectClassName}`}
      style={imageStyle}
    >
      {content}
    </figure>
  )
}

export default forwardRef<HTMLImageElement, ImageProps>(Image)

Image.displayName = 'Image'
