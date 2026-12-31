import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// jsdom does not implement window.matchMedia. Default to matches: false
// (unrotated) and reset after each test so tests can override it per case.
function createMatchMedia(query: string): MediaQueryList {
  const listeners = new Set<EventListener>()
  return {
    matches: false,
    media: query,
    onchange: null,
    addEventListener: (_type: string, listener: EventListener) => {
      listeners.add(listener)
    },
    removeEventListener: (_type: string, listener: EventListener) => {
      listeners.delete(listener)
    },
    addListener: (listener: EventListener) => {
      listeners.add(listener)
    },
    removeListener: (listener: EventListener) => {
      listeners.delete(listener)
    },
    dispatchEvent: (event: Event) => {
      listeners.forEach((listener) => listener(event))
      return true
    },
  } as MediaQueryList
}

window.matchMedia = (query: string) => createMatchMedia(query)

afterEach(() => {
  window.matchMedia = (query: string) => createMatchMedia(query)
})

// jsdom does not implement ImageData; provide a minimal constructor for canvas
// blit tests that mock the 2D context.
if (typeof globalThis.ImageData === 'undefined') {
  class ImageDataStub {
    readonly data: Uint8ClampedArray
    readonly width: number
    readonly height: number

    constructor(
      dataOrWidth: Uint8ClampedArray | number,
      widthOrHeight: number,
      height?: number,
    ) {
      if (typeof dataOrWidth === 'number') {
        this.width = dataOrWidth
        this.height = widthOrHeight
        this.data = new Uint8ClampedArray(dataOrWidth * widthOrHeight * 4)
      } else {
        this.data = dataOrWidth
        this.width = widthOrHeight
        this.height = height ?? dataOrWidth.length / (4 * widthOrHeight)
      }
    }
  }

  globalThis.ImageData = ImageDataStub as typeof ImageData
}
