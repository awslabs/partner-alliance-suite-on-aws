# Project Optimization Report

## Optimization Results ✅

### Lambda Bundle Improvements
| Handler | Before | After | Savings |
|---------|--------|-------|---------|
| solution-matrix/handler.js | 419 KB | 185 KB | **56% ↓** |
| solution-matrix/handlers/index.js | 417 KB | REMOVED | **100% ↓** |
| business-plan/handler.js | 385 KB | 168 KB | **56% ↓** |
| swot/handler.js | 370 KB | 163 KB | **56% ↓** |
| export handlers | 337-359 KB | 144-155 KB | **56% ↓** |

**Total Lambda savings: ~1.8 MB** (from ~3.2 MB to ~1.4 MB)

### Frontend Improvements
| Asset | Before | After | Savings |
|-------|--------|-------|---------|
| CSS | 262 KB | 259 KB | 3 KB |
| Precompression | None | Brotli + Gzip | **~60% transfer savings** |

---

## Previous State Analysis

### Frontend Bundle Sizes
| Chunk | Size | Issue |
|-------|------|-------|
| DbI5Uca0.js | 397 KB | Large - likely docx library |
| DE7bqkP-.js | 392 KB | Large - likely marked/dompurify |
| DTQUYSDV.js | 141 KB | Medium - core app code |
| CSS | 262 KB | Large - DaisyUI themes |

### Lambda Bundle Sizes (Critical)
| Handler | Size | Issue |
|---------|------|-------|
| solution-matrix/handler.js | 419 KB | JSZip bundled |
| solution-matrix/handlers/index.js | 417 KB | Duplicate! |
| business-plan/handler.js | 385 KB | JSZip bundled |
| swot/handler.js | 370 KB | JSZip bundled |
| export handlers | 337-359 KB | JSZip bundled |

---

## Recommended Optimizations

### 1. Lambda Bundle Optimization (High Impact)

**Problem**: JSZip (~300KB) is bundled into every export handler.

**Solution**: Use Lambda Layers for shared dependencies.

```typescript
// cdk/lib/api-stack.ts - Add Lambda Layer
const sharedDepsLayer = new lambda.LayerVersion(this, 'SharedDepsLayer', {
  code: lambda.Code.fromAsset('layers/shared-deps'),
  compatibleRuntimes: [lambda.Runtime.NODEJS_18_X],
  description: 'Shared dependencies: jszip, uuid'
});
```

**Expected savings**: ~300KB per handler × 8 handlers = ~2.4MB total

### 2. Remove Duplicate Handler Index

**Problem**: `solution-matrix/handlers/index.js` (417KB) duplicates main handler.

**Fix in** `packages/cdk/scripts/build-lambdas.js`:
```javascript
const handlerPatterns = [
  'src/domains/*/handler.ts',
  'src/domains/*/handlers/*.ts',  // Keep specific handlers
  'src/shared/cleanup/*-handler.ts',
  '!src/domains/*/handlers/index.ts'  // Exclude index files
];
```

### 3. Frontend Code Splitting

**Problem**: Large chunks from docx and marked libraries.

**Solution**: Dynamic imports for heavy features:

```typescript
// Lazy load document generation
const generateDocument = async () => {
  const { Document } = await import('docx');
  // ... use Document
};
```

### 4. CSS Optimization

**Problem**: 262KB CSS with 3 DaisyUI themes.

**Solution**: Use only needed theme in `tailwind.config.js`:
```javascript
daisyui: {
  themes: ["light"],  // Single theme instead of 3
  // ...
}
```

**Expected savings**: ~80-100KB CSS

### 5. Enable Lambda Minification

**Current**: `minify: false` in build-lambdas.js

**Fix**:
```javascript
const baseConfig = {
  // ...
  minify: true,  // Enable for production
  // ...
};
```

**Expected savings**: 20-30% reduction

### 6. Tree-Shake AWS SDK

**Current**: Full AWS SDK bundled in some handlers.

**Solution**: Already using `external: ['@aws-sdk/*']` - verify all handlers use SDK v3 modular imports.

---

## Quick Wins (Implemented ✅)

1. ✅ Enable minification in Lambda builds - **56% reduction**
2. ✅ Exclude index.ts from handler builds - **Removed 417KB duplicate**
3. ✅ Reduce DaisyUI themes to 1 - **3KB CSS savings**
4. ✅ Add precompress to SvelteKit adapter - **~60% transfer savings**

---

## Future Optimizations

| Priority | Optimization | Effort | Impact |
|----------|-------------|--------|--------|
| 1 | Lambda Layers for JSZip | Medium | High |
| 2 | Dynamic imports for docx | Medium | Medium |
| 3 | Tree-shake unused DaisyUI components | Low | Low |
