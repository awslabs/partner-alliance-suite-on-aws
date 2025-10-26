---
inclusion: fileMatch
fileMatchPattern: 'cdk/**/*'
---

# Narrative Development Rules

## Core Principles

### 1. Dynamic Title Generation
**ALL narrative titles MUST be generated dynamically** using the centralized `NarrativeTitleService`. No hardcoded title patterns are allowed in production code.

### 2. Centralized Service Architecture
All narrative-related operations must use the established service layer:
- `NarrativeTitleService` for title generation
- `NarrativeStorageService` for data persistence
- `NarrativeGenerationService` for content creation
- `SourceDataService` for source data retrieval

### 3. Error Handling Strategy
Implement robust error handling with graceful degradation, but never compromise data integrity or user experience with hardcoded fallbacks.

## Forbidden Patterns

### ❌ Hardcoded Title Fallbacks
```typescript
// NEVER DO THIS
let sourceName = `CVP ${cvpId}`;
let sourceName = `Business Plan ${businessPlanId}`;
let sourceName = `Solution Matrix ${solutionMatrixId}`;
let sourceName = `Generated for ${sourceId}`;
let sourceName = `Updated ${id}`;
```

### ❌ Conditional Hardcoded Patterns
```typescript
// NEVER DO THIS
if (narratives.length > 0) {
  sourceName = await getSourceNameForDisplay(narratives[0]);
} else {
  sourceName = `CVP ${cvpId}`; // FORBIDDEN
}
```

### ❌ Type-Specific Hardcoded Formats
```typescript
// NEVER DO THIS
const getTitle = (type: string, id: string) => {
  switch (type) {
    case 'cvp': return `CVP ${id}`;
    case 'business-plan': return `Business Plan ${id}`;
    default: return `Source ${id}`;
  }
};
```

## Required Patterns

### ✅ Proper Title Generation
```typescript
// ALWAYS DO THIS
let sourceName = 'Source inconnue'; // Generic fallback only

try {
  sourceName = await NarrativeTitleService.generateDisplayTitle(sourceType, sourceId);
} catch (error) {
  console.error('Échec du service de titre:', error);
  // Keep generic fallback - never hardcode specific formats
}
```

### ✅ Double Fallback Strategy
```typescript
// RECOMMENDED PATTERN
let sourceName = 'Source inconnue';

try {
  // Primary: Use existing narrative if available
  if (narrative) {
    sourceName = await getSourceNameForDisplay(narrative);
  } else {
    // Secondary: Direct service call
    sourceName = await NarrativeTitleService.generateDisplayTitle(sourceType, sourceId);
  }
} catch (error) {
  console.error('Tous les services de titre ont échoué:', error);
  // Generic fallback only
}
```

### ✅ Service Integration Pattern
```typescript
// STANDARD ENDPOINT PATTERN
async function handleNarrativeRequest(sourceType: string, sourceId: string) {
  let sourceName = 'Source inconnue';
  
  try {
    // Always use the centralized service
    const sourceTypeEnum = mapStringToSourceType(sourceType);
    sourceName = await NarrativeTitleService.generateDisplayTitle(sourceTypeEnum, sourceId);
  } catch (error) {
    console.error(`Échec récupération titre ${sourceType}:`, error);
    // Log for monitoring, but don't expose internal errors to user
  }
  
  return {
    statusCode: 200,
    body: JSON.stringify({
      success: true,
      data: {
        sourceType,
        sourceName, // Always dynamic or generic
        // ... other data
      }
    })
  };
}
```

## Service Dependencies

### Required Services
All narrative handlers must import and use:
```typescript
import { NarrativeTitleService } from './services/narrative-title.service';
import { narrativeStorageService } from './services/narrative-storage.service';
import { sourceDataService } from './services/source-data.service';
```

### Service Method Usage
- **Title Generation**: `NarrativeTitleService.generateDisplayTitle(sourceType, sourceId)`
- **Narrative from Source**: `NarrativeTitleService.generateDisplayTitleFromNarrative(narrative)`
- **Source Data**: `sourceDataService.getSourceData(sourceType, sourceId)`

