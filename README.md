# ☁️ CloudDrop

The last file uploader you'll ever need. Universal, lightweight, framework-agnostic with drag & drop, progress tracking, and React support.

[![npm version](https://badge.fury.io/js/cloud-drop.svg)](https://badge.fury.io/js/cloud-drop)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/cloud-drop)](https://bundlephobia.com/result?p=cloud-drop)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🚀 Release Status

**Current Version**: v1.0.0 (stable). See [CHANGELOG.md](CHANGELOG.md).

### 📋 Roadmap (v2.0+)
- [ ] Chunked uploads with pause/resume
- [ ] Storage adapters (S3, GCS, R2, Firebase) beyond presigned URLs
- [ ] Vue/Svelte/Angular wrappers
- [ ] Offline-first with queue & retry

## ✨ Features

- 🎯 **Framework Agnostic** - Works with vanilla JS and React (React is optional and only loaded from `cloud-drop/react`)
- 🖱️ **Drag & Drop** - Intuitive file selection with visual feedback
- 📊 **Progress Tracking** - Real-time upload progress with cancel support
- ✅ **File Validation** - Type and size validation out of the box
- 🎨 **Customizable UI** - Beautiful default UI with full customization options
- 📱 **Responsive** - Works great on desktop and mobile
- 🌙 **Dark Mode** - Automatic dark mode support
- ☁️ **Presigned URLs** - PUT files straight to S3, R2 or GCS with a URL per file
- ♿ **Accessible** - Keyboard-operable drop zone, progress announced to screen readers
- 🚀 **Lightweight** - About 6 kB gzipped, no dependencies
- 🔧 **TypeScript** - Full TypeScript support

## 📦 Installation

```bash
npm install cloud-drop
```

```bash
yarn add cloud-drop
```

```bash
pnpm add cloud-drop
```

## 🚀 Quick Start

### Vanilla JavaScript

```javascript
import { createCloudDrop } from 'cloud-drop'

const uploader = createCloudDrop({
  endpoint: '/api/upload',
  multiple: true,
  accept: ['image/*', 'application/pdf'],
  maxSize: 5 * 1024 * 1024, // 5MB
}, {
  onStart: (file) => console.log('Upload started:', file.name),
  onProgress: (file, progress) => console.log('Progress:', progress + '%'),
  onComplete: (file, url) => console.log('Upload completed:', url),
  onError: (file, error) => console.error('Upload failed:', error)
})

document.getElementById('upload-zone').appendChild(uploader.element)
```

The default styles are added to the page automatically. If your Content Security Policy blocks inline styles, import
the stylesheet instead: `import 'cloud-drop/style.css'`.

### Without a build step

```html
<script src="https://unpkg.com/cloud-drop@1/dist/index.umd.js"></script>
<script>
  const uploader = CloudDrop.createCloudDrop({ endpoint: '/api/upload' })
  document.body.appendChild(uploader.element)
</script>
```

### React

```jsx
import { CloudDrop } from 'cloud-drop/react'

function App() {
  return (
    <CloudDrop
      endpoint="/api/upload"
      multiple
      accept={['image/*']}
      maxSize={2 * 1024 * 1024}
      onComplete={(file, url) => console.log('Done:', url)}
    />
  )
}
```

## 📚 API Reference

### Core API

#### `createCloudDrop(config, events)`

Creates a new CloudDrop uploader instance.

**Parameters:**

- `config` (CloudDropConfig): Configuration options
- `events` (CloudDropEvents, optional): Event handlers

**Returns:** CloudDropInstance

#### CloudDropConfig

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `endpoint` | `string \| (file: File) => string \| Promise<string>` | **required** | Upload URL, or a function returning the URL for each file (presigned URLs) |
| `method` | `'POST' \| 'PUT'` | `'POST'` | `POST` sends multipart form data; `PUT` sends the raw file (presigned URLs) |
| `fieldName` | `string` | `'file'` | Form field that holds the file (`POST`) |
| `multiple` | `boolean` | `false` | Allow several files; when `false` a new file replaces the current one |
| `accept` | `string[]` | `[]` | Accepted types: MIME types, wildcards (`image/*`) or extensions (`.docx`) |
| `maxSize` | `number` | `undefined` | Maximum file size in bytes |
| `autoUpload` | `boolean` | `false` | Start uploading as soon as files are added |
| `headers` | `Record<string, string>` | `{}` | Custom headers for the upload request |
| `formData` | `Record<string, string \| Blob>` | `{}` | Additional form fields (`POST`) |
| `withCredentials` | `boolean` | `false` | Send cookies with cross-origin uploads |
| `showUI` | `boolean` | `true` | Whether to show the default UI |
| `className` | `string` | `''` | Extra CSS class for the uploader element |

Files that fail validation are listed with the reason, reported through `onError`, and never uploaded.
The upload URL is read from the JSON response (`url`, `location`, `Location` or `fileUrl`), or is the response text
if that is a URL. For `PUT` with an empty response it is the endpoint without its query string.

#### CloudDropEvents

| Event | Type | Description |
|-------|------|-------------|
| `onStart` | `(file: CloudDropFile) => void` | Called when upload starts |
| `onProgress` | `(file: CloudDropFile, progress: number) => void` | Called during upload progress |
| `onComplete` | `(file: CloudDropFile, url?: string) => void` | Called when upload completes |
| `onError` | `(file: CloudDropFile, error: string) => void` | Called when upload fails |
| `onCancel` | `(file: CloudDropFile) => void` | Called when upload is cancelled |
| `onFilesAdded` | `(files: CloudDropFile[]) => void` | Called when files are added |
| `onFilesRemoved` | `(files: CloudDropFile[]) => void` | Called when files are removed |
| `onChange` | `(files: CloudDropFile[]) => void` | Called after any change to the list, a status or progress |

#### CloudDropInstance

| Method | Type | Description |
|--------|------|-------------|
| `element` | `HTMLElement` | The DOM element containing the uploader |
| `files` | `CloudDropFile[]` | Array of current files |
| `addFiles(files)` | `(files: FileList \| File[]) => void` | Manually add files |
| `browse()` | `() => void` | Open the browser's file picker |
| `removeFile(fileId)` | `(fileId: string) => void` | Remove a file |
| `uploadFile(fileId)` | `(fileId: string) => Promise<void>` | Upload a specific file |
| `uploadAll()` | `() => Promise<void>` | Upload all pending and cancelled files |
| `cancelUpload(fileId)` | `(fileId: string) => void` | Cancel a specific upload (it can be uploaded again later) |
| `cancelAll()` | `() => void` | Cancel all uploads |
| `destroy()` | `() => void` | Clean up the uploader |

### React API

React components are in `cloud-drop/react`. They take every config option and event above as props.

#### `<CloudDrop />` Component

```jsx
import { CloudDrop } from 'cloud-drop/react'

<CloudDrop
  endpoint="/api/upload"
  multiple
  accept={['image/*']}
  maxSize={5 * 1024 * 1024}
  onComplete={(file, url) => console.log('Done:', url)}
/>
```

Pass a function as children to draw your own UI (see [Custom UI with Render Props](#custom-ui-with-render-props)).
It receives `files`, `addFiles`, `browse`, `uploadFile`, `uploadAll`, `removeFile`, `cancelUpload`, `cancelAll`,
`isUploading` and `hasFiles`.

#### `useCloudDrop` Hook

```jsx
import { useCloudDrop } from 'cloud-drop/react'

function MyComponent() {
  const {
    files,
    addFiles,
    uploadFile,
    uploadAll,
    removeFile,
    isUploading,
    hasFiles
  } = useCloudDrop({
    endpoint: '/api/upload',
    multiple: true,
    onComplete: (file, url) => console.log('Done:', url)
  })

  return (
    <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files) }}>
      {files.map((f) => <p key={f.id}>{f.name}: {f.status} {f.progress}%</p>)}
      {hasFiles && <button onClick={uploadAll} disabled={isUploading}>Upload</button>}
    </div>
  )
}
```

Event handlers and options such as `endpoint` and `headers` can change between renders; the latest values are used.
Changing `multiple`, `accept`, `showUI` or `className` creates a fresh uploader with an empty list.

## 🎨 Customization

### Custom Styling

CloudDrop comes with beautiful default styles, but you can easily customize them:

```css
/* Override default styles */
.clouddrop-uploader {
  border: 3px dashed #10b981 !important;
  background: #ecfdf5 !important;
}

.clouddrop-uploader.clouddrop-dragover {
  border-color: #059669 !important;
  background: #d1fae5 !important;
}
```

### Custom UI with Render Props

```jsx
<CloudDrop endpoint="/api/upload">
  {({ files, browse, uploadFile }) => (
    <div className="my-custom-uploader">
      <button onClick={browse}>Choose files</button>
      {files.map(file => (
        <div key={file.id}>
          <span>{file.name}</span>
          <button onClick={() => uploadFile(file.id)}>
            Upload
          </button>
        </div>
      ))}
    </div>
  )}
</CloudDrop>
```

## 🔧 Advanced Usage

### Presigned URLs (S3, R2, GCS)

Ask your backend for a presigned URL per file and `PUT` the file to it:

```javascript
const uploader = createCloudDrop({
  method: 'PUT',
  endpoint: async (file) => {
    const res = await fetch(`/api/presign?name=${encodeURIComponent(file.name)}&type=${file.type}`)
    return (await res.json()).url
  },
})
```

The file's type is sent as `Content-Type` unless you set that header yourself. The bucket's CORS rules must allow
`PUT` from your site.

### Custom Form Data

```javascript
const uploader = createCloudDrop({
  endpoint: '/api/upload',
  formData: {
    userId: '123',
    category: 'documents'
  }
})
```

### File Type Validation

```javascript
const uploader = createCloudDrop({
  endpoint: '/api/upload',
  accept: [
    'image/*',           // All images
    'application/pdf',   // PDF files
    '.doc',              // Word documents
    '.docx'
  ]
})
```

## 🧪 Running the examples

```bash
npm install
npm run build
node examples/server.mjs     # tiny upload server, no dependencies
```

Open http://localhost:4000/examples/vanilla/. For the React example run `npm install && npm run dev` in
`examples/react` while the server is running.

## 📱 Browser Support

- Chrome 80+
- Firefox 74+
- Safari 13.1+
- Edge 80+

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by modern file upload libraries
- Built with TypeScript for better developer experience
- Uses modern web APIs for optimal performance

## 📊 Bundle Size

- Core (`cloud-drop`, styles included): ~6 kB minified + gzipped
- React wrapper (`cloud-drop/react`): ~1.3 kB more

## 🔗 Links

- [GitHub Repository](https://github.com/mdjannatulhasan/cloud-drop)
- [npm Package](https://www.npmjs.com/package/cloud-drop)
- [Documentation](https://github.com/mdjannatulhasan/cloud-drop#readme)

---

Made with ❤️ by [mdjannatulhasan](https://github.com/mdjannatulhasan)
