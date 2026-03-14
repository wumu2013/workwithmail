# AGENTS.md - Developer Guide for AI Agents

This document provides guidelines for AI agents working on the workwithmail codebase.

## Project Overview

- **Project name**: workwithmail
- **Type**: Node.js CLI tool for AI Agents
- **Purpose**: Mail management tool - sync, search, and send emails via filesystem
- **Language**: TypeScript (strict mode)

## Build, Test & Development Commands

### Build
```bash
npm run build     # Production build with esbuild
npm run dev       # Watch mode for development
npm run start     # Run built index.js
```

### Test
```bash
npm test                  # Run all tests
npm test -- <pattern>    # Run tests matching pattern (e.g., config, search)
npm run test:watch       # Watch mode
npm run test:coverage    # Generate coverage report
```

Single test file example:
```bash
npm test -- config.test.ts
npm test -- --testNamePattern="should load config"
```

### Publish
```bash
npm pack --dry-run    # Preview publish contents
npm publish           # Publish to npm
```

## Code Style Guidelines

### TypeScript Configuration
- Target: ES2020
- Module: CommonJS
- Strict mode: enabled
- Use explicit return types for functions

### Import Conventions
```typescript
// Internal modules
import { ImapClient } from './imap';
import { MailSync } from './sync';

// External libraries
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
```

### Naming Conventions
- **Classes**: PascalCase (e.g., `Config`, `MailSync`)
- **Functions/variables**: camelCase (e.g., `getStoragePath`, `syncEmails`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `DEFAULT_CONFIG`)
- **File names**: kebab-case (e.g., `config.ts`, `mail-sync.ts`)

### Class Structure
```typescript
export class MyClass {
  private prop: Type;
  private readonly CONSTANT: string;

  constructor(param: Type) {
    this.prop = param;
  }

  public method(): ReturnType {
    // No comments
    return this.prop;
  }

  private helper(): void {
    // Internal logic
  }
}
```

### Error Handling
- Use try/catch for async operations
- Always close resources (connections, files) in finally blocks
- Exit with appropriate error codes: `process.exit(1)`

```typescript
try {
  await client.connect();
  await sync.sync();
} finally {
  client.close();
}
```

### Configuration Priority
CLI args > Environment variables > config.yaml > Default values

### File Organization
```
src/
├── index.ts        # Entry point, CLI handling
├── config.ts        # Configuration management
├── imap.ts         # IMAP client wrapper
├── sync.ts         # Mail sync logic
├── search.ts       # Search functionality
├── send.ts         # Send email
├── scheduler.ts    # Background sync scheduling
├── types.ts        # TypeScript interfaces
└── *.test.ts       # Unit tests
```

### Testing Guidelines
- Use Jest with ts-jest
- Use `describe` and `it` blocks
- Clean up test fixtures in `afterEach`
- Mock external dependencies (IMAP, SMTP, filesystem)

```typescript
describe('MyClass', () => {
  let instance: MyClass;

  beforeEach(() => {
    instance = new MyClass();
  });

  it('should do something', () => {
    expect(instance.method()).toBe(expected);
  });
});
```

### CLI Development
- Use yargs for CLI argument parsing
- Provide descriptions for all options
- Use appropriate aliases (-h for --help, -p for --port, etc.)

### Security
- Never log secrets or passwords
- Mask sensitive data in output
- Use authorization codes, not login passwords
- Keep dependencies updated

## Common Tasks

### Adding a New Command
1. Add command in `src/index.ts` yargs setup
2. Create handler function
3. Add tests

### Modifying Configuration
1. Update `MailConfig` interface in `src/types.ts`
2. Add default in `src/config.ts` DEFAULT_CONFIG
3. Update README documentation

### Adding Dependencies
1. Add to `dependencies` in package.json
2. Update esbuild externals if needed (for runtime deps)
3. Add TypeScript types to `devDependencies`

## npm Publish Checklist
1. Update version in package.json
2. Ensure .npmignore excludes: src/, coverage/, docs/, node_modules/, config.yaml, mail-storage/
3. Run `npm pack --dry-run` to verify
4. Run `npm publish`

## Notes
- Configuration files (config.yaml, mail-storage/) are NOT in the npm package
- Runtime files are read from filesystem, not bundled
- Tests can run without external credentials (use mocks)
