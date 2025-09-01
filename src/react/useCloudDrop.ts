import { useState, useEffect, useRef, useCallback } from 'react'
import { createCloudDrop, CloudDropConfig, CloudDropEvents, CloudDropFile, CloudDropInstance } from '../index'

export interface UseCloudDropOptions extends CloudDropConfig {
  events?: CloudDropEvents
  autoUpload?: boolean
}

export interface UseCloudDropReturn {
  files: CloudDropFile[]
  uploader: CloudDropInstance | null
  containerRef: React.RefObject<HTMLDivElement>
  uploadFile: (fileId: string) => Promise<void>
  uploadAll: () => Promise<void>
  removeFile: (fileId: string) => void
  cancelUpload: (fileId: string) => void
  cancelAll: () => void
  isUploading: boolean
  hasFiles: boolean
}

export function useCloudDrop(options: UseCloudDropOptions): UseCloudDropReturn {
  const [files, setFiles] = useState<CloudDropFile[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const uploaderRef = useRef<CloudDropInstance | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const { events, autoUpload, ...config } = options

  // Initialize uploader
  useEffect(() => {
    const uploader = createCloudDrop(config, {
      ...events,
      onFilesAdded: (newFiles) => {
        setFiles(prev => [...prev, ...newFiles])
        events?.onFilesAdded?.(newFiles)
        
        if (autoUpload) {
          newFiles.forEach(file => uploader.uploadFile(file.id))
        }
      },
      onFilesRemoved: (removedFiles) => {
        setFiles(prev => prev.filter(f => !removedFiles.some(rf => rf.id === f.id)))
        events?.onFilesRemoved?.(removedFiles)
      },
      onStart: (file) => {
        setIsUploading(true)
        events?.onStart?.(file)
      },
      onProgress: (file, progress) => {
        setFiles(prev => prev.map(f => 
          f.id === file.id ? { ...f, progress, status: 'uploading' } : f
        ))
        events?.onProgress?.(file, progress)
      },
      onComplete: (file, url) => {
        setFiles(prev => prev.map(f => 
          f.id === file.id ? { ...f, status: 'completed', url } : f
        ))
        events?.onComplete?.(file, url)
        
        // Check if all uploads are done
        const stillUploading = files.some(f => f.status === 'uploading')
        if (!stillUploading) {
          setIsUploading(false)
        }
      },
      onError: (file, error) => {
        setFiles(prev => prev.map(f => 
          f.id === file.id ? { ...f, status: 'error', error } : f
        ))
        events?.onError?.(file, error)
        
        // Check if all uploads are done
        const stillUploading = files.some(f => f.status === 'uploading')
        if (!stillUploading) {
          setIsUploading(false)
        }
      },
      onCancel: (file) => {
        setFiles(prev => prev.map(f => 
          f.id === file.id ? { ...f, status: 'cancelled', progress: 0 } : f
        ))
        events?.onCancel?.(file)
        
        // Check if all uploads are done
        const stillUploading = files.some(f => f.status === 'uploading')
        if (!stillUploading) {
          setIsUploading(false)
        }
      }
    })

    uploaderRef.current = uploader

    return () => {
      uploader.destroy()
      uploaderRef.current = null
    }
  }, [config.endpoint, config.multiple, config.accept, config.maxSize])

  const uploadFile = useCallback(async (fileId: string) => {
    if (uploaderRef.current) {
      await uploaderRef.current.uploadFile(fileId)
    }
  }, [])

  const uploadAll = useCallback(async () => {
    if (uploaderRef.current) {
      await uploaderRef.current.uploadAll()
    }
  }, [])

  const removeFile = useCallback((fileId: string) => {
    if (uploaderRef.current) {
      uploaderRef.current.removeFile(fileId)
    }
  }, [])

  const cancelUpload = useCallback((fileId: string) => {
    if (uploaderRef.current) {
      uploaderRef.current.cancelUpload(fileId)
    }
  }, [])

  const cancelAll = useCallback(() => {
    if (uploaderRef.current) {
      uploaderRef.current.cancelAll()
    }
  }, [])

  return {
    files,
    uploader: uploaderRef.current,
    containerRef,
    uploadFile,
    uploadAll,
    removeFile,
    cancelUpload,
    cancelAll,
    isUploading,
    hasFiles: files.length > 0
  }
}
