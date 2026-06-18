export const logger = {
  info: (message, meta = {}) => {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      service: 'notification-service',
      level: 'INFO',
      message,
      ...meta
    }));
  },
  error: (message, error = null, meta = {}) => {
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      service: 'notification-service',
      level: 'ERROR',
      message,
      error: error ? error.message || error : null,
      stack: error ? error.stack : null,
      ...meta
    }));
  },
  warn: (message, meta = {}) => {
    console.warn(JSON.stringify({
      timestamp: new Date().toISOString(),
      service: 'notification-service',
      level: 'WARN',
      message,
      ...meta
    }));
  }
};
