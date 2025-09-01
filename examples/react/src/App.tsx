import React, { useState } from 'react'
import { CloudDrop, useCloudDrop } from 'cloud-drop'
import './App.css'

function App() {
  const [uploadResults, setUploadResults] = useState<string[]>([])

  const addResult = (message: string) => {
    setUploadResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>☁️ CloudDrop React Examples</h1>
        <p>Lightweight, framework-agnostic file uploader with React support</p>
      </header>

      <main className="app-main">
        <section className="example-section">
          <h2>Basic CloudDrop Component</h2>
          <p>Simple usage with default UI and event handlers</p>
          
          <CloudDrop
            endpoint="/api/upload"
            multiple={true}
            accept={['image/*', 'application/pdf']}
            maxSize={5 * 1024 * 1024} // 5MB
            onStart={(file) => addResult(`Started uploading: ${file.name}`)}
            onProgress={(file, progress) => addResult(`Progress: ${file.name} - ${progress}%`)}
            onComplete={(file, url) => addResult(`✅ Completed: ${file.name}${url ? ` (${url})` : ''}`)}
            onError={(file, error) => addResult(`❌ Error: ${file.name} - ${error}`)}
          />
        </section>

        <section className="example-section">
          <h2>Custom Render Function</h2>
          <p>Using render props to create a custom UI</p>
          
          <CloudDrop
            endpoint="/api/upload"
            multiple={false}
            accept={['image/*']}
            maxSize={2 * 1024 * 1024} // 2MB
            showUI={false}
            className="custom-uploader"
          >
            {({ files, uploadFile, uploadAll, removeFile, isUploading, hasFiles }) => (
              <div className="custom-uploader-ui">
                <div className="upload-zone">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files) {
                        // Files will be automatically added via the uploader
                      }
                    }}
                    style={{ display: 'none' }}
                    id="custom-file-input"
                  />
                  <label htmlFor="custom-file-input" className="upload-button">
                    📁 Choose Image
                  </label>
                </div>
                
                {hasFiles && (
                  <div className="files-list">
                    <h3>Selected Files:</h3>
                    {files.map(file => (
                      <div key={file.id} className="file-item">
                        <div className="file-info">
                          <span className="file-name">{file.name}</span>
                          <span className="file-size">({(file.size / 1024).toFixed(1)} KB)</span>
                          <span className={`file-status status-${file.status}`}>
                            {file.status}
                          </span>
                        </div>
                        <div className="file-actions">
                          {file.status === 'pending' && (
                            <button onClick={() => uploadFile(file.id)}>
                              Upload
                            </button>
                          )}
                          {file.status === 'uploading' && (
                            <div className="progress-container">
                              <div className="progress-bar">
                                <div 
                                  className="progress-fill" 
                                  style={{ width: `${file.progress}%` }}
                                />
                              </div>
                              <span>{file.progress}%</span>
                            </div>
                          )}
                          {file.status === 'completed' && (
                            <span className="success">✅ Done</span>
                          )}
                          {file.status === 'error' && (
                            <span className="error">❌ {file.error}</span>
                          )}
                          <button onClick={() => removeFile(file.id)} className="remove-btn">
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                    
                    {files.some(f => f.status === 'pending') && (
                      <button 
                        onClick={uploadAll} 
                        className="upload-all-btn"
                        disabled={isUploading}
                      >
                        {isUploading ? 'Uploading...' : 'Upload All'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </CloudDrop>
        </section>

        <section className="example-section">
          <h2>useCloudDrop Hook</h2>
          <p>Using the hook for more control over the uploader</p>
          
          <HookExample />
        </section>

        <section className="example-section">
          <h2>Upload Results</h2>
          <div className="results-container">
            {uploadResults.length === 0 ? (
              <p className="no-results">No uploads yet. Try uploading some files above!</p>
            ) : (
              <ul className="results-list">
                {uploadResults.map((result, index) => (
                  <li key={index} className="result-item">
                    {result}
                  </li>
                ))}
              </ul>
            )}
            {uploadResults.length > 0 && (
              <button 
                onClick={() => setUploadResults([])}
                className="clear-results-btn"
              >
                Clear Results
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

function HookExample() {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  
  const { files, uploadFile, uploadAll, removeFile, isUploading, hasFiles } = useCloudDrop({
    endpoint: '/api/upload',
    multiple: true,
    accept: ['*/*'],
    maxSize: 10 * 1024 * 1024, // 10MB
    showUI: false,
    onStart: (file) => console.log('Hook: Started', file.name),
    onComplete: (file, url) => console.log('Hook: Completed', file.name, url),
    onError: (file, error) => console.log('Hook: Error', file.name, error)
  })

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files))
    }
  }

  return (
    <div className="hook-example">
      <div className="file-selector">
        <input
          type="file"
          multiple
          onChange={handleFileSelect}
          className="file-input"
        />
        <p>Selected: {selectedFiles.length} files</p>
      </div>
      
      {hasFiles && (
        <div className="hook-files">
          <h4>Uploader Files ({files.length}):</h4>
          {files.map(file => (
            <div key={file.id} className="hook-file-item">
              <span>{file.name}</span>
              <span className={`status-${file.status}`}>{file.status}</span>
              {file.status === 'pending' && (
                <button onClick={() => uploadFile(file.id)}>Upload</button>
              )}
              <button onClick={() => removeFile(file.id)}>Remove</button>
            </div>
          ))}
          
          {files.some(f => f.status === 'pending') && (
            <button 
              onClick={uploadAll}
              disabled={isUploading}
              className="hook-upload-all"
            >
              {isUploading ? 'Uploading...' : 'Upload All'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default App
