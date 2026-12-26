import React from 'react';

/**
 * Scalable and resilient lazy loader for application routes.
 * Supports both named and default exports seamlessly with automatic retry on transient network failures.
 */
export function lazyLoad<T extends Record<string, any>, K extends keyof T>(
  importer: () => Promise<T>,
  exportName: K
): React.LazyExoticComponent<T[K] extends React.ComponentType<any> ? T[K] : React.ComponentType<any>>;
export function lazyLoad<T extends Record<string, any>>(
  importer: () => Promise<T>,
  exportName?: keyof T
): React.LazyExoticComponent<React.ComponentType<any>>;
export function lazyLoad<T extends Record<string, any>>(
  importer: () => Promise<T>,
  exportName?: keyof T
): React.LazyExoticComponent<React.ComponentType<any>> {
  return React.lazy(async () => {
    let lastError: unknown;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const module = await importer();
        if (exportName && module[exportName]) {
          return { default: module[exportName] as React.ComponentType<any> };
        }
        if (module.default) {
          return { default: module.default as React.ComponentType<any> };
        }
        const firstExport = Object.values(module).find((val) => typeof val === 'function');
        if (firstExport) {
          return { default: firstExport as React.ComponentType<any> };
        }
        throw new Error('Component could not be resolved from module.');
      } catch (error) {
        lastError = error;
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
        }
      }
    }

    console.error('Route chunk load failure after retries:', lastError);
    throw lastError;
  });
}
