---
inclusion: fileMatch
fileMatchPattern: 'frontend/**/*'
---

# Frontend Debugging & Testing Guidelines

## TypeScript Error Resolution Strategy

### 🎯 Enhanced Verification System

The project uses an advanced TypeScript verification system that enables targeted error fixing instead of dealing with 182+ errors at once.

#### Core Philosophy
- **Incremental fixing**: Address 5-10 errors at a time
- **Scope-based approach**: Focus on specific directories/files
- **Quick feedback loops**: Get results in 2-5 seconds
- **Progress tracking**: Monitor improvements per area

### 🚀 Available Commands

#### Flexible Filtering (Primary Tool)
```bash
# Target any file or directory
npm run check:filter -- [path]

# Examples
npm run check:filter -- src/shared-types.ts           # Single file
npm run check:filter -- src/lib/types                 # Clean directory (0 errors)
npm run check:filter -- src/lib/services              # Service layer (32 errors)
npm run check:filter -- src/routes/dashboard/cvp      # Specific route
npm run check:filter -- src/lib/components/narrative  # Component subset
```

#### Predefined Scopes (Quick Access)
```bash
npm run check:types        # Type definitions (0 errors ✅)
npm run check:services     # Service layer (32 errors)
npm run check:components   # UI components
npm run check:stores       # Svelte stores
npm run check:utils        # Utility functions
npm run check:cvp          # CVP-specific code
```

### 📊 Error Landscape Overview

| Scope | Errors | Files | Priority | Status |
|-------|--------|-------|----------|--------|
| **Full Project** | 182+ | 15+ | - | ❌ Unmanageable |
| **Types Directory** | 0 | 8 | ✅ | Clean |
| **Services Directory** | 32 | 9 | 🔥 High | Manageable |
| **Single Test File** | 91 | 7 | 🔥 High | Focused |
| **Components** | TBD | TBD | 🔥 High | Unknown |
| **Stores** | TBD | TBD | 🔥 High | Unknown |

### 🎯 Recommended Fixing Strategy

#### Phase 1: Establish Clean Baseline
```bash
# Verify clean areas stay clean
npm run check:types        # Should always be 0 errors
npm run check:utils        # Check utility functions
```

#### Phase 2: Tackle Manageable Scopes
```bash
# Start with services (32 errors)
npm run check:services
# Fix 5-10 errors, then re-check
npm run check:services
# Repeat until clean
```

#### Phase 3: Address Complex Areas
```bash
# Large test files
npm run check:filter -- src/routes/dashboard/cvp/[id]/end-to-end.test.ts
# Component interactions
npm run check:components
```

### 🔧 Common Error Patterns & Solutions

#### 1. Missing Properties in Mock Data
```typescript
// ❌ Error: Property 'createdBy' missing in NarrativeMetadata
const mockMetadata = { 
  id: 'test', 
  version: 1, 
  createdAt: '2024-01-01', 
  isGenerated: true 
};

// ✅ Solution: Add missing required properties
const mockMetadata = { 
  id: 'test', 
  version: 1, 
  createdAt: '2024-01-01', 
  isGenerated: true,
  createdBy: 'test-user'  // Add missing property
};
```

#### 2. Incomplete API Response Structures
```typescript
// ❌ Error: Missing 'sourceType', 'sourceName' in NarrativeListResponse
vi.mocked(service.getNarratives).mockResolvedValue({
  narratives: []
});

// ✅ Solution: Complete the response structure
vi.mocked(service.getNarratives).mockResolvedValue({
  narratives: [],
  sourceType: 'cvp',
  sourceName: 'Test CVP'
});
```

#### 3. Missing Type Exports
```typescript
// ❌ Error: Module has no exported member 'CVP'
import type { CVP, WorkingBackwardsAnalysis } from '$lib/types';

// ✅ Solution: Use correct import paths or add exports
import type { CVP } from '$lib/types/cvp';
import type { WorkingBackwardsAnalysis } from '$lib/types/working-backwards';
// OR add to $lib/types/index.ts
```

