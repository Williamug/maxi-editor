# Contributing to MaxiEditor

Thank you for your interest in contributing to MaxiEditor! This document provides guidelines and instructions for contributing.

## Code of Conduct

Be respectful, inclusive, and professional in all interactions.

## Getting Started

### Prerequisites

- Node.js 14+ and npm
- Git
- Basic knowledge of JavaScript and DOM APIs

### Setup

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/maxi-editor.git
   cd maxi-editor
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run tests:
   ```bash
   npm test
   ```

## Development Workflow

### 1. Create a Branch

```bash
git checkout -b feature/your-feature-name
```

Use prefixes:
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation
- `test/` - Tests
- `refactor/` - Code refactoring

### 2. Make Changes

- Write clean, readable code
- Follow existing code style
- Add JSDoc comments
- Write tests for new features
- Update documentation

### 3. Test Your Changes

```bash
# Run all tests
npm test

# Run specific test file
npm test -- maxi-editor.test.js

# Watch mode
npm test -- --watch

# Browser and accessibility tests (builds first; run `npx playwright install chromium` once)
npm run test:e2e

# One browser test file, with the browser visible
npx playwright test e2e/ux.spec.js --headed

# TypeScript types
npm run test:types

# React, Vue and Svelte components, in a Vite app built for production
npm run test:frameworks

# Laravel package (needs PHP 8.2+ and Composer)
composer install
composer test               # PHPUnit
npm run test:livewire       # browser tests against the workbench app (Livewire, forms, Alpine)
```

The Laravel package's browser tests run against a small app in `workbench/`, served from this repository by Orchestra Testbench (`composer serve`). CI runs them with Livewire 3 and 4. To try Livewire 3 locally, run `composer require --dev "livewire/livewire:^3.0" "orchestra/testbench:10.*" -W` (and don't commit the change to `composer.json`).

The framework components (`src/integrations/react.js`, `vue.js`, `svelte.js`) are thin adapters over `src/integrations/binding.js`; put shared behaviour there. Their unit tests are in `src/__tests__/frameworks.test.js`, and `e2e/frameworks/` imports them by package name, as an app would.

Unit tests live in `src/__tests__/`. Behaviour that needs real layout, focus, input or clipboard, and every accessibility check, belongs in `e2e/`. UI changes must keep `e2e/a11y.spec.js` passing in both themes.

### 4. Commit Your Changes

Use conventional commit messages:

```
type(scope): short description

Longer description if needed.

Fixes #123
```

**Types:**
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `test` - Tests
- `refactor` - Code refactoring
- `style` - Code style (formatting)
- `chore` - Maintenance

**Examples:**
```
feat(plugins): add emoji picker plugin
fix(sanitizer): handle edge case in URL validation
docs(readme): update installation instructions
test(core): add tests for getStats method
```

### 5. Push and Create PR

```bash
git push origin feature/your-feature-name
```

Then create a Pull Request on GitHub.

## Code Style

### JavaScript

- Use ES6+ features
- Use `const` and `let`, not `var`
- Use arrow functions where appropriate
- Use template literals for strings
- Add semicolons
- Use 2 spaces for indentation

### JSDoc Comments

```javascript
/**
 * Brief description
 * @param {Type} paramName - Description
 * @returns {Type} - Description
 */
function example(paramName) {
  // implementation
}
```

### File Organization

```
src/
├── core/           # Core editor functionality
├── commands/       # Command implementations
├── ui/             # UI components
├── utils/          # Utility functions
└── plugins/        # Plugin implementations
```

## Testing Guidelines

### Unit Tests

- Test individual functions and methods
- Mock dependencies
- Use descriptive test names
- Aim for 80%+ code coverage

```javascript
describe('ComponentName', () => {
  describe('methodName', () => {
    it('should do something specific', () => {
      // Arrange
      const input = 'test';

      // Act
      const result = method(input);

      // Assert
      expect(result).toBe('expected');
    });
  });
});
```

### Integration Tests

- Test complete workflows
- Test plugin integration
- Test error handling
- Test edge cases

## Plugin Development

### Creating a Plugin

```javascript
export class MyPlugin {
  static init(editor) {
    // Register commands
    editor.registerCommand('myCommand', () => {
      // Implementation
    });

    // Cleanup
    const originalDestroy = editor.destroy.bind(editor);
    editor.destroy = () => {
      // Plugin cleanup
      originalDestroy();
    };
  }
}
```

### Plugin Guidelines

- Keep plugins focused and single-purpose
- Handle errors gracefully
- Clean up resources in destroy()
- Document configuration options
- Provide usage examples

## Documentation

### README Updates

- Keep installation instructions current
- Add examples for new features
- Update feature list
- Maintain changelog

### Agent skills

- The agent skills in `skills/` must match how the editor is used: update the matching skill (`maxi-editor`, `maxi-editor-laravel` or `maxi-editor-frameworks`) when you change options, components or the Laravel package
- Run `npm run build` to copy them to `resources/boost/skills/` (CI checks the copy) and `npm test` to validate them. See [docs/AI_AGENTS.md](docs/AI_AGENTS.md)

### API Documentation

- Document all public methods
- Include parameter types
- Provide usage examples
- Note breaking changes

## Pull Request Process

### Before Submitting

- [ ] All tests pass
- [ ] Code follows style guidelines
- [ ] JSDoc comments added
- [ ] Documentation updated
- [ ] No console.log statements
- [ ] No commented-out code

### PR Description

Include:
1. **What** - What does this PR do?
2. **Why** - Why is this change needed?
3. **How** - How does it work?
4. **Testing** - How was it tested?
5. **Screenshots** - If UI changes

### Review Process

1. Automated tests run
2. Code review by maintainers
3. Address feedback
4. Approval and merge

## Reporting Issues

### Bug Reports

Include:
- MaxiEditor version
- Browser and version
- Steps to reproduce
- Expected behavior
- Actual behavior
- Code example (if applicable)

### Feature Requests

Include:
- Use case
- Proposed solution
- Alternative solutions
- Additional context

## Questions?

- Open an issue for questions
- Check existing issues first
- Be specific and provide context

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to MaxiEditor! 🎉
