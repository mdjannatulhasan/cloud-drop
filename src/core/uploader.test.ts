import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createCloudDrop } from '../index'
import { escapeHtml, formatFileSize, validateFile } from './uploader'
import { FakeXhr, flush } from '../test/fakeXhr'

const file = (name: string, type = 'text/plain', size = 10) => new File(['x'.repeat(size)], name, { type })

beforeEach(() => {
  FakeXhr.install()
  document.head.innerHTML = ''
  document.body.innerHTML = ''
})

describe('validateFile', () => {
  it('checks size', () => {
    expect(validateFile(file('a.txt', 'text/plain', 20), { maxSize: 10 }).valid).toBe(false)
    expect(validateFile(file('a.txt', 'text/plain', 10), { maxSize: 10 }).valid).toBe(true)
  })
  it('accepts MIME types, wildcards and extensions, case-insensitively', () => {
    const accept = ['image/*', 'application/pdf', '.DOCX']
    expect(validateFile(file('a.png', 'image/png'), { accept }).valid).toBe(true)
    expect(validateFile(file('a.pdf', 'application/pdf'), { accept }).valid).toBe(true)
    expect(validateFile(file('Report.docx', ''), { accept }).valid).toBe(true)
    expect(validateFile(file('a.txt', 'text/plain'), { accept }).valid).toBe(false)
    expect(validateFile(file('a.svg', 'imagex/svg'), { accept: ['image/*'] }).valid).toBe(false)
    expect(validateFile(file('a.bin', ''), { accept: ['*/*'] }).valid).toBe(true)
  })
})

describe('helpers', () => {
  it('formats sizes', () => {
    expect(formatFileSize(0)).toBe('0 Bytes')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5 MB')
  })
  it('escapes HTML', () => {
    expect(escapeHtml(`<img src=x onerror="a('b')">&`)).toBe('&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;')
  })
})

describe('default UI', () => {
  it('injects its styles once', () => {
    createCloudDrop({ endpoint: '/u' })
    createCloudDrop({ endpoint: '/u' })
    expect(document.querySelectorAll('#clouddrop-styles')).toHaveLength(1)
  })

  it('does not run HTML from a file name', () => {
    const up = createCloudDrop({ endpoint: '/u', multiple: true })
    up.addFiles([file('<img src=x onerror="window.pwned=1">.png', 'image/png')])
    expect(up.element.querySelector('img')).toBeNull()
    expect(up.element.querySelector('.clouddrop-file-name')!.textContent).toBe('<img src=x onerror="window.pwned=1">.png')
  })

  it('upload, cancel and remove buttons work', async () => {
    const up = createCloudDrop({ endpoint: '/u' })
    up.addFiles([file('a.txt')])
    up.element.querySelector<HTMLButtonElement>('[data-action="upload"]')!.click()
    await flush()
    expect(up.files[0].status).toBe('uploading')
    up.element.querySelector<HTMLButtonElement>('[data-action="cancel"]')!.click()
    expect(up.files[0].status).toBe('cancelled')
    up.element.querySelector<HTMLButtonElement>('[data-action="remove"]')!.click()
    expect(up.files).toHaveLength(0)
  })

  it('renders no UI with showUI: false but browse() still opens a picker', () => {
    const up = createCloudDrop({ endpoint: '/u', showUI: false })
    expect(up.element.querySelector('.clouddrop-dropzone')).toBeNull()
    const input = up.element.querySelector<HTMLInputElement>('input[type=file]')!
    const click = vi.spyOn(input, 'click')
    up.browse()
    expect(click).toHaveBeenCalled()
  })
})

describe('adding files', () => {
  it('lists rejected files with their reason and reports them, never uploads them', async () => {
    const onError = vi.fn()
    const up = createCloudDrop({ endpoint: '/u', maxSize: 5, multiple: true, autoUpload: true }, { onError })
    up.addFiles([file('big.txt', 'text/plain', 50)])
    expect(up.files[0].status).toBe('error')
    expect(onError).toHaveBeenCalledWith(up.files[0], expect.stringContaining('larger'))
    await up.uploadFile(up.files[0].id)
    expect(FakeXhr.all).toHaveLength(0)
    expect(up.element.querySelector('.clouddrop-error')!.textContent).toContain('larger')
  })

  it('in single-file mode a new file replaces the current one', () => {
    const onFilesRemoved = vi.fn()
    const up = createCloudDrop({ endpoint: '/u' }, { onFilesRemoved })
    up.addFiles([file('a.txt')])
    up.addFiles([file('b.txt'), file('c.txt')])
    expect(up.files.map((f) => f.name)).toEqual(['b.txt'])
    expect(onFilesRemoved).toHaveBeenCalledTimes(1)
  })

  it('autoUpload starts uploads immediately', async () => {
    const up = createCloudDrop({ endpoint: '/u', autoUpload: true, multiple: true })
    up.addFiles([file('a.txt'), file('b.txt')])
    await flush()
    expect(FakeXhr.all).toHaveLength(2)
  })
})

