# 📦 Unified File Uploader – Strategic Plan

## 1. Problem Statement

Every app needs file upload (profile pics, docs, videos).

**Current pain points:**
- Reimplementing drag & drop, previews, progress, retries
- Handling large files (chunking, resumable uploads)
- Different storage providers (S3, GCP, Cloudflare R2, Supabase)
- Framework lock-in (React-specific libs vs vanilla JS)

👉 **There's no universal, framework-agnostic uploader that's drop-in simple yet extensible.**

## 2. Vision

A single npm package:
- Works with vanilla JS, React, Vue, Svelte, Angular
- Simple API (`<Uploader />` component or `uploadFile(file, options)`)
- Providers: AWS S3, GCS, Cloudflare R2, Firebase, Supabase, local server

**Features out of the box:**
- Drag-and-drop + file picker
- Image/document previews
- Progress bar + cancel/retry
- Chunked uploads + resumable
- Pre-signed URL support
- Configurable validation (file type, size, number)

## 3. Core Features – MVP vs. Advanced

### 🎯 MVP (v1.0) - **CURRENT FOCUS**
- ✅ Vanilla JS uploader + React wrapper
- ✅ Upload to server endpoint or presigned URL
- ✅ Drag & drop + file picker
- ✅ Progress bar + cancel
- ✅ Basic validation (size, extension)

### 🚀 Advanced (v2.0+)
- [ ] Chunked uploads with pause/resume
- [ ] Multi-provider support (S3, GCS, R2, Firebase)
- [ ] Offline-first (queue + retry when online)
- [ ] Hooks (onProgress, onComplete, onError)
- [ ] Custom UI slot injection (so devs can theme it)
- [ ] Accessibility & i18n out of the box

## 4. Developer Experience (DX)

```javascript
import { Uploader } from "clouddrop";

export default function App() {
  return (
    <Uploader
      accept={["image/*", "application/pdf"]}
      maxSize={5 * 1024 * 1024}
      endpoint="/api/upload"
      onProgress={(p) => console.log("Progress:", p)}
      onComplete={(file, url) => console.log("Uploaded:", url)}
    />
  );
}
```

## 5. Differentiation

**Most competitors:**
- React Dropzone → only React, no backend integration
- Uppy → heavy, opinionated, not framework-agnostic
- FineUploader → old, barely maintained

**CloudDrop stands out by being:**
- Lightweight (tree-shakeable, modular)
- Cross-framework (Vanilla + wrappers)
- Storage-agnostic (pluggable adapters)
- DX-first (clean API, simple defaults, extendable)

## 6. Market Potential

Every SaaS, marketplace, CMS, e-commerce app needs file upload.

**Popular enough to get traction if:**
- Great docs + examples
- Plugins for common backends
- Nice demo playground

## 7. Roadmap

- **Month 1** → MVP (vanilla uploader + React component) - **🚧 IN PROGRESS**
- **Month 2** → S3 + Firebase adapters, chunked upload
- **Month 3** → Vue/Svelte/Angular wrappers, offline support
- **Month 4-5** → Docs site, demos, OSS launch (Twitter/HN/Product Hunt)
- **Month 6+** → Paid Pro tier? (branding removal, advanced adapters, team dashboard)

## 8. Branding & Positioning

- **Name**: CloudDrop
- **Tagline**: "The last file uploader you'll ever need."
- **Positioning**: developer-friendly, storage-agnostic, universal

## 9. Current Status (Month 1 - MVP)

### ✅ Completed
- [x] Core vanilla JS uploader with drag & drop
- [x] React wrapper component and hook
- [x] Progress tracking and cancel functionality
- [x] File validation (type, size)
- [x] Beautiful default UI with dark mode
- [x] TypeScript support
- [x] Build system (Vite) with optimal bundle size
- [x] Example projects (vanilla JS + React)
- [x] Comprehensive documentation

### 🚧 In Progress
- [ ] npm package publication
- [ ] GitHub repository setup
- [ ] Demo site deployment

### 📋 Next Steps
- [ ] Publish to npm
- [ ] Set up GitHub repository
- [ ] Create demo site
- [ ] Community feedback collection

## 10. Contributing

We're currently in **Month 1 MVP phase**. If you'd like to contribute:

### Current Focus Areas
1. **Testing** - Add unit tests and integration tests
2. **Documentation** - Improve examples and API docs
3. **Bug fixes** - Test edge cases and fix issues
4. **Performance** - Optimize bundle size and runtime performance

### Future Contributions (Month 2+)
1. **Storage Adapters** - S3, Firebase, Supabase integrations
2. **Framework Wrappers** - Vue, Svelte, Angular components
3. **Advanced Features** - Chunked uploads, offline support
4. **UI Themes** - Additional styling options

### Getting Started
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

**Current maintainer**: [mdjannatulhasan](https://github.com/mdjannatulhasan)
