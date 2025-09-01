# 🤝 Contributing to CloudDrop

Thank you for your interest in contributing to CloudDrop! We're currently in **Month 1 MVP phase** and welcome contributions.

## 📋 Current Status

**Version**: v0.1.0 (MVP)  
**Phase**: Month 1 - Core MVP Development  
**Next**: v1.0.0 (Stable MVP)

## 🎯 How to Contribute

### 1. **Current Priority Areas** (Month 1)

#### 🧪 Testing
- Add unit tests for core uploader functionality
- Integration tests for React components
- End-to-end tests for file upload flows
- Performance testing for large files

#### 🐛 Bug Fixes
- Test edge cases (very large files, network issues, etc.)
- Fix any accessibility issues
- Improve error handling and user feedback
- Cross-browser compatibility testing

#### 📚 Documentation
- Improve API documentation
- Add more usage examples
- Create video tutorials
- Improve TypeScript definitions

#### ⚡ Performance
- Optimize bundle size further
- Improve upload performance
- Memory usage optimization
- Tree-shaking improvements

### 2. **Future Contributions** (Month 2+)

#### 🔌 Storage Adapters
- AWS S3 integration
- Google Cloud Storage
- Cloudflare R2
- Firebase Storage
- Supabase Storage

#### 🎨 Framework Wrappers
- Vue.js component
- Svelte component
- Angular component
- Solid.js component

#### 🚀 Advanced Features
- Chunked uploads with pause/resume
- Offline-first with queue & retry
- Advanced UI customization
- Accessibility improvements
- Internationalization (i18n)

## 🛠️ Development Setup

1. **Fork and clone** the repository
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Start development**:
   ```bash
   npm run dev
   ```
4. **Build the package**:
   ```bash
   npm run build
   ```
5. **Run tests** (when available):
   ```bash
   npm test
   ```

## 📝 Code Style

- **TypeScript**: All code must be in TypeScript
- **ESLint**: Follow the configured ESLint rules
- **Prettier**: Code is automatically formatted with Prettier
- **Naming**: Use clear, descriptive names
- **Comments**: Document complex logic

## 🧪 Testing Guidelines

- Write tests for new features
- Ensure existing tests pass
- Test in multiple browsers
- Test with different file types and sizes
- Test error scenarios

## 📋 Pull Request Process

1. **Create a feature branch** from `main`
2. **Make your changes** with clear commits
3. **Add tests** if applicable
4. **Update documentation** if needed
5. **Ensure build passes**: `npm run build`
6. **Submit PR** with clear description

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Performance improvement
- [ ] Breaking change

## Testing
- [ ] Tests pass
- [ ] Manual testing completed
- [ ] Cross-browser testing

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
```

## 🎯 Roadmap Alignment

Our development follows the strategic plan outlined in `STRATEGIC_PLAN.md`. Current focus:

- **Month 1**: MVP with vanilla JS + React (current)
- **Month 2**: Storage adapters + chunked uploads
- **Month 3**: Additional framework wrappers
- **Month 4-5**: Community launch and feedback

## 💬 Community

- **Issues**: Use GitHub issues for bug reports and feature requests
- **Discussions**: Use GitHub discussions for questions and ideas
- **Discord**: (Coming soon)

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

## 🙏 Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- Project documentation

---

**Questions?** Feel free to open an issue or start a discussion!

**Current maintainer**: [mdjannatulhasan](https://github.com/mdjannatulhasan)
