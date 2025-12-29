# Contributing to Kernel Visualizer

Thank you for your interest in contributing to Kernel Visualizer! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Commit Format](#commit-format)
- [Pull Request Process](#pull-request-process)
- [Code Style Guidelines](#code-style-guidelines)
- [Adding New Features](#adding-new-features)
- [Reporting Issues](#reporting-issues)

## Code of Conduct

- Be respectful and inclusive
- Welcome newcomers and help them learn
- Focus on constructive feedback
- Respect different viewpoints and experiences

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/kernel_visualizer.git`
3. Create a branch: `git checkout -b feature/your-feature-name`
4. Make your changes
5. Commit using our [commit format](#commit-format)
6. Push to your fork: `git push origin feature/your-feature-name`
7. Open a Pull Request

## Development Setup

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

The development server will start at `http://localhost:5173` (or the next available port).

## Project Structure

```
kernel_visualizer/
├── src/
│   ├── components/          # React components
│   │   ├── layout/          # Layout components (ControlBar, ProcessSelector, etc.)
│   │   ├── realms/          # Domain-specific views (memory, process, scheduler)
│   │   └── shared/          # Shared/reusable components
│   ├── engine/              # Simulation engine logic
│   ├── scenarios/           # Simulation scenarios
│   ├── store/               # State management (Zustand store)
│   ├── App.jsx              # Main application component
│   └── main.jsx             # Application entry point
├── public/                  # Static assets
└── dist/                    # Build output (gitignored)
```

## Commit Format

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification. This helps maintain a clear project history and enables automated tooling.

### Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect code meaning (formatting, missing semicolons, etc.)
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `perf`: Performance improvement
- `test`: Adding or updating tests
- `chore`: Changes to build process or auxiliary tools
- `ci`: Changes to CI configuration files and scripts

### Scope (Optional)

The scope should be the name of the package/core area affected. Examples:

- `memory`: Memory management components
- `process`: Process management components
- `scheduler`: Scheduler components
- `engine`: Simulation engine
- `store`: State management
- `scenarios`: Simulation scenarios
- `ui`: UI/layout components
- `deps`: Dependencies

### Subject

- Use imperative, present tense: "change" not "changed" nor "changes"
- Don't capitalize the first letter
- No period (.) at the end
- Maximum 72 characters

### Body (Optional)

- Use imperative, present tense
- Explain the "what" and "why" of the change
- Wrap at 72 characters
- Can include multiple paragraphs

### Footer (Optional)

- Reference issues: `Fixes #123`, `Closes #456`

### Examples

```bash
# Feature
feat(memory): add page table walker visualization

Add interactive page table walker component that shows
the translation from virtual to physical addresses.

Closes #42

# Bug fix
fix(process): correct context switch state update

The context switch view was not updating when switching
between processes. This fixes the state synchronization
issue in the ProcessStateView component.

Fixes #38

# Documentation
docs: update README with installation instructions

# Refactoring
refactor(engine): simplify event handling logic

Extract event handlers into separate utility functions
to improve code maintainability.

# Style
style(ui): format code with prettier

# Performance
perf(memory): optimize page table rendering

Reduce re-renders by memoizing page table components.

# Test
test(engine): add unit tests for simulation state

# Chore
chore(deps): update framer-motion to v10.16.4
```

### Commit Message Best Practices

1. **Be descriptive**: Write clear, concise commit messages
2. **One logical change per commit**: Don't mix unrelated changes
3. **Use present tense**: "Add feature" not "Added feature"
4. **Reference issues**: Link to related issues or PRs
5. **Explain why**: Use the body to explain the reasoning behind the change

## Pull Request Process

1. **Update documentation**: If you're adding a feature, update relevant documentation
2. **Add tests**: If applicable, add tests for your changes
3. **Ensure builds pass**: Make sure `npm run build` completes successfully
4. **Write a clear PR description**: Explain what changes you made and why
5. **Reference issues**: Link to any related issues
6. **Request review**: Assign reviewers and wait for feedback
7. **Address feedback**: Make requested changes and update your PR

### PR Title Format

PR titles should follow the same format as commit messages:

```
<type>(<scope>): <subject>
```

Example: `feat(memory): add page table walker visualization`

## Code Style Guidelines

### JavaScript/React

- Use functional components with hooks
- Use ES6+ features (arrow functions, destructuring, etc.)
- Prefer `const` over `let`, avoid `var`
- Use meaningful variable and function names
- Keep components focused and small
- Extract reusable logic into custom hooks or utilities

### JSX

- Use self-closing tags when appropriate: `<Component />`
- Use semantic HTML elements
- Keep JSX readable with proper indentation
- Extract complex JSX into separate components

### CSS/Styling

- Use Tailwind CSS utility classes
- Follow the existing design system (colors, spacing, etc.)
- Use consistent spacing scale (multiples of 4px)
- Maintain dark theme consistency (`zinc-950` background, etc.)

### File Naming

- Components: PascalCase (e.g., `PageTableWalker.jsx`)
- Utilities: camelCase (e.g., `simulation.js`)
- Constants: UPPER_SNAKE_CASE (if needed)

### Comments

- Write self-documenting code
- Add comments for complex logic or non-obvious decisions
- Use JSDoc for function documentation when helpful

## Adding New Features

### Adding a New Scenario

1. Create a new file in `src/scenarios/` (e.g., `05-new-scenario.js`)
2. Export a scenario object with required fields:
   ```javascript
   export default {
     id: '05-new-scenario',
     name: 'New Scenario',
     description: 'Description of what this scenario demonstrates',
     // ... scenario configuration
   };
   ```
3. Import and add to `src/scenarios/index.js`
4. Update documentation if needed

### Adding a New Component

1. Create the component file in the appropriate directory
2. Follow the existing component structure and patterns
3. Use Tailwind CSS for styling
4. Add proper PropTypes or TypeScript types if applicable
5. Export the component

### Adding a New Realm/View

1. Add the realm/view configuration to `REALMS` in `App.jsx`
2. Create the view component in `src/components/realms/<realm-name>/`
3. Ensure the component integrates with the kernel store
4. Add appropriate icons and colors

## Reporting Issues

When reporting issues, please include:

1. **Description**: Clear description of the issue
2. **Steps to reproduce**: Detailed steps to reproduce the behavior
3. **Expected behavior**: What you expected to happen
4. **Actual behavior**: What actually happened
5. **Screenshots**: If applicable, add screenshots
6. **Environment**: Browser, OS, Node.js version
7. **Additional context**: Any other relevant information

## Questions?

If you have questions about contributing, feel free to:

- Open an issue with the `question` label
- Check existing issues and discussions
- Review the codebase for examples

Thank you for contributing to Kernel Visualizer! 🎉

