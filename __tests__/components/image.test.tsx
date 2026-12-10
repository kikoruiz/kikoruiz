import type {ComponentProps} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {flushSync} from 'react-dom'
import {createRoot} from 'react-dom/client'
import Image from 'components/image'

// `next/image` is only the `<img>` here: what is under test is what `Image`
// does with the events that element fires.
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    className,
    onLoad,
    onTransitionEnd,
    onTransitionCancel
  }: ComponentProps<'img'>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      onLoad={onLoad}
      onTransitionEnd={onTransitionEnd}
      onTransitionCancel={onTransitionCancel}
    />
  )
}))
vi.mock('next/router', () => ({
  useRouter: () => ({push: () => {}, pathname: '/', query: {}})
}))

type ImageProps = Parameters<typeof Image>[0]

function mount(initialProps: Partial<ImageProps> = {}) {
  const container = document.createElement('div')
  const root = createRoot(container)
  // `flushSync` commits right away and, unlike `act`, exists in every build
  // of React, the production one included.
  const render = (props: Partial<ImageProps> = {}) =>
    flushSync(() =>
      root.render(
        <Image
          src="/pictures/one.jpg"
          alt="One"
          sizes="100vw"
          fallbackStyle={{backgroundColor: 'red'}}
          {...initialProps}
          {...props}
        />
      )
    )

  render()

  return {
    render,
    getPhoto: () => container.querySelector('img'),
    getPlaceholder: () =>
      container.querySelector<HTMLElement>('div[aria-hidden]'),
    isPlaceholderGone: () =>
      container.querySelector('div[aria-hidden]').classList.contains('hidden'),
    fire: (event: Event) =>
      flushSync(() => container.querySelector('img').dispatchEvent(event)),
    unmount: () => flushSync(() => root.unmount())
  }
}

function transition(type: string, propertyName: string) {
  const event = new Event(type, {bubbles: true})

  Object.defineProperty(event, 'propertyName', {value: propertyName})

  return event
}

const load = () => new Event('load')

describe('Image placeholder', () => {
  it('shows the placeholder until the photo is on screen, not only loaded', () => {
    const image = mount()

    expect(image.isPlaceholderGone()).toBe(false)

    image.fire(load())

    // The photo is loaded but still fading in: the tile would be empty without
    // the placeholder under it.
    expect(image.getPhoto().className).toContain('opacity-100')
    expect(image.isPlaceholderGone()).toBe(false)

    image.fire(transition('transitionend', 'opacity'))

    expect(image.isPlaceholderGone()).toBe(true)
    image.unmount()
  })

  it('is not given a layer of its own, which WebKit leaves unpainted inside CSS columns', () => {
    const image = mount()

    expect(image.getPlaceholder().style.backgroundColor).toBe('red')
    expect(image.getPlaceholder().style.transform).toBe('')
    image.unmount()
  })

  it('ignores the end of any transition but the fade', () => {
    const image = mount()

    image.fire(load())
    image.fire(transition('transitionend', 'transform'))

    expect(image.isPlaceholderGone()).toBe(false)
    image.unmount()
  })

  it('counts a cancelled fade as finished', () => {
    const image = mount()

    image.fire(load())
    image.fire(transition('transitioncancel', 'opacity'))

    expect(image.isPlaceholderGone()).toBe(true)
    image.unmount()
  })

  it('drops the placeholder as soon as a preloaded photo loads', () => {
    const image = mount({needsPreload: true})

    // Preloaded photos are opaque from the server's markup, so they never fade
    // and there is no transition to wait for.
    expect(image.getPhoto().className).toContain('opacity-100')
    expect(image.isPlaceholderGone()).toBe(false)

    image.fire(load())

    expect(image.isPlaceholderGone()).toBe(true)
    image.unmount()
  })

  it('keeps the placeholder while the photo is hidden', () => {
    const image = mount({isHidden: true})

    image.fire(load())
    image.fire(transition('transitionend', 'opacity'))

    expect(image.getPhoto().className).toContain('opacity-0')
    expect(image.isPlaceholderGone()).toBe(false)
    image.unmount()
  })

  it('covers the fade-in again when a hidden photo is shown once more', () => {
    const image = mount()

    image.fire(load())
    image.fire(transition('transitionend', 'opacity'))
    expect(image.isPlaceholderGone()).toBe(true)

    image.render({isHidden: true})
    expect(image.isPlaceholderGone()).toBe(false)
    image.fire(transition('transitionend', 'opacity'))

    // Showing it again fades it in from nothing, so the placeholder has to be
    // back under it until that fade is over.
    image.render({isHidden: false})
    expect(image.getPhoto().className).toContain('opacity-100')
    expect(image.isPlaceholderGone()).toBe(false)

    image.fire(transition('transitionend', 'opacity'))

    expect(image.isPlaceholderGone()).toBe(true)
    image.unmount()
  })
})
