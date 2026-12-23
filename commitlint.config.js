export default {
  extends: ['@commitlint/config-conventional'],
  // Conventional Commits sets no line length, and a pushed message cannot be rewrapped.
  rules: { 'body-max-line-length': [0] },
};
