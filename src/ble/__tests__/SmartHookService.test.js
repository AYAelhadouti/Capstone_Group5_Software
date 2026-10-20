/**
 * Smart Hook BLE flow: mocked react-native-ble-plx (no radio).
 * Each test reloads the service module so the singleton picks up a fresh BleManager mock.
 */

jest.mock('react-native-ble-plx', () => ({
  BleManager: jest.fn(),
}));

function makeManager(overrides = {}) {
  return {
    onStateChange: jest.fn(),
    stopDeviceScan: jest.fn().mockResolvedValue(undefined),
    startDeviceScan: jest.fn(),
    connectToDevice: jest.fn(),
    writeCharacteristicWithResponseForService: jest.fn().mockResolvedValue(undefined),
    cancelDeviceConnection: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function loadService(managerOverrides) {
  jest.resetModules();
  const mgr = makeManager(managerOverrides);
  require('react-native-ble-plx').BleManager.mockImplementation(() => mgr);
  const smartHookService = require('../SmartHookService').default;
  return { smartHookService, mgr };
}

describe('SmartHookService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test('parseLittleEndian reads uint32 little-endian', () => {
    const { smartHookService } = loadService();
    expect(smartHookService.parseLittleEndian(new Uint8Array([0x78, 0x56, 0x34, 0x12]))).toBe(0x12345678);
    expect(smartHookService.parseLittleEndian(new Uint8Array([4, 0, 0, 0]))).toBe(4);
  });

  test('findAndConnect resolves with device id when Smart_Hook is discovered', async () => {
    jest.useFakeTimers();
    const { smartHookService, mgr } = loadService();

    const connectedDevice = { id: 'hook-uuid-1' };
    const mockDevice = {
      name: 'Smart_Hook',
      localName: null,
      id: 'hook-uuid-1',
      connect: jest.fn().mockResolvedValue(connectedDevice),
    };

    mgr.startDeviceScan.mockImplementation((_uuid, _opts, listener) => {
      listener(null, mockDevice);
    });

    const p = smartHookService.findAndConnect();
    await jest.runAllTimersAsync();
    await expect(p).resolves.toBe('hook-uuid-1');

    expect(mgr.stopDeviceScan).toHaveBeenCalled();
    expect(mockDevice.connect).toHaveBeenCalled();
    expect(smartHookService.connected).toBe(true);
    expect(smartHookService.connectedDeviceId).toBe('hook-uuid-1');
  });

  test('findAndConnect matches localName when name is empty', async () => {
    jest.useFakeTimers();
    const { smartHookService, mgr } = loadService();

    const connectedDevice = { id: 'id-2' };
    const mockDevice = {
      name: null,
      localName: 'Smart_Hook',
      connect: jest.fn().mockResolvedValue(connectedDevice),
    };

    mgr.startDeviceScan.mockImplementation((_u, _o, listener) => {
      listener(null, mockDevice);
    });

    const p = smartHookService.findAndConnect();
    await jest.runAllTimersAsync();
    await expect(p).resolves.toBe('id-2');
  });

  test('findAndConnect rejects after timeout when no matching device', async () => {
    jest.useFakeTimers();
    const { smartHookService, mgr } = loadService();

    mgr.startDeviceScan.mockImplementation(() => {});

    const p = smartHookService.findAndConnect();
    const assertRejected = expect(p).rejects.toThrow('Device not found');
    await jest.advanceTimersByTimeAsync(15000);
    await assertRejected;
    expect(mgr.stopDeviceScan).toHaveBeenCalled();
  });

  test('findAndConnect rejects when scan reports an error', async () => {
    const { smartHookService, mgr } = loadService();
    const scanErr = new Error('Bluetooth powered off');
    mgr.startDeviceScan.mockImplementation((_u, _o, listener) => {
      listener(scanErr, null);
    });

    await expect(smartHookService.findAndConnect()).rejects.toThrow('Bluetooth powered off');
    expect(mgr.stopDeviceScan).toHaveBeenCalled();
  });

  test('disconnect cancels connection and clears monitor + connectedDeviceId', async () => {
    const handler = { remove: jest.fn() };
    const mockDevice = {
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
    };

    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);

    await smartHookService.startStreaming('peripheral-9');
    smartHookService.connectedDeviceId = 'peripheral-9';

    await smartHookService.disconnect();

    expect(handler.remove).toHaveBeenCalled();
    expect(mgr.cancelDeviceConnection).toHaveBeenCalledWith('peripheral-9');
    expect(smartHookService.connected).toBe(false);
    expect(smartHookService.connectedDeviceId).toBeNull();
  });

  test('notification updates stitch_count and calls onCountUpdate when not paused', async () => {
    const handler = { remove: jest.fn() };
    const mockDevice = {
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
    };

    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);

    const onCountUpdate = jest.fn();
    smartHookService.setupListeners(onCountUpdate);
    smartHookService.isPaused = false;

    await smartHookService.startStreaming('p1');

    const notifyCb = mockDevice.monitorCharacteristicForService.mock.calls[0][2];
    const b64 = Buffer.from([7, 0, 0, 0]).toString('base64');
    notifyCb(null, { value: b64 });

    expect(smartHookService.stitch_count).toBe(7);
    expect(onCountUpdate).toHaveBeenCalledWith(7);
  });

  test('notification is ignored while paused', async () => {
    const handler = { remove: jest.fn() };
    const mockDevice = {
      discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
      monitorCharacteristicForService: jest.fn(() => handler),
    };

    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);
    smartHookService.setupListeners(jest.fn());
    smartHookService.isPaused = true;
    smartHookService.stitch_count = 0;

    await smartHookService.startStreaming('p1');
    const notifyCb = mockDevice.monitorCharacteristicForService.mock.calls[0][2];
    notifyCb(null, { value: Buffer.from([99, 0, 0, 0]).toString('base64') });

    expect(smartHookService.stitch_count).toBe(0);
  });

  test('writeCountToDevice connects and writes little-endian count', async () => {
    const mockDevice = {
      writeCharacteristicWithResponseForService: jest.fn().mockResolvedValue(undefined),
    };
    const { smartHookService, mgr } = loadService();
    mgr.connectToDevice.mockResolvedValue(mockDevice);

    await smartHookService.writeCountToDevice('dev-a', 0x01020304);

    expect(mgr.connectToDevice).toHaveBeenCalledWith('dev-a');
    expect(mockDevice.writeCharacteristicWithResponseForService).toHaveBeenCalled();
    const [, , base64Payload] = mockDevice.writeCharacteristicWithResponseForService.mock.calls[0];
    const bytes = Buffer.from(base64Payload, 'base64');
    expect(Array.from(bytes)).toEqual([4, 3, 2, 1]);
  });
});
