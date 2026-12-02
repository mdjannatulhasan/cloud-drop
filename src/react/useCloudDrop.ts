import { useCallback, useEffect, useRef, useState } from 'react'
import { createCloudDrop } from '../index.js'
import type { CloudDropConfig, CloudDropEvents, CloudDropFile, CloudDropInstance } from '../types.js'

export interface UseCloudDropOptions extends CloudDropConfig, CloudDropEvents {
  /** Event handlers as one object; the same handlers can also be passed directly (onComplete, onError, ...) */
  events?: CloudDropEvents
}

export interface UseCloudDropReturn {
  files: CloudDropFile[]
  uploader: CloudDropInstance | null
  addFiles: (files: FileList | File[]) => void
  /** Open the browser's file picker */
  browse: () => void
  uploadFile: (fileId: string) => Promise<void>
  uploadAll: () => Promise<void>
  removeFile: (fileId: string) => void
  cancelUpload: (fileId: string) => void
  cancelAll: () => void
  isUploading: boolean
  hasFiles: boolean
}

const EVENT_NAMES = ['onStart', 'onProgress', 'onComplete', 'onError', 'onCancel', 'onFilesAdded', 'onFilesRemoved', 'onChange'] as const

function splitOptions(options: UseCloudDropOptions): { config: CloudDropConfig; events: CloudDropEvents } {
  const { events: grouped, ...rest } = options
  const config = { ...rest } as CloudDropConfig & CloudDropEvents
  const events: CloudDropEvents = { ...grouped }
  for (const name of EVENT_NAMES) {
    if (config[name]) (events as Record<string, unknown>)[name] = config[name]
    delete config[name]
  }
  return { config, events }
}

export function useCloudDrop(options: UseCloudDropOptions): UseCloudDropReturn {
  const [files, setFiles] = useState<CloudDropFile[]>([])
  const [uploader, setUploader] = useState<CloudDropInstance | null>(null)
  // the latest options, read when an event fires or an upload starts, so handlers and settings never go stale
  const latest = useRef(splitOptions(options))
  latest.current = splitOptions(options)

  // Only these change the uploader's DOM, so only they create a new uploader (which starts with an empty list).
  // Everything else (endpoint, headers, maxSize, ...) is applied to the running uploader.
  const { multiple, showUI, className } = latest.current.config
  const accept = latest.current.config.accept?.join(',')

  useEffect(() => {
    const forward: Record<string, unknown> = {}
    for (const name of EVENT_NAMES) {
      forward[name] = (...args: unknown[]) => (latest.current.events[name] as ((...a: unknown[]) => void) | undefined)?.(...args)
    }
    const instance = createCloudDrop(latest.current.config, {
      ...forward,
      onChange: (list) => {
        setFiles(list.map((f) => ({ ...f })))
        latest.current.events.onChange?.(list)
      },
    })
    setUploader(instance)
    setFiles([])
    return () => {
      instance.destroy()
      setUploader(null)
    }
  }, [multiple, showUI, className, accept])

  useEffect(() => {
    if (uploader) uploader.config = { ...latest.current.config }
  })

  const addFiles = useCallback((list: FileList | File[]) => uploader?.addFiles(list), [uploader])
  const browse = useCallback(() => uploader?.browse(), [uploader])
  const uploadFile = useCallback(async (fileId: string) => { await uploader?.uploadFile(fileId) }, [uploader])
  const uploadAll = useCallback(async () => { await uploader?.uploadAll() }, [uploader])
  const removeFile = useCallback((fileId: string) => uploader?.removeFile(fileId), [uploader])
  const cancelUpload = useCallback((fileId: string) => uploader?.cancelUpload(fileId), [uploader])
  const cancelAll = useCallback(() => uploader?.cancelAll(), [uploader])

  return {
    files,
    uploader,
    addFiles,
    browse,
    uploadFile,
    uploadAll,
    removeFile,
    cancelUpload,
    cancelAll,
    isUploading: files.some((f) => f.status === 'uploading'),
    hasFiles: files.length > 0,
  }
}
