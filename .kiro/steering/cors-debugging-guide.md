# CORS Debugging Guide

## Common CORS Issues and Solutions

### Issue 1: Preflight Request Failures
When making complex requests (POST with custom headers), browsers send a preflight OPTIONS request.

**Symptoms:**
- Network tab shows OPTIONS request failing
- Error: "Access to fetch at '...' from origin '...' has been blocked by CORS policy"

**Solution:**
Ensure API Gateway handles OPTIONS requests properly with correct CORS headers.

### Issue 2: Missing CORS Headers
**Symptoms:**
- Simple requests work in Postman but fail in browser
- Error mentions missing Access-Control-Allow-Origin header

**Solution:**
Add proper CORS headers to all API responses:
```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
};
```

### Issue 3: Credentials and CORS
**Symptoms:**
- Requests with credentials fail
- Error about credentials and wildcard origin

**Solution:**
When using credentials, cannot use wildcard origin:
```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://yourdomain.com',
  'Access-Control-Allow-Credentials': 'true'
};
```

## Debugging Steps

1. **Check Network Tab**: Look for preflight OPTIONS requests
2. **Verify Headers**: Ensure all required CORS headers are present
3. **Test Simple Request**: Try GET request first to isolate CORS vs other issues
4. **Check API Gateway**: Verify CORS configuration in AWS Console
5. **Test with Postman**: Confirm API works without browser CORS restrictions

## CDK CORS Configuration

```typescript
// In your CDK stack
const api = new RestApi(this, 'MyApi', {
  defaultCorsPreflightOptions: {
    allowOrigins: Cors.ALL_ORIGINS,
    allowMethods: Cors.ALL_METHODS,
    allowHeaders: ['Content-Type', 'Authorization']
  }
});
```