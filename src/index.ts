import { CloudDropUploader } from './core/uploader.js'
import type { CloudDropConfig, CloudDropInstance, CloudDropEvents } from './types.js'

/**
 * Creates a new CloudDrop uploader instance
 * @param config - Configuration options for the uploader
 * @param events - Event handlers for upload lifecycle
 * @returns CloudDrop instance
 */
export function createCloudDrop(config: CloudDropConfig, events?: CloudDropEvents): CloudDropInstance {
  return new CloudDropUploader(config, events)
}

export type {
  CloudDropConfig,
  CloudDropFile,
  CloudDropStatus,
  CloudDropInstance,
  CloudDropEvents,
  ValidationResult,
  UploadResponse,
} from './types.js'

// the main class and helpers, for advanced usage
export { CloudDropUploader, validateFile, formatFileSize } from './core/uploader.js'

// React components live in 'cloud-drop/react', so this entry never imports React

export default createCloudDrop