describe('uploading', () => {
  it('POSTs multipart form data with extra fields and headers, and reports progress and the URL', async () => {
    const events = { onStart: vi.fn(), onProgress: vi.fn(), onComplete: vi.fn(), onChange: vi.fn() }
    const up = createCloudDrop({ endpoint: '/api/upload', fieldName: 'doc', formData: { userId: '7' }, headers: { 'X-Token': 't' } }, events)
    up.addFiles([file('a.txt')])
    const done = up.uploadFile(up.files[0].id)
    await flush()
    const xhr = FakeXhr.last!
    expect(xhr.method).toBe('POST')
    expect(xhr.url).toBe('/api/upload')
    expect(xhr.headers['X-Token']).toBe('t')
    const body = xhr.body as FormData
    expect((body.get('doc') as File).name).toBe('a.txt')
    expect(body.get('userId')).toBe('7')
    xhr.progress(5, 10)
    expect(events.onProgress).toHaveBeenCalledWith(up.files[0], 50)
    expect(up.element.querySelector('[role=progressbar]')!.getAttribute('aria-valuenow')).toBe('50')
    xhr.respond(200, JSON.stringify({ url: 'https://cdn/a.txt', id: 1 }))
    await done
    expect(up.files[0]).toMatchObject({ status: 'completed', progress: 100, url: 'https://cdn/a.txt', response: { url: 'https://cdn/a.txt', id: 1 } })
    expect(events.onStart).toHaveBeenCalledOnce()
    expect(events.onComplete).toHaveBeenCalledWith(up.files[0], 'https://cdn/a.txt')
    expect(events.onChange).toHaveBeenCalled()
  })

  it('PUTs the raw file to a presigned URL from an async endpoint function', async () => {
    const endpoint = vi.fn(async (f: File) => `https://bucket.s3.amazonaws.com/${f.name}?X-Amz-Signature=abc`)
    const up = createCloudDrop({ endpoint, method: 'PUT' })
    up.addFiles([file('photo.png', 'image/png')])
    const done = up.uploadFile(up.files[0].id)
    await flush()
    const xhr = FakeXhr.last!
    expect(endpoint).toHaveBeenCalledWith(up.files[0].file)
    expect(xhr.method).toBe('PUT')
    expect(xhr.body).toBe(up.files[0].file)
    expect(xhr.headers['Content-Type']).toBe('image/png')
    xhr.respond(200, '')
    await done
    expect(up.files[0].url).toBe('https://bucket.s3.amazonaws.com/photo.png')
  })

  it('reports HTTP and network failures, and a failed upload can be retried', async () => {
    const onError = vi.fn()
    const up = createCloudDrop({ endpoint: '/u' }, { onError })
    up.addFiles([file('a.txt')])
    let done = up.uploadFile(up.files[0].id)
    await flush()
    FakeXhr.last!.respond(500, '', 'Server Error')
    await done
    expect(up.files[0]).toMatchObject({ status: 'error', error: 'Upload failed: HTTP 500 Server Error' })
    expect(up.element.querySelector('[data-action="upload"]')!.textContent).toBe('Retry')

    done = up.uploadFile(up.files[0].id)
    await flush()
    FakeXhr.last!.fail()
    await done
    expect(up.files[0].error).toBe('Network error')

    done = up.uploadFile(up.files[0].id)
    await flush()
    FakeXhr.last!.respond(201, 'ok')
    await done
    expect(up.files[0].status).toBe('completed')
    expect(onError).toHaveBeenCalledTimes(2)
  })

  it('cancel marks the file cancelled (not failed), and it can be uploaded again', async () => {
    const onError = vi.fn()
    const onCancel = vi.fn()
    const up = createCloudDrop({ endpoint: '/u' }, { onError, onCancel })
    up.addFiles([file('a.txt')])
    let done = up.uploadFile(up.files[0].id)
    await flush()
    const first = FakeXhr.last!
    up.cancelUpload(up.files[0].id)
    await done
    expect(first.aborted).toBe(true)
    expect(up.files[0].status).toBe('cancelled')
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onError).not.toHaveBeenCalled()

    done = up.uploadFile(up.files[0].id)
    await flush()
    const second = FakeXhr.last!
    expect(second).not.toBe(first)
    expect(second.aborted).toBe(false)
    second.respond(200, '{}')
    await done
    expect(up.files[0].status).toBe('completed')
  })

  it('cancelling while the presigned URL is being fetched sends nothing', async () => {
    let resolveUrl!: (u: string) => void
    const up = createCloudDrop({ endpoint: () => new Promise<string>((r) => (resolveUrl = r)), method: 'PUT' })
    up.addFiles([file('a.txt')])
    const done = up.uploadFile(up.files[0].id)
    up.cancelUpload(up.files[0].id)
    resolveUrl('https://x/a')
    await done
    expect(FakeXhr.all).toHaveLength(0)
    expect(up.files[0].status).toBe('cancelled')
  })

  it('uploadAll uploads pending files only', async () => {
    const up = createCloudDrop({ endpoint: '/u', multiple: true, maxSize: 20 })
    up.addFiles([file('a.txt'), file('b.txt'), file('big.txt', 'text/plain', 99)])
    const done = up.uploadAll()
    await flush()
    expect(FakeXhr.all).toHaveLength(2)
    FakeXhr.all.forEach((x) => x.respond(200, '{}'))
    await done
    expect(up.files.map((f) => f.status)).toEqual(['completed', 'completed', 'error'])
  })

  it('destroy cancels running uploads and removes the element', async () => {
    const up = createCloudDrop({ endpoint: '/u' })
    document.body.appendChild(up.element)
    up.addFiles([file('a.txt')])
    void up.uploadFile(up.files[0].id)
    await flush()
    up.destroy()
    expect(FakeXhr.last!.aborted).toBe(true)
    expect(document.querySelector('.clouddrop-uploader')).toBeNull()
  })
})
