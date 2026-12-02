// Simple wrapper to eliminate repetitive try-catch blocks in async express handlers
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;

