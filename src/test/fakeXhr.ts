// A controllable stand-in for XMLHttpRequest: tests decide when progress, success, failure happen.
type Listener = (e: { lengthComputable: boolean; loaded: number; total: number }) => void

export class FakeXhr {
  static last: FakeXhr | null = null
  static all: FakeXhr[] = []
  method = ''
  url = ''
  headers: Record<string, string> = {}
  body: unknown = null
  status = 0
  statusText = ''
  responseText = ''
  withCredentials = false
  aborted = false
  private listeners: Record<string, Listener[]> = {}
  upload = {
    listeners: [] as Listener[],
    addEventListener: (_type: string, fn: Listener) => this.upload.listeners.push(fn),
  }

  constructor() {
    FakeXhr.last = this
    FakeXhr.all.push(this)
  }
  addEventListener(type: string, fn: Listener) {
    this.listeners[type] ??= []
    this.listeners[type].push(fn)
  }
  open(method: string, url: string) {
    this.method = method
    this.url = url
  }
  setRequestHeader(k: string, v: string) {
    this.headers[k] = v
  }
  send(body: unknown) {
    this.body = body
  }
  abort() {
    this.aborted = true
    this.fire('abort')
  }
  progress(loaded: number, total: number) {
    for (const fn of this.upload.listeners) fn({ lengthComputable: true, loaded, total })
  }
  respond(status: number, text = '', statusText = '') {
    this.status = status
    this.statusText = statusText
    this.responseText = text
    this.fire('load')
  }
  fail() {
    this.fire('error')
  }
  private fire(type: string) {
    for (const fn of this.listeners[type] ?? []) fn({ lengthComputable: false, loaded: 0, total: 0 })
  }

  static install() {
    FakeXhr.last = null
    FakeXhr.all = []
    Object.assign(globalThis, { XMLHttpRequest: FakeXhr })
  }
}

/** lets queued promise callbacks run (the uploader awaits the endpoint before opening the request) */
export const flush = () => new Promise((r) => setTimeout(r, 0))
