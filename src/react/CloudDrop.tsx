import React, { forwardRef, useEffect, useRef } from 'react'
import { useCloudDrop, UseCloudDropOptions } from './useCloudDrop'
import { CloudDropFile } from '../types'

export interface CloudDropProps extends UseCloudDropOptions {
  className?: string
  style?: React.CSSProperties
  children?: (props: CloudDropRenderProps) => React.ReactNode
}

export interface CloudDropRenderProps {
  files: CloudDropFile[]
  uploadFile: (fileId: string) => Promise<void>
  uploadAll: () => Promise<void>
  removeFile: (fileId: string) => void
  cancelUpload: (fileId: string) => void
  cancelAll: () => void
  isUploading: boolean
  hasFiles: boolean
}

export const CloudDrop = forwardRef<HTMLDivElement, CloudDropProps>(
  ({ className, style, children, ...options }, ref) => {
    const {
      files,
      uploader,
      uploadFile,
      uploadAll,
      removeFile,
      cancelUpload,
      cancelAll,
      isUploading,
      hasFiles
    } = useCloudDrop(options)

    const containerElementRef = useRef<HTMLDivElement>(null)

    // Attach the uploader element to the React component's DOM node
    useEffect(() => {
      if (containerElementRef.current && uploader) {
        // Clear any existing content
        containerElementRef.current.innerHTML = ''
        // Append the uploader element
        containerElementRef.current.appendChild(uploader.element)
      }
    }, [uploader])

    const renderProps: CloudDropRenderProps = {
      files,
      uploadFile,
      uploadAll,
      removeFile,
      cancelUpload,
      cancelAll,
      isUploading,
      hasFiles
    }

    if (children) {
      return (
        <div ref={ref} className={className} style={style}>
          {children(renderProps)}
        </div>
      )
    }

    return (
      <div 
        ref={(node) => {
          if (containerElementRef.current !== node) {
            (containerElementRef as any).current = node
          }
          if (typeof ref === 'function') {
            ref(node)
          } else if (ref) {
            ref.current = node
          }
        }}
        className={`clouddrop-react-container ${className || ''}`.trim()}
        style={style}
      />
    )
  }
)

CloudDrop.displayName = 'CloudDrop'
