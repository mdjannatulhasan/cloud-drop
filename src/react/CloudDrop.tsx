import { forwardRef, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { useCloudDrop, type UseCloudDropOptions, type UseCloudDropReturn } from './useCloudDrop.js'

export interface CloudDropProps extends UseCloudDropOptions {
  style?: CSSProperties
  /** Render your own UI instead of the default one */
  children?: (props: CloudDropRenderProps) => ReactNode
}

export type CloudDropRenderProps = Omit<UseCloudDropReturn, 'uploader'>

export const CloudDrop = forwardRef<HTMLDivElement, CloudDropProps>(({ className, style, children, ...options }, ref) => {
  // with a render function the default UI is not drawn; the uploader then only holds the hidden file input
  const { uploader, ...renderProps } = useCloudDrop({ ...options, className, showUI: children ? false : options.showUI })
  const host = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el || !uploader) return
    el.appendChild(uploader.element)
    return () => uploader.element.remove()
  }, [uploader])

  return (
    <div ref={ref} className={children ? className : 'clouddrop-react-container'} style={style}>
      {children?.(renderProps)}
      <span ref={host} style={children ? { display: 'none' } : { display: 'contents' }} />
    </div>
  )
})

CloudDrop.displayName = 'CloudDrop'
