import { CloudDropConfig, CloudDropFile, CloudDropInstance, CloudDropEvents, ValidationResult, UploadResponse } from '../types'
import '../ui/styles.css'

export class CloudDropUploader implements CloudDropInstance {
  public element: HTMLElement
  public files: CloudDropFile[] = []
  public config: CloudDropConfig
  private events: CloudDropEvents
  private fileIdCounter = 0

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
      container.innerHTML = this.getDefaultHTML()
    }
    
    return container
  }

  private getDefaultHTML(): string {
    return `
      <div class="clouddrop-dropzone">
        <div class="clouddrop-content">
          <div class="clouddrop-icon">📁</div>
          <p class="clouddrop-text">Drag & drop files here or click to browse</p>
          <input type="file" class="clouddrop-input" ${this.config.multiple ? 'multiple' : ''} 
                 ${this.config.accept ? `accept="${this.config.accept.join(',')}"` : ''} />
        </div>
      </div>
      <div class="clouddrop-files"></div>
    `
  }

  private setupEventListeners(): void {
    const dropzone = this.element.querySelector('.clouddrop-dropzone')
    const fileInput = this.element.querySelector('.clouddrop-input') as HTMLInputElement

    if (!dropzone || !fileInput) return

    // Drag and drop events
    dropzone.addEventListener('dragover', this.handleDragOver.bind(this) as EventListener)
    dropzone.addEventListener('dragleave', this.handleDragLeave.bind(this) as EventListener)
    dropzone.addEventListener('drop', this.handleDrop.bind(this) as EventListener)
    dropzone.addEventListener('click', () => fileInput.click())

    // File input change
    fileInput.addEventListener('change', this.handleFileSelect.bind(this))

    // Event delegation for file actions
    this.element.addEventListener('click', this.handleFileAction.bind(this))
  }

  private handleDragOver(e: DragEvent): void {
    e.preventDefault()
    e.stopPropagation()
    this.element.classList.add('clouddrop-dragover')
  }

  private handleDragLeave(e: DragEvent): void {
    e.preventDefault()
    e.stopPropagation()
    this.element.classList.remove('clouddrop-dragover')
  }

  private handleDrop(e: DragEvent): void {
    e.preventDefault()
    e.stopPropagation()
    this.element.classList.remove('clouddrop-dragover')
    
    const files = e.dataTransfer?.files
    if (files) {
      this.addFiles(files)
    }
  }

  private handleFileSelect(e: Event): void {
    const target = e.target as HTMLInputElement
    if (target.files) {
      this.addFiles(target.files)
    }
  }

  private handleFileAction(e: Event): void {
    const target = e.target as HTMLElement
    const action = target.getAttribute('data-action')
    const fileItem = target.closest('.clouddrop-file-item') as HTMLElement
    
    if (!action || !fileItem) return

    const fileId = fileItem.getAttribute('data-file-id')
    if (!fileId) return

    switch (action) {
      case 'upload':
        this.uploadFile(fileId)
        break
      case 'cancel':
        this.cancelUpload(fileId)
        break
      case 'remove':
        this.removeFile(fileId)
        break
    }
  }

  public addFiles(files: FileList | File[]): void {
    const fileArray = Array.from(files)
    const newFiles: CloudDropFile[] = []

    for (const file of fileArray) {
      const validation = this.validateFile(file)
      if (!validation.valid) {
        this.events.onError?.({} as CloudDropFile, validation.error || 'Invalid file')
        continue
      }

      const cloudDropFile: CloudDropFile = {
        id: `file-${++this.fileIdCounter}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        progress: 0,
        status: 'pending',
        abortController: new AbortController()
      }

      this.files.push(cloudDropFile)
      newFiles.push(cloudDropFile)
    }

    if (newFiles.length > 0) {
      this.events.onFilesAdded?.(newFiles)
      this.updateUI()
    }
  }

  private validateFile(file: File): ValidationResult {
    // Check file size
    if (this.config.maxSize && file.size > this.config.maxSize) {
      return {
        valid: false,
        error: `File size exceeds maximum allowed size of ${this.formatFileSize(this.config.maxSize)}`
      }
    }

    // Check file type
    if (this.config.accept && this.config.accept.length > 0) {
      const isAccepted = this.config.accept.some(acceptType => {
        if (acceptType.includes('*')) {
          return file.type.startsWith(acceptType.replace('*', ''))
        }
        if (acceptType.startsWith('.')) {
          return file.name.toLowerCase().endsWith(acceptType.toLowerCase())
        }
        return file.type === acceptType
      })

      if (!isAccepted) {
        return {
          valid: false,
          error: `File type ${file.type} is not accepted`
        }
      }
    }

    return { valid: true }
  }

  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  public removeFile(fileId: string): void {
    const fileIndex = this.files.findIndex(f => f.id === fileId)
    if (fileIndex === -1) return

    const file = this.files[fileIndex]
    
    // Cancel upload if in progress
    if (file.status === 'uploading') {
      this.cancelUpload(fileId)
    }

    this.files.splice(fileIndex, 1)
    this.events.onFilesRemoved?.([file])
    this.updateUI()
  }

  public async uploadFile(fileId: string): Promise<void> {
    const file = this.files.find(f => f.id === fileId)
    if (!file || file.status === 'uploading') return

    file.status = 'uploading'
    file.progress = 0
    this.events.onStart?.(file)
    this.updateUI()

    try {
      const response = await this.performUpload(file)
      
      if (response.success) {
        file.status = 'completed'
        file.progress = 100
        file.url = response.url
        this.events.onComplete?.(file, response.url)
      } else {
        throw new Error(response.error || 'Upload failed')
      }
    } catch (error) {
      file.status = 'error'
      file.error = error instanceof Error ? error.message : 'Upload failed'
      this.events.onError?.(file, file.error)
    }

    this.updateUI()
  }

  public async uploadAll(): Promise<void> {
    const pendingFiles = this.files.filter(f => f.status === 'pending')
    await Promise.all(pendingFiles.map(f => this.uploadFile(f.id)))
  }

  private async performUpload(file: CloudDropFile): Promise<UploadResponse> {
    const formData = new FormData()
    formData.append('file', file.file)

    // Add custom form data
    if (this.config.formData) {
      Object.entries(this.config.formData).forEach(([key, value]) => {
        formData.append(key, value)
      })
    }

    const xhr = new XMLHttpRequest()
    
    return new Promise((resolve, reject) => {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100)
          file.progress = progress
          this.events.onProgress?.(file, progress)
          this.updateUI()
        }
      })

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText)
            resolve({
              success: true,
              url: data.url || data.location || data.fileUrl,
              data
            })
          } catch {
            resolve({
              success: true,
              url: xhr.responseText,
              data: xhr.responseText
            })
          }
        } else {
          reject(new Error(`HTTP ${xhr.status}: ${xhr.statusText}`))
        }
      })

      xhr.addEventListener('error', () => {
        reject(new Error('Network error occurred'))
      })

      xhr.addEventListener('abort', () => {
        reject(new Error('Upload cancelled'))
      })

      // Handle abort signal
      file.abortController?.signal.addEventListener('abort', () => {
        xhr.abort()
      })

      xhr.open('POST', this.config.endpoint)
      
      // Set headers
      Object.entries(this.config.headers || {}).forEach(([key, value]) => {
        xhr.setRequestHeader(key, value)
      })

      xhr.send(formData)
    })
  }

  public cancelUpload(fileId: string): void {
    const file = this.files.find(f => f.id === fileId)
    if (!file || file.status !== 'uploading') return

    file.abortController?.abort()
    file.status = 'cancelled'
    file.progress = 0
    this.events.onCancel?.(file)
    this.updateUI()
  }

  public cancelAll(): void {
    this.files.forEach(file => {
      if (file.status === 'uploading') {
        this.cancelUpload(file.id)
      }
    })
  }

  private updateUI(): void {
    const filesContainer = this.element.querySelector('.clouddrop-files')
    if (!filesContainer) return

    filesContainer.innerHTML = this.files.map(file => this.renderFileItem(file)).join('')
  }

  private renderFileItem(file: CloudDropFile): string {
    const statusIcon = this.getStatusIcon(file.status)
    const progressBar = file.status === 'uploading' 
      ? `<div class="clouddrop-progress"><div class="clouddrop-progress-bar" style="width: ${file.progress}%"></div></div>`
      : ''

    return `
      <div class="clouddrop-file-item" data-file-id="${file.id}">
        <div class="clouddrop-file-info">
          <span class="clouddrop-file-icon">${statusIcon}</span>
          <div class="clouddrop-file-details">
            <div class="clouddrop-file-name">${file.name}</div>
            <div class="clouddrop-file-size">${this.formatFileSize(file.size)}</div>
          </div>
        </div>
        <div class="clouddrop-file-actions">
          ${file.status === 'pending' ? `<button class="clouddrop-upload-btn" data-action="upload">Upload</button>` : ''}
          ${file.status === 'uploading' ? `<button class="clouddrop-cancel-btn" data-action="cancel">Cancel</button>` : ''}
          <button class="clouddrop-remove-btn" data-action="remove">×</button>
        </div>
        ${progressBar}
        ${file.error ? `<div class="clouddrop-error">${file.error}</div>` : ''}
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