#### 4. SvelteKit Module Resolution
```typescript
// ❌ Error: Cannot find module '$app/stores'
import { page } from '$app/stores';

// ✅ Solution: These are SvelteKit-specific, ensure proper setup
// Usually indicates missing svelte-kit sync or configuration issue
// Run: npx svelte-kit sync
```

#### 5. Testing Library Assertions
```typescript
// ❌ Error: Property 'toBeInTheDocument' does not exist
expect(element).toBeInTheDocument();

// ✅ Solution: Import testing library extensions
import '@testing-library/jest-dom'; // Still works with Vitest
// OR ensure vitest.config.ts includes setupFiles
```

### 🔄 Development Workflow Integration

#### Before Starting Work
```bash
# Check current state of your work area
npm run check:filter -- src/lib/components/narrative
# Note: X errors in Y files
```

#### During Development
```bash
# Quick verification after changes
npm run check:filter -- src/lib/services/narrative.service.ts
# Fix any new errors immediately
```

#### Before Committing
```bash
# Verify no regressions in your area
npm run check:filter -- [your-modified-directory]
# Optionally run full check
npm run check
```

### 📈 Progress Tracking

#### Measure Improvements
```bash
# Count errors before fixing
npm run check:services 2>&1 | grep "found.*errors"
# Example output: "svelte-check found 32 errors and 0 warnings in 9 files"

# Count errors after fixing batch
npm run check:services 2>&1 | grep "found.*errors"
# Example output: "svelte-check found 25 errors and 0 warnings in 9 files"
```

#### Set Realistic Goals
- **Daily**: Fix 5-10 errors in one scope
- **Weekly**: Complete one directory (e.g., services)
- **Sprint**: Reduce total project errors by 25%
- **Long-term**: Maintain <50 total errors

### 🚨 Error Fixing Best Practices

#### ✅ DO
- **Fix errors in small batches** (5-10 at a time)
- **Start with clean directories** to build confidence
- **Use filtered checks** for rapid feedback
- **Verify fixes immediately** with targeted checks
- **Focus on one scope at a time** (don't jump around)
- **Document complex solutions** for team knowledge

#### ❌ DON'T
- **Try to fix all errors at once** (overwhelming and error-prone)
- **Ignore TypeScript errors** in favor of runtime testing only
- **Create temporary/simplified files** for debugging
- **Skip verification** after making changes
- **Mix error fixing with feature development**
- **Use `@ts-ignore` without understanding the issue**

### 🔍 Debugging Specific Error Types

#### Import/Module Errors
1. **Check file exists**: Verify the imported file/module exists
2. **Check export**: Ensure the imported item is actually exported
3. **Check path**: Verify the import path is correct
4. **Check tsconfig**: Ensure path mapping is configured correctly

#### Type Mismatch Errors
1. **Read the error carefully**: TypeScript errors are usually precise
2. **Check type definitions**: Look at the expected vs actual types
3. **Use type assertions sparingly**: `as Type` should be last resort
4. **Fix the root cause**: Don't just silence the error

#### Test-Specific Errors
1. **Mock structure**: Ensure mocks match expected interface exactly
2. **Testing library setup**: Verify proper imports and configuration
3. **Async handling**: Check for proper async/await in tests
4. **Type imports**: Use `import type` for type-only imports

### 🎯 Priority Matrix for Error Fixing

#### High Priority (Fix First)
- **Type definition errors**: Block other development
- **Service layer errors**: Affect multiple components
- **Import/export errors**: Prevent builds

#### Medium Priority (Fix Second)
- **Component prop errors**: Affect UI functionality
- **Test mock errors**: Affect test reliability
- **Store type errors**: Affect state management

#### Low Priority (Fix Last)
- **Cosmetic type issues**: Don't affect functionality
- **Legacy code errors**: In deprecated areas
- **Complex test scenarios**: Edge cases in tests

### 📚 Resources & References

#### Documentation
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [SvelteKit Documentation](https://kit.svelte.dev/docs)
- [Vitest Testing Guide](https://vitest.dev/guide/)

#### Internal Resources
- `frontend/docs/type-checking.md`: Detailed guide
- `frontend/README-type-checking.md`: Quick reference
- `frontend/scripts/check-filtered.js`: Implementation details

This systematic approach ensures TypeScript errors are addressed efficiently without overwhelming the development process.