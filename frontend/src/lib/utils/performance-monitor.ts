/**
 * Utilitaire pour monitorer les performances des composants
 */

export class PerformanceMonitor {
  private static measurements: Map<string, number[]> = new Map();

  static startMeasurement(name: string): string {
    const measurementId = `${name}-${Date.now()}-${Math.random()}`;
    performance.mark(`${measurementId}-start`);
    return measurementId;
  }

  static endMeasurement(measurementId: string): number {
    const endMark = `${measurementId}-end`;
    performance.mark(endMark);
    
    const startMark = `${measurementId}-start`;
    performance.measure(measurementId, startMark, endMark);
    
    const measure = performance.getEntriesByName(measurementId)[0];
    const duration = measure.duration;
    
    // Stocker la mesure
    const baseName = measurementId.split('-')[0];
    if (!this.measurements.has(baseName)) {
      this.measurements.set(baseName, []);
    }
    this.measurements.get(baseName)!.push(duration);
    
    // Nettoyer les marques
    performance.clearMarks(startMark);
    performance.clearMarks(endMark);
    performance.clearMeasures(measurementId);
    
    return duration;
  }

  static getStats(name: string): { avg: number; min: number; max: number; count: number } | null {
    const measurements = this.measurements.get(name);
    if (!measurements || measurements.length === 0) {
      return null;
    }

    const avg = measurements.reduce((sum, val) => sum + val, 0) / measurements.length;
    const min = Math.min(...measurements);
    const max = Math.max(...measurements);
    
    return { avg, min, max, count: measurements.length };
  }

  static logStats(name: string): void {
    const stats = this.getStats(name);
    if (stats) {
      console.log(`📊 Performance Stats for ${name}:`, {
        average: `${stats.avg.toFixed(2)}ms`,
        minimum: `${stats.min.toFixed(2)}ms`,
        maximum: `${stats.max.toFixed(2)}ms`,
        measurements: stats.count
      });
    }
  }

  static clearStats(name?: string): void {
    if (name) {
      this.measurements.delete(name);
    } else {
      this.measurements.clear();
    }
  }
}

/**
 * Décorateur pour mesurer automatiquement les performances d'une fonction
 */
export function measurePerformance(name: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const measurementId = PerformanceMonitor.startMeasurement(name);
      try {
        const result = await originalMethod.apply(this, args);
        const duration = PerformanceMonitor.endMeasurement(measurementId);
        
        if (duration > 100) { // Log seulement si > 100ms
          console.warn(`⚠️ Slow operation: ${name} took ${duration.toFixed(2)}ms`);
        }
        
        return result;
      } catch (error) {
        PerformanceMonitor.endMeasurement(measurementId);
        throw error;
      }
    };

    return descriptor;
  };
}