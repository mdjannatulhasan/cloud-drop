import { CloudDropUploader } from './core/uploader'
import { CloudDropConfig, CloudDropInstance, CloudDropEvents } from './types'

/**
 * Creates a new CloudDrop uploader instance
 * @param config - Configuration options for the uploader
 * @param events - Event handlers for upload lifecycle
 * @returns CloudDrop instance
 */
export function createCloudDrop(
  config: CloudDropConfig,
  events?: CloudDropEvents
): CloudDropInstance {
  return new CloudDropUploader(config, events)
}

// Export types for TypeScript users
export type {
  CloudDropConfig,
  CloudDropFile,
  CloudDropInstance,
  CloudDropEvents,
  ValidationResult,
  UploadResponse
} from './types'

// Export the main class for advanced usage
export { CloudDropUploader } from './core/uploader'

// Export React components
export { CloudDrop, useCloudDrop } from './react'
export type { CloudDropProps, CloudDropRenderProps, UseCloudDropOptions, UseCloudDropReturn } from './react'

// Default export for convenience
export default createCloudDrop
