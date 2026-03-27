// Jest setup file for React Native/Expo projects.
// Keep this lightweight; individual test files can add more mocks as needed.

// Silence noisy logs from services during unit tests.
beforeAll(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

