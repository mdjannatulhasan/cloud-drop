export interface CloudDropConfig {
  /**
   * Where to upload. Either a URL, or a function that returns the URL for each file (sync or async), which is how
   * presigned URLs are used: fetch one per file from your backend and return it.
   */
  endpoint: string | ((file: File) => string | Promise<string>)
  /**
   * HTTP method. 'POST' (default) sends multipart/form-data with the file in `fieldName`.
   * 'PUT' sends the raw file as the request body, as S3, R2 and GCS presigned URLs expect.
   */
  method?: 'POST' | 'PUT'
  /** Form field name for the file with method 'POST' (default 'file') */
  fieldName?: string
  /** Allow selecting several files. When false, a new file replaces the current one. */
  multiple?: boolean
  /** Accepted file types: MIME types ('application/pdf'), wildcards ('image/*') or extensions ('.docx') */
  accept?: string[]
  /** Maximum file size in bytes */
  maxSize?: number
  /** Start uploading each file as soon as it is added (default false) */
  autoUpload?: boolean
  /** Custom headers for the upload request */
  headers?: Record<string, string>
  /** Additional form fields sent with method 'POST' */
  formData?: Record<string, string | Blob>
  /** Send cookies on cross-origin requests */
  withCredentials?: boolean
  /** Whether to render the default UI (default true) */
  showUI?: boolean
  /** Extra CSS class for the uploader element */
  className?: string
}

export type CloudDropStatus = 'pending' | 'uploading' | 'completed' | 'error' | 'cancelled'

export interface CloudDropFile {
  id: string
  file: File
  name: string
  size: number
  type: string
  progress: number
  status: CloudDropStatus
  error?: string
  url?: string
  /** Parsed server response of a completed upload */
  response?: unknown
}

export interface CloudDropEvents {
  onStart?: (file: CloudDropFile) => void
  onProgress?: (file: CloudDropFile, progress: number) => void
  onComplete?: (file: CloudDropFile, url?: string) => void
  /** Upload failures, and files rejected by validation (those have status 'error' and are never uploaded) */
  onError?: (file: CloudDropFile, error: string) => void
  onCancel?: (file: CloudDropFile) => void
  onFilesAdded?: (files: CloudDropFile[]) => void
  onFilesRemoved?: (files: CloudDropFile[]) => void
  /** Called after any change to the file list or to a file's status or progress */
  onChange?: (files: CloudDropFile[]) => void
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
  /** Open the browser's file picker */
  browse: () => void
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
  data?: unknown
}
