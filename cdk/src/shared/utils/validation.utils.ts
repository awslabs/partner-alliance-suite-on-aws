import { ValidationError } from '../types';

// Validation d'email
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validation d'URL
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// Validation de chaîne non vide
export function isNonEmptyString(value: any): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

// Validation de tableau non vide
export function isNonEmptyArray(value: any): value is any[] {
  return Array.isArray(value) && value.length > 0;
}

// Validation d'UUID v4
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

// Validation de date ISO (accepte les formats YYYY-MM-DD et YYYY-MM-DDTHH:mm:ss)
export function isValidISODate(date: string): boolean {
  // Format date simple YYYY-MM-DD
  const simpleDateRegex = /^\d{4}-\d{2}-\d{2}$/;
  // Format ISO complet YYYY-MM-DDTHH:mm:ss(.sss)Z
  const fullIsoDateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
  
  if (!simpleDateRegex.test(date) && !fullIsoDateRegex.test(date)) {
    return false;
  }
  
  const parsedDate = new Date(date);
  return !isNaN(parsedDate.getTime());
}

// Validation des champs requis
export function validateRequiredFields(obj: any, requiredFields: string[]): void {
  const missingFields: string[] = [];
  
  for (const field of requiredFields) {
    if (obj[field] === undefined || obj[field] === null || obj[field] === '') {
      missingFields.push(field);
    }
  }
  
  if (missingFields.length > 0) {
    throw new ValidationError(
      `Missing required fields: ${missingFields.join(', ')}`,
      { missingFields }
    );
  }
}

// Validation des types de champs
export function validateFieldTypes(obj: any, fieldTypes: Record<string, string>): void {
  const invalidFields: string[] = [];
  
  for (const [field, expectedType] of Object.entries(fieldTypes)) {
    if (obj[field] !== undefined) {
      const actualType = typeof obj[field];
      if (actualType !== expectedType) {
        invalidFields.push(`${field} (expected ${expectedType}, got ${actualType})`);
      }
    }
  }
  
  if (invalidFields.length > 0) {
    throw new ValidationError(
      `Invalid field types: ${invalidFields.join(', ')}`,
      { invalidFields }
    );
  }
}

// Validation des énumérations
export function validateEnumField(value: any, allowedValues: string[], fieldName: string): void {
  if (value !== undefined && value !== null && !allowedValues.includes(value)) {
    throw new ValidationError(
      `Invalid value for ${fieldName}. Allowed values: ${allowedValues.join(', ')}`,
      { field: fieldName, value, allowedValues }
    );
  }
}

// Validation des tableaux d'énumérations
export function validateEnumArray(values: any[], allowedValues: string[], fieldName: string): void {
  if (!Array.isArray(values)) {
    throw new ValidationError(`${fieldName} must be an array`);
  }
  
  const invalidValues = values.filter(value => !allowedValues.includes(value));
  if (invalidValues.length > 0) {
    throw new ValidationError(
      `Invalid values in ${fieldName}: ${invalidValues.join(', ')}. Allowed values: ${allowedValues.join(', ')}`,
      { field: fieldName, invalidValues, allowedValues }
    );
  }
}

// Validation de longueur de chaîne
export function validateStringLength(value: string, minLength: number, maxLength: number, fieldName: string): void {
  if (value.length < minLength || value.length > maxLength) {
    throw new ValidationError(
      `${fieldName} must be between ${minLength} and ${maxLength} characters`,
      { field: fieldName, length: value.length, minLength, maxLength }
    );
  }
}

// Validation de plage numérique
export function validateNumberRange(value: number, min: number, max: number, fieldName: string): void {
  if (value < min || value > max) {
    throw new ValidationError(
      `${fieldName} must be between ${min} and ${max}`,
      { field: fieldName, value, min, max }
    );
  }
}

// Validation d'objet de contact
export function validateContactPerson(contact: any): void {
  if (contact) {
    validateRequiredFields(contact, ['name', 'title', 'email']);
    validateFieldTypes(contact, {
      name: 'string',
      title: 'string',
      email: 'string',
      phone: 'string'
    });
    
    if (!isValidEmail(contact.email)) {
      throw new ValidationError('Invalid email format in contact person');
    }
  }
}

// Validation d'objet de durée
export function validateDuration(duration: any): void {
  if (duration) {
    validateRequiredFields(duration, ['min', 'max', 'unit']);
    validateFieldTypes(duration, {
      min: 'number',
      max: 'number',
      unit: 'string'
    });
    
    validateEnumField(duration.unit, ['days', 'weeks', 'months', 'tbd'], 'duration.unit');
    
    // Validation seulement si ce n'est pas "à définir"
    if (duration.unit !== 'tbd') {
      if (duration.min <= 0 || duration.max <= 0) {
        throw new ValidationError('Duration min and max must be positive numbers');
      }
      
      if (duration.min > duration.max) {
        throw new ValidationError('Duration min cannot be greater than max');
      }
    }
  }
}

// Validation d'objet de prix
export function validatePricing(pricing: any): void {
  if (pricing) {
    validateRequiredFields(pricing, ['model']);
    validateFieldTypes(pricing, {
      model: 'string',
      amount: 'number',
      currency: 'string',
      description: 'string'
    });
    
    validateEnumField(pricing.model, ['fixed', 'hourly', 'monthly', 'custom'], 'pricing.model');
    
    if (pricing.amount !== undefined && pricing.amount < 0) {
      throw new ValidationError('Pricing amount must be positive');
    }
  }
}

// Validation d'objet de validation technique/business
export function validateValidationArray(validations: any[], fieldName: string): void {
  if (Array.isArray(validations)) {
    for (const validation of validations) {
      validateRequiredFields(validation, ['name', 'status']);
      validateFieldTypes(validation, {
        name: 'string',
        status: 'string',
        completedDate: 'string'
      });
      
      validateEnumField(validation.status, ['completed', 'in-progress', 'pending'], `${fieldName}.status`);
      
      if (validation.completedDate && !isValidISODate(validation.completedDate)) {
        throw new ValidationError(`Invalid date format in ${fieldName}.completedDate`);
      }
    }
  }
}