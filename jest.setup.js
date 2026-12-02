beforeAll(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
});



jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
