export interface CloudDropConfig {
  /** Upload endpoint URL or presigned URL */
  endpoint: string
  /** Allow multiple file selection */
  multiple?: boolean
  /** Accepted file types (MIME types or extensions) */
  accept?: string[]
  /** Maximum file size in bytes */
  maxSize?: number
  /** Custom headers for upload request */
  headers?: Record<string, string>
  /** Additional form data to send with upload */
  formData?: Record<string, string | Blob>
  /** Whether to show default UI */
  showUI?: boolean
  /** Custom CSS class for the uploader element */
  className?: string
}

export interface CloudDropFile {
  id: string
  file: File
  name: string
  size: number
  type: string
  progress: number
  status: 'pending' | 'uploading' | 'completed' | 'error' | 'cancelled'
  error?: string
  url?: string
  abortController?: AbortController
}

export interface CloudDropEvents {
  onStart?: (file: CloudDropFile) => void
  onProgress?: (file: CloudDropFile, progress: number) => void
  onComplete?: (file: CloudDropFile, url?: string) => void
  onError?: (file: CloudDropFile, error: string) => void
  onCancel?: (file: CloudDropFile) => void
  onFilesAdded?: (files: CloudDropFile[]) => void
  onFilesRemoved?: (files: CloudDropFile[]) => void
}

export interface CloudDropInstance {
  element: HTMLElement
  files: CloudDropFile[]
  config: CloudDropConfig
  addFiles: (files: FileList | File[]) => void
  removeFile: (fileId: string) => void
  uploadFile: (fileId: string) => Promise<void>
  uploadAll: () => Promise<void>
  cancelUpload: (fileId: string) => void
  cancelAll: () => void
  destroy: () => void
}

export interface ValidationResult {
  valid: boolean
  error?: string
}

export interface UploadResponse {
  success: boolean
  url?: string
  error?: string
  data?: any
}
