import type { CloudDropConfig, CloudDropFile, CloudDropInstance, CloudDropEvents, ValidationResult, UploadResponse } from '../types.js'
import css from '../ui/styles.css?inline'

const STYLE_ID = 'clouddrop-styles'

/** Adds the default styles to the page once, so the default UI works without importing a stylesheet. */
function injectStyles(doc: Document): void {
  if (doc.getElementById(STYLE_ID)) return
  const style = doc.createElement('style')
  style.id = STYLE_ID
  style.textContent = css
  doc.head.appendChild(style)
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function validateFile(file: File, config: Pick<CloudDropConfig, 'accept' | 'maxSize'>): ValidationResult {
  if (config.maxSize !== undefined && file.size > config.maxSize) {
    return { valid: false, error: `File is larger than the maximum of ${formatFileSize(config.maxSize)}` }
  }
  if (config.accept && config.accept.length > 0) {
    const name = file.name.toLowerCase()
    const type = file.type.toLowerCase()
    const ok = config.accept.some((raw) => {
      const a = raw.trim().toLowerCase()
      if (a === '*' || a === '*/*') return true
      if (a.startsWith('.')) return name.endsWith(a)
      if (a.endsWith('/*')) return type.startsWith(a.slice(0, -1))
      return type === a
    })
    if (!ok) return { valid: false, error: `File type ${file.type || 'unknown'} is not accepted` }
  }
  return { valid: true }
}

class CancelledError extends Error {}

export class CloudDropUploader implements CloudDropInstance {
  public element: HTMLElement
  public files: CloudDropFile[] = []
  public config: CloudDropConfig
  private events: CloudDropEvents
  private fileIdCounter = 0
  private input: HTMLInputElement | null = null
  private controllers = new Map<string, AbortController>()

  constructor(config: CloudDropConfig, events: CloudDropEvents = {}) {
    this.config = { ...config }
    this.events = events
    this.element = this.createUploaderElement()
    this.setupEventListeners()
  }

  private createUploaderElement(): HTMLElement {
    const container = document.createElement('div')
    container.className = `clouddrop-uploader ${this.config.className || ''}`.trim()

    if (this.config.showUI !== false) {
      injectStyles(document)
      container.innerHTML = this.getDefaultHTML()
    }

    // a hidden input is always present so browse() works with a custom UI too
    let input = container.querySelector<HTMLInputElement>('.clouddrop-input')
    if (!input) {
      input = document.createElement('input')
      input.type = 'file'
      input.className = 'clouddrop-input'
      input.hidden = true
      if (this.config.multiple) input.multiple = true
      if (this.config.accept?.length) input.accept = this.config.accept.join(',')
      container.appendChild(input)
    }
    this.input = input
    return container
  }

  private getDefaultHTML(): string {
    const accept = this.config.accept?.length ? ` accept="${escapeHtml(this.config.accept.join(','))}"` : ''
    return `
      <div class="clouddrop-dropzone" role="button" tabindex="0" aria-label="Choose files to upload">
        <div class="clouddrop-content">
          <div class="clouddrop-icon" aria-hidden="true">📁</div>
          <p class="clouddrop-text">Drag & drop ${this.config.multiple ? 'files' : 'a file'} here or click to browse</p>
          <input type="file" class="clouddrop-input" tabindex="-1"${this.config.multiple ? ' multiple' : ''}${accept} />
        </div>
      </div>
      <div class="clouddrop-files" aria-live="polite"></div>
    `
  }

  private setupEventListeners(): void {
    this.input?.addEventListener('change', this.handleFileSelect)
    this.input?.addEventListener('click', (e) => e.stopPropagation())

    const dropzone = this.element.querySelector<HTMLElement>('.clouddrop-dropzone')
    if (dropzone) {
      dropzone.addEventListener('dragover', this.handleDragOver)
      dropzone.addEventListener('dragleave', this.handleDragLeave)
      dropzone.addEventListener('drop', this.handleDrop)
      dropzone.addEventListener('click', () => this.browse())
      dropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          this.browse()
        }
      })
    }
    this.element.addEventListener('click', this.handleFileAction)
  }

  private handleDragOver = (e: DragEvent): void => {
    e.preventDefault()
    e.stopPropagation()
    this.element.classList.add('clouddrop-dragover')
  }

  private handleDragLeave = (e: DragEvent): void => {
    e.preventDefault()
    e.stopPropagation()
    // moving onto a child element also fires dragleave; only react when the pointer really left the zone
    if (e.relatedTarget instanceof Node && (e.currentTarget as Node).contains(e.relatedTarget)) return
    this.element.classList.remove('clouddrop-dragover')
  }

  private handleDrop = (e: DragEvent): void => {
    e.preventDefault()
    e.stopPropagation()
    this.element.classList.remove('clouddrop-dragover')
    const files = e.dataTransfer?.files
    if (files?.length) this.addFiles(files)
  }

  private handleFileSelect = (e: Event): void => {
    const target = e.target as HTMLInputElement
    if (target.files?.length) this.addFiles(target.files)
    target.value = '' // picking the same file again fires change again
  }

  private handleFileAction = (e: Event): void => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
    const fileItem = target?.closest<HTMLElement>('.clouddrop-file-item')
    const fileId = fileItem?.getAttribute('data-file-id')
    if (!target || !fileId) return
    switch (target.getAttribute('data-action')) {
      case 'upload':
        void this.uploadFile(fileId)
        break
      case 'cancel':
        this.cancelUpload(fileId)
        break
      case 'remove':
        this.removeFile(fileId)
        break
    }
  }

  public browse(): void {
    this.input?.click()
  }

  public addFiles(files: FileList | File[]): void {
    let list = Array.from(files)
    if (!list.length) return
    if (!this.config.multiple) {
      list = list.slice(0, 1)
      // single-file mode: the new file replaces the current one
      for (const f of [...this.files]) this.removeFile(f.id)
    }

    const added: CloudDropFile[] = []
    for (const file of list) {
      const item: CloudDropFile = {
        id: `file-${++this.fileIdCounter}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        progress: 0,
        status: 'pending',
      }
      const validation = validateFile(file, this.config)
      if (!validation.valid) {
        // rejected files are listed with their reason so the user sees why, and are never uploaded
        item.status = 'error'
        item.error = validation.error || 'Invalid file'
      }
      this.files.push(item)
      added.push(item)
    }

    this.events.onFilesAdded?.(added)
    for (const item of added) if (item.status === 'error') this.events.onError?.(item, item.error!)
    this.changed()

    if (this.config.autoUpload) {
      for (const item of added) if (item.status === 'pending') void this.uploadFile(item.id)
    }
  }

  public removeFile(fileId: string): void {
    const index = this.files.findIndex((f) => f.id === fileId)
    if (index === -1) return
    const file = this.files[index]
    if (file.status === 'uploading') this.cancelUpload(fileId)
    this.files.splice(index, 1)
    this.events.onFilesRemoved?.([file])
    this.changed()
  }

  public async uploadFile(fileId: string): Promise<void> {
    const file = this.files.find((f) => f.id === fileId)
    // a file rejected by validation stays rejected; a failed or cancelled upload can be retried
    if (!file || file.status === 'uploading' || file.status === 'completed') return
    if (file.status === 'error' && !validateFile(file.file, this.config).valid) return

    const controller = new AbortController()
    this.controllers.set(fileId, controller)
    file.status = 'uploading'
    file.progress = 0
    file.error = undefined
    this.events.onStart?.(file)
    this.changed()

    try {
      const response = await this.performUpload(file, controller.signal)
      file.status = 'completed'
      file.progress = 100
      file.url = response.url
      file.response = response.data
      this.events.onComplete?.(file, response.url)
    } catch (error) {
      if (error instanceof CancelledError) return // cancelUpload already updated the file
      file.status = 'error'
      file.error = error instanceof Error ? error.message : 'Upload failed'
      this.events.onError?.(file, file.error)
    } finally {
      if (this.controllers.get(fileId) === controller) this.controllers.delete(fileId)
    }
    this.changed()
  }

  public async uploadAll(): Promise<void> {
    const pending = this.files.filter((f) => f.status === 'pending' || f.status === 'cancelled')
    await Promise.all(pending.map((f) => this.uploadFile(f.id)))
  }

  private async performUpload(file: CloudDropFile, signal: AbortSignal): Promise<UploadResponse> {
    const endpoint = typeof this.config.endpoint === 'function' ? await this.config.endpoint(file.file) : this.config.endpoint
    if (signal.aborted) throw new CancelledError('Upload cancelled')
    const method = this.config.method ?? 'POST'

    let body: Document | XMLHttpRequestBodyInit
    if (method === 'PUT') {
      body = file.file
    } else {
      const formData = new FormData()
      formData.append(this.config.fieldName ?? 'file', file.file)
      for (const [key, value] of Object.entries(this.config.formData ?? {})) formData.append(key, value)
      body = formData
    }

    return new Promise<UploadResponse>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.upload.addEventListener('progress', (e) => {
        if (!e.lengthComputable || file.status !== 'uploading') return
        const progress = Math.round((e.loaded / e.total) * 100)
        if (progress === file.progress) return
        file.progress = progress
        this.events.onProgress?.(file, progress)
        this.changed()
      })
      xhr.addEventListener('load', () => {
        if (xhr.status < 200 || xhr.status >= 300) {
          reject(new Error(`Upload failed: HTTP ${xhr.status}${xhr.statusText ? ` ${xhr.statusText}` : ''}`))
          return
        }
        const text = xhr.responseText
        let data: unknown = text
        let url: string | undefined
        try {
          data = JSON.parse(text)
          const d = data as Record<string, unknown>
          const found = d && typeof d === 'object' ? d.url ?? d.location ?? d.Location ?? d.fileUrl : undefined
          url = typeof found === 'string' ? found : undefined
        } catch {
          if (/^(https?:)?\/\/|^\//.test(text.trim())) url = text.trim()
        }
        // a presigned PUT answers with an empty body: the file lives at the URL without its signature
        if (!url && method === 'PUT') url = endpoint.split('?')[0]
        resolve({ success: true, url, data })
      })
      xhr.addEventListener('error', () => reject(new Error('Network error')))
      xhr.addEventListener('abort', () => reject(new CancelledError('Upload cancelled')))
      signal.addEventListener('abort', () => xhr.abort(), { once: true })

      xhr.open(method, endpoint)
      xhr.withCredentials = !!this.config.withCredentials
      for (const [key, value] of Object.entries(this.config.headers ?? {})) xhr.setRequestHeader(key, value)
      if (method === 'PUT' && file.type && !this.hasHeader('content-type')) xhr.setRequestHeader('Content-Type', file.type)
      xhr.send(body)
    })
  }

  private hasHeader(name: string): boolean {
    return Object.keys(this.config.headers ?? {}).some((k) => k.toLowerCase() === name)
  }

  public cancelUpload(fileId: string): void {
    const file = this.files.find((f) => f.id === fileId)
    if (!file || file.status !== 'uploading') return
    file.status = 'cancelled'
    file.progress = 0
    this.controllers.get(fileId)?.abort()
    this.controllers.delete(fileId)
    this.events.onCancel?.(file)
    this.changed()
  }

  public cancelAll(): void {
    for (const file of [...this.files]) if (file.status === 'uploading') this.cancelUpload(file.id)
  }

  private changed(): void {
    this.updateUI()
    this.events.onChange?.(this.files)
  }

  private updateUI(): void {
    const container = this.element.querySelector('.clouddrop-files')
    if (container) container.innerHTML = this.files.map((f) => this.renderFileItem(f)).join('')
  }

  private renderFileItem(file: CloudDropFile): string {
    const progressBar =
      file.status === 'uploading'
        ? `<div class="clouddrop-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${file.progress}"><div class="clouddrop-progress-bar" style="width: ${file.progress}%"></div></div>`
        : ''
    const canUpload = file.status === 'pending' || file.status === 'cancelled' || (file.status === 'error' && validateFile(file.file, this.config).valid)
    const name = escapeHtml(file.name)
    return `
      <div class="clouddrop-file-item clouddrop-status-${file.status}" data-file-id="${escapeHtml(file.id)}">
        <div class="clouddrop-file-info">
          <span class="clouddrop-file-icon" aria-hidden="true">${this.getStatusIcon(file.status)}</span>
          <div class="clouddrop-file-details">
            <div class="clouddrop-file-name">${name}</div>
            <div class="clouddrop-file-size">${formatFileSize(file.size)}</div>
          </div>
        </div>
        <div class="clouddrop-file-actions">
          ${canUpload ? `<button type="button" class="clouddrop-upload-btn" data-action="upload">${file.status === 'pending' ? 'Upload' : 'Retry'}</button>` : ''}
          ${file.status === 'uploading' ? `<button type="button" class="clouddrop-cancel-btn" data-action="cancel">Cancel</button>` : ''}
          <button type="button" class="clouddrop-remove-btn" data-action="remove" aria-label="Remove ${name}">×</button>
        </div>
        ${progressBar}
        ${file.error ? `<div class="clouddrop-error" role="alert">${escapeHtml(file.error)}</div>` : ''}
      </div>
    `
  }

  private getStatusIcon(status: CloudDropFile['status']): string {
    switch (status) {
      case 'pending': return '⏳'
      case 'uploading': return '⬆️'
      case 'completed': return '✅'
      case 'error': return '❌'
      case 'cancelled': return '⏹️'
      default: return '📄'
    }
  }

  public destroy(): void {
    this.cancelAll()
    this.element.remove()
    this.files = []
  }
}