## Error Handling Requirements

### ✅ Proper Error Logging
```typescript
try {
  sourceName = await NarrativeTitleService.generateDisplayTitle(sourceType, sourceId);
} catch (error) {
  // REQUIRED: Log with context
  console.error(`Échec service titre pour ${sourceType} ${sourceId}:`, error);
  
  // REQUIRED: Use generic fallback
  sourceName = 'Source inconnue';
  
  // OPTIONAL: Additional monitoring/alerting
  // monitoringService.recordTitleServiceFailure(sourceType, sourceId, error);
}
```

### ❌ Silent Failures
```typescript
// NEVER DO THIS - Silent failure with hardcoded fallback
try {
  sourceName = await NarrativeTitleService.generateDisplayTitle(sourceType, sourceId);
} catch (error) {
  sourceName = `CVP ${sourceId}`; // FORBIDDEN
}
```

## Testing Requirements

### ✅ Required Test Coverage
1. **Service Integration Tests**: Verify proper service calls
2. **Error Handling Tests**: Mock service failures and verify fallbacks
3. **Title Format Tests**: Validate service-generated title formats
4. **Fallback Tests**: Ensure generic fallbacks are used correctly

### ✅ Test Pattern Example
```typescript
describe('Narrative Title Handling', () => {
  it('should use NarrativeTitleService for title generation', async () => {
    const mockTitle = 'Plan de mise sur marché - Test CVP';
    vi.spyOn(NarrativeTitleService, 'generateDisplayTitle')
        .mockResolvedValue(mockTitle);
    
    const result = await handler(mockEvent);
    
    expect(NarrativeTitleService.generateDisplayTitle)
        .toHaveBeenCalledWith(SourceType.CVP, 'test-id');
    expect(JSON.parse(result.body).data.sourceName).toBe(mockTitle);
  });
  
  it('should use generic fallback when service fails', async () => {
    vi.spyOn(NarrativeTitleService, 'generateDisplayTitle')
        .mockRejectedValue(new Error('Service unavailable'));
    
    const result = await handler(mockEvent);
    
    expect(JSON.parse(result.body).data.sourceName).toBe('Source inconnue');
  });
});
```

## Code Review Checklist

Before approving any narrative-related code:

- [ ] **No hardcoded title patterns** anywhere in the code
- [ ] **Uses NarrativeTitleService** as primary title source
- [ ] **Proper error handling** with logging and generic fallbacks
- [ ] **No silent failures** or ignored errors
- [ ] **Comprehensive tests** covering success and failure scenarios
- [ ] **Consistent error messages** and logging format
- [ ] **No type-specific hardcoded logic** for title generation

## Monitoring and Alerts

### Production Monitoring
- **Track title service success rates** per source type
- **Alert on fallback usage spikes** (indicates service issues)
- **Monitor response times** for title generation
- **Log analysis** for error patterns and frequency

### Health Checks
- **Service availability** checks for all dependencies
- **Data consistency** validation between services
- **Performance benchmarks** for title generation operations

## Migration Guidelines

When updating existing code to follow these rules:

1. **Identify all hardcoded title patterns** in the codebase
2. **Replace with service calls** using the standard pattern
3. **Add proper error handling** with generic fallbacks
4. **Update tests** to cover new service integration
5. **Verify no regression** in functionality
6. **Monitor production** for any issues after deployment

## Exceptions

### ✅ Allowed Hardcoded Titles
1. **Test files**: Mock data and test fixtures
2. **Service definitions**: Standard format templates in NarrativeTitleService
3. **Documentation**: Examples and specifications
4. **Configuration**: Default values in config files

### ❌ Never Allowed
1. **Production API responses** with hardcoded titles
2. **User-facing interfaces** with hardcoded patterns
3. **Database storage** of hardcoded title formats
4. **Client-side fallbacks** that bypass the service layer

This document ensures consistent, maintainable, and user-friendly title handling across the entire narrative system.