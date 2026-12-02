import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, StrictMode, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { CloudDrop, useCloudDrop } from './index'
import { FakeXhr, flush } from '../test/fakeXhr'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const file = (name: string) => new File(['hello'], name, { type: 'text/plain' })
let host: HTMLDivElement
let root: Root

beforeEach(() => {
  FakeXhr.install()
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

const render = (ui: React.ReactNode) => act(() => root.render(<StrictMode>{ui}</StrictMode>))

describe('<CloudDrop />', () => {
  it('shows the default drop zone', () => {
    render(<CloudDrop endpoint="/u" />)
    expect(host.querySelectorAll('.clouddrop-dropzone')).toHaveLength(1)
  })

  it('calls event handlers passed as props', async () => {
    const onFilesAdded = vi.fn()
    const onComplete = vi.fn()
    render(<CloudDrop endpoint="/u" autoUpload onFilesAdded={onFilesAdded} onComplete={onComplete} />)
    const input = host.querySelector<HTMLInputElement>('input[type=file]')!
    Object.defineProperty(input, 'files', { value: [file('a.txt')], configurable: true })
    await act(async () => {
      input.dispatchEvent(new Event('change'))
      await flush()
    })
    expect(onFilesAdded).toHaveBeenCalledOnce()
    await act(async () => FakeXhr.last!.respond(200, '{"url":"/files/a.txt"}'))
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ name: 'a.txt' }), '/files/a.txt')
  })

  it('keeps its files when the parent re-renders with a new accept array', async () => {
    let bump!: () => void
    function Parent() {
      const [n, setN] = useState(0)
      bump = () => setN(n + 1)
      return (
        <CloudDrop endpoint="/u" multiple accept={['text/plain']}>
          {({ files, addFiles }) => (
            <div>
              <button id="add" onClick={() => addFiles([file(`f${n}.txt`)])} />
              <ul>{files.map((f) => <li key={f.id}>{f.name}</li>)}</ul>
            </div>
          )}
        </CloudDrop>
      )
    }
    render(<Parent />)
    await act(async () => host.querySelector<HTMLButtonElement>('#add')!.click())
    await act(async () => bump())
    await act(async () => host.querySelector<HTMLButtonElement>('#add')!.click())
    expect([...host.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['f0.txt', 'f1.txt'])
    expect(host.querySelector('.clouddrop-dropzone')).toBeNull() // custom UI replaces the default one
  })

  it('render props report upload state and drive the uploader', async () => {
    render(
      <CloudDrop endpoint="/u">
        {({ files, addFiles, uploadAll, isUploading }) => (
          <div>
            <button id="add" onClick={() => addFiles([file('a.txt')])} />
            <button id="go" onClick={() => void uploadAll()} />
            <span id="state">{isUploading ? 'busy' : 'idle'}:{files.map((f) => `${f.name}=${f.status}/${f.progress}`).join(',')}</span>
          </div>
        )}
      </CloudDrop>,
    )
    const state = () => host.querySelector('#state')!.textContent
    await act(async () => host.querySelector<HTMLButtonElement>('#add')!.click())
    expect(state()).toBe('idle:a.txt=pending/0')
    await act(async () => {
      host.querySelector<HTMLButtonElement>('#go')!.click()
      await flush()
    })
    await act(async () => FakeXhr.last!.progress(1, 4))
    expect(state()).toBe('busy:a.txt=uploading/25')
    await act(async () => FakeXhr.last!.respond(200, '{}'))
    expect(state()).toBe('idle:a.txt=completed/100')
  })
})

describe('useCloudDrop', () => {
  it('uses the latest endpoint and handlers without recreating the uploader', async () => {
    const seen: string[] = []
    let api!: ReturnType<typeof useCloudDrop>
    function Comp({ endpoint, tag }: { endpoint: string; tag: string }) {
      api = useCloudDrop({ endpoint, onStart: () => seen.push(tag) })
      return null
    }
    render(<Comp endpoint="/one" tag="first" />)
    const before = api.uploader
    render(<Comp endpoint="/two" tag="second" />)
    expect(api.uploader).toBe(before)
    await act(async () => api.addFiles([file('a.txt')]))
    await act(async () => {
      void api.uploadFile(api.files[0].id)
      await flush()
    })
    expect(FakeXhr.last!.url).toBe('/two')
    expect(seen).toEqual(['second'])
  })
})
