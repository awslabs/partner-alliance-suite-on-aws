---
inclusion: fileMatch
fileMatchPattern: 'cdk/**/*'
---

# Documentation Philosophy

## Core Principle
**Documentation must be synchronized with code or it's worse than no documentation.**

## ❌ FORBIDDEN: Temporary Documentation

### Never Create
- Coverage reports as markdown files
- Session work summaries  
- Detailed analysis documents
- Action plans that become obsolete
- "FINAL", "ULTIMATE", "COMPLETE" versions of anything
- "COVERAGE", "PLAN_", "GUIDE", "SYNTHESE", "ANALYSE" prefixed files

### Why?
- Nobody reads them (not even the user)
- They become outdated immediately
- They pollute the repository
- They create confusion about what's current
- They waste development time

## ✅ ALLOWED: Living Documentation

### What to Document
1. **README files** - Entry points, setup, core concepts
2. **Code comments** - Complex logic, non-obvious decisions
3. **Tests** - Behavior documentation through examples
4. **Steering guides** - Instructions for Kiro's behavior
5. **API documentation** - If generated from code (JSDoc, etc.)

### Rules
- Keep it minimal and essential
- Update when code changes (or delete it)
- One source of truth per topic
- Prefer code clarity over documentation

## 📝 When Kiro Wants to Document

### Instead of Creating Markdown Files
1. **Add code comments** for complex logic
2. **Improve test names** to be self-documenting
3. **Update existing README** if truly necessary
4. **Create steering guide** only for recurring patterns
5. **Ask the user** if documentation is really needed

### Valid Reasons to Create Documentation
- User explicitly requests it
- It's a README for a new module/feature
- It's a steering guide for Kiro's behavior
- It's generated from code (not manual)

### Invalid Reasons
- "For future reference" (it won't be referenced)
- "To track progress" (use git commits)
- "To explain what I did" (code + tests do this)
- "To create a report" (unless explicitly requested)

## 🚫 Kiro's Documentation Restrictions

### Before Creating ANY Markdown File
Ask yourself:
1. Did the user explicitly request this?
2. Will this be read by a human?
3. Will this stay synchronized with code?
4. Is this the only place for this information?

If any answer is "no" → **DON'T CREATE IT**

### What to Do Instead
- Improve code clarity
- Add inline comments
- Write better tests
- Update existing docs
- **Do nothing** (often the best choice)

## 📊 Documentation Audit

### Regular Cleanup
- Delete outdated documentation
- Consolidate redundant files
- Keep only living documentation
- Prefer deletion over "archiving"

### Success Metrics
- Fewer documentation files over time
- Higher code-to-docs ratio
- Documentation that's actually read
- No "temporary" or "work" documents

## 🎯 Examples

### ❌ Bad Documentation
```
COVERAGE_REPORT_FINAL_V3.md
PLAN_TO_FIX_TESTS_ULTIMATE.md
SESSION_WORK_2025-10-19.md
ANALYSIS_DETAILED_COMPLETE.md
```

### ✅ Good Documentation
```
README.md (updated when needed)
README-TESTS.md (living guide)
.kiro/steering/test-debugging-workflow.md (reusable pattern)
src/complex-algorithm.ts (with inline comments)
```

## 💡 Remember

> "The best documentation is code that doesn't need documentation."
> 
> "If you must document, document once, in the right place, and keep it updated."
>
> "When in doubt, don't document. Improve the code instead."
